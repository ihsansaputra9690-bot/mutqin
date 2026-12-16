import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileAudio,
  Mic,
  RefreshCw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  RecitationCheckResult,
  RecitationMistake,
  SessionLog,
  SessionType,
} from '../types/mutqin';
import { SURAHS, getSurahById } from '../utils/quranData';
import { evaluateMusyrifAutoLog, formatLocalDateKey } from '../utils/mutqinLogic';
import { parseApiJsonResponse } from '../utils/apiResponse';

interface RecitationCheckViewProps {
  checks: RecitationCheckResult[];
  onSaveCheckResult: (result: RecitationCheckResult) => void;
  onToggleResolveCheck: (checkId: string) => void;
  onDeleteCheck: (checkId: string) => void;
  onLogSessionFromCheck: (
    data: Omit<SessionLog, 'id' | 'createdAtMs' | 'updatedAtMs'>,
    options: { markSurahMemorized: boolean }
  ) => Promise<void> | void;
  isDesktopShell?: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MISTAKE_TYPE_LABEL: Record<RecitationMistake['jenis'], string> = {
  lafaz: 'Salah Lafaz / Kata',
  harakat: 'Salah Harakat / Baris',
  terlewat: 'Ayat / Kata Terlewat',
  tertukar_mutasyabihat: 'Tertukar Ayat Mutasyabihat',
  tajwid_mad: 'Tajwid & Panjang Mad',
};

const SEVERITY_LABEL: Record<RecitationMistake['tingkat'], string> = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Perlu Fokus',
};

function playMistakeAlertTone(hasMistakes: boolean) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (hasMistakes) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.setValueAtTime(390, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.32);
    }
  } catch {
    // Ignore autoplay/AudioContext restrictions
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file audio.'));
    reader.readAsDataURL(blob);
  });
}

export const RecitationCheckView: React.FC<RecitationCheckViewProps> = ({
  checks,
  onSaveCheckResult,
  onToggleResolveCheck,
  onDeleteCheck,
  onLogSessionFromCheck,
  isDesktopShell = false,
}) => {
  const [surahId, setSurahId] = useState<number>(1);
  const [ayahFrom, setAyahFrom] = useState<number>(1);
  const [ayahTo, setAyahTo] = useState<number>(7);
  const [setoranType, setSetoranType] = useState<SessionType>('murojaah');
  const [autoCheckOnStop, setAutoCheckOnStop] = useState<boolean>(true);
  const [autoRecordOnPass, setAutoRecordOnPass] = useState<boolean>(true);
  const [hideMushaf, setHideMushaf] = useState<boolean>(true);
  const [soundAlertEnabled, setSoundAlertEnabled] = useState<boolean>(true);

  const [mushafVerses, setMushafVerses] = useState<Array<{ numberInSurah: number; text: string }>>(
    []
  );
  const [loadingMushaf, setLoadingMushaf] = useState<boolean>(false);

  const [transcript, setTranscript] = useState<string>('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [recording, setRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [dictating, setDictating] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [activeResult, setActiveResult] = useState<RecitationCheckResult | null>(
    checks[0] ?? null
  );
  const [savedNotice, setSavedNotice] = useState<string>('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const autoCheckOnStopRef = useRef<boolean>(autoCheckOnStop);
  autoCheckOnStopRef.current = autoCheckOnStop;
  const analyzeLatestRef = useRef<(blobOverride?: Blob) => Promise<void>>(async () => {});

  const selectedSurah = getSurahById(surahId);

  // Sync URL cleanup
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [audioUrl]);

  // Fetch canonical Arabic mushaf text for reference & display (cached in localStorage)
  useEffect(() => {
    let cancelled = false;
    const cacheKey = `mutqin_mushaf_surah_${surahId}_v1`;

    const loadMushaf = async () => {
      try {
        const cached = window.localStorage.getItem(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as Array<{ numberInSurah: number; text: string }>;
          if (!cancelled && Array.isArray(parsed)) {
            setMushafVerses(parsed);
            return;
          }
        }
      } catch {
        // Ignore storage read issues
      }

      setLoadingMushaf(true);
      try {
        const res = await fetch(
          `https://api.alquran.cloud/v1/surah/${surahId}/quran-uthmani`
        );
        if (!res.ok) throw new Error('offline');
        const json = (await res.json()) as {
          data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
        };
        const ayahs = json.data?.ayahs ?? [];
        if (!cancelled && ayahs.length > 0) {
          const compact = ayahs.map((a) => ({ numberInSurah: a.numberInSurah, text: a.text }));
          setMushafVerses(compact);
          try {
            window.localStorage.setItem(cacheKey, JSON.stringify(compact));
          } catch {
            // Ignore quota
          }
        }
      } catch {
        if (!cancelled) setMushafVerses([]);
      } finally {
        if (!cancelled) setLoadingMushaf(false);
      }
    };

    void loadMushaf();
    return () => {
      cancelled = true;
    };
  }, [surahId]);

  const handleSurahChange = (nextId: number) => {
    const surah = getSurahById(nextId);
    setSurahId(nextId);
    setAyahFrom(1);
    setAyahTo(Math.min(surah.ayahs, 10));
    setErrorMsg('');
  };

  const visibleReferenceVerses = mushafVerses.filter(
    (v) => v.numberInSurah >= ayahFrom && v.numberInSurah <= ayahTo
  );
  const referencePlainText = visibleReferenceVerses
    .map((v) => `(${v.numberInSurah}) ${v.text}`)
    .join(' ');

  const handleStartRecording = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg(
        'Browser Anda belum mendukung perekaman mikrofon langsung. Gunakan unggah file audio atau input teks bacaan.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
      let recorder: MediaRecorder;
      try {
        recorder = supportedMime
          ? new MediaRecorder(stream, {
              mimeType: supportedMime,
              audioBitsPerSecond: 32000,
            })
          : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      } catch {
        recorder = supportedMime
          ? new MediaRecorder(stream, { mimeType: supportedMime })
          : new MediaRecorder(stream);
      }

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());

        if (autoCheckOnStopRef.current && blob.size > 0) {
          void analyzeLatestRef.current(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg(
        'Izin mikrofon ditolak atau perangkat audio tidak tersedia. Beri izin mikrofon lalu coba lagi.'
      );
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(file);
    setAudioUrl(URL.createObjectURL(file));
  };

  const handleToggleDictation = () => {
    setErrorMsg('');
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg(
        'Dikte suara otomatis belum tersedia di browser ini. Anda dapat mengetik teks Arab atau menggunakan Rekam Suara.'
      );
      return;
    }

    if (dictating && recognitionRef.current) {
      recognitionRef.current.stop();
      setDictating(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = 'ar-SA';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript + ' ';
      }
      setTranscript(combined.trim());
    };
    recognition.onerror = () => {
      setDictating(false);
    };
    recognition.onend = () => {
      setDictating(false);
    };
    recognitionRef.current = recognition;
    recognition.start();
    setDictating(true);
  };

  const handleAnalyzeRecitation = async (blobOverride?: Blob) => {
    setErrorMsg('');
    setSavedNotice('');

    const targetBlob = blobOverride ?? audioBlob;

    if (ayahFrom < 1 || ayahTo < ayahFrom || ayahTo > selectedSurah.ayahs) {
      setErrorMsg(`Rentang ayat harus antara 1 dan ${selectedSurah.ayahs}.`);
      return;
    }
    if (!targetBlob && !transcript.trim()) {
      setErrorMsg('Rekam suara bacaan Anda atau masukkan teks bacaan terlebih dahulu.');
      return;
    }

    if (targetBlob && targetBlob.size > 3.2 * 1024 * 1024) {
      setErrorMsg(
        'Ukuran rekaman audio terlalu besar (> 3,2 MB). Coba rekam setoran dengan rentang ayat yang lebih singkat.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let audioBase64 = '';
      let audioMimeType = '';
      if (targetBlob) {
        audioBase64 = await blobToBase64(targetBlob);
        audioMimeType = targetBlob.type || 'audio/webm';
      }

      const response = await fetch('/api/recitation/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/x-ndjson, application/json',
        },
        body: JSON.stringify({
          surahId,
          surahName: selectedSurah.name,
          ayahFrom,
          ayahTo,
          audioBase64: audioBase64 || undefined,
          audioMimeType: audioMimeType || undefined,
          transcript: transcript.trim() || undefined,
          referenceText: referencePlainText || undefined,
        }),
      });

      const payload = await parseApiJsonResponse<Partial<RecitationCheckResult>>(
        response,
        'Gagal memeriksa bacaan.'
      );

      const mistakes = Array.isArray(payload.daftarKesalahan) ? payload.daftarKesalahan : [];
      const skorKelancaran =
        typeof payload.skorKelancaran === 'number'
          ? Math.max(0, Math.min(100, Math.round(payload.skorKelancaran)))
          : mistakes.length === 0
            ? 96
            : 75;
      const status: RecitationCheckResult['status'] =
        payload.status === 'mutqin' ||
        payload.status === 'lancar' ||
        payload.status === 'perlu_perbaikan'
          ? payload.status
          : mistakes.length === 0
            ? 'mutqin'
            : 'perlu_perbaikan';

      const autoDecision = evaluateMusyrifAutoLog({
        surahId,
        ayahFrom,
        ayahTo,
        skorKelancaran,
        status,
        mistakesCount: mistakes.length,
        sessionType: setoranType,
        autoRecordEnabled: autoRecordOnPass,
      });

      const result: RecitationCheckResult = {
        id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        surahId,
        surahName: selectedSurah.name,
        ayahFrom,
        ayahTo,
        skorKelancaran,
        status,
        transkripTerdeteksi: payload.transkripTerdeteksi || transcript.trim(),
        teksReferensi: payload.teksReferensi || referencePlainText,
        ringkasan:
          payload.ringkasan ||
          (mistakes.length === 0
            ? 'Bacaan sesuai mushaf tanpa kesalahan yang terdeteksi.'
            : `Ditemukan ${mistakes.length} catatan perbaikan bacaan.`),
        daftarKesalahan: mistakes,
        createdAtMs: Date.now(),
        resolved: mistakes.length === 0,
        ...(autoDecision.shouldAutoLog
          ? {
              autoLoggedType: setoranType,
              autoMarkedSurah: autoDecision.markSurahMemorized,
            }
          : {}),
      };

      setActiveResult(result);
      onSaveCheckResult(result);

      if (autoDecision.shouldAutoLog) {
        const typeLabel = setoranType === 'hafalan_baru' ? 'Hafalan Baru' : 'Murojaah';
        const autoNote = `Setoran Musyrif AI (${skorKelancaran}%): ${result.ringkasan}`;
        await onLogSessionFromCheck(
          {
            type: setoranType,
            surahId: result.surahId,
            surahName: result.surahName,
            juzNumber: getSurahById(result.surahId).juzStart,
            ayahFrom: result.ayahFrom,
            ayahTo: result.ayahTo,
            pagesCount: autoDecision.pagesEstimate,
            quality: autoDecision.quality,
            dateKey: formatLocalDateKey(new Date()),
            notes: autoNote.slice(0, 300),
          },
          { markSurahMemorized: autoDecision.markSurahMemorized }
        );
        setSavedNotice(
          `Setoran lulus (${skorKelancaran}%) & otomatis tercatat sebagai ${typeLabel} (${autoDecision.pagesEstimate} hal)${
            autoDecision.markSurahMemorized
              ? ` · Surat ${result.surahName} otomatis ditandai terhafal.`
              : '.'
          }`
        );
      }

      if (soundAlertEnabled) {
        playMistakeAlertTone(mistakes.length > 0);
      }

      if (
        mistakes.length > 0 &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        new Notification(`Mutqin — ${mistakes.length} Kesalahan Bacaan Terdeteksi`, {
          body: `QS. ${selectedSurah.name} ayat ${ayahFrom}–${ayahTo}: ${mistakes[0].catatan}`,
          icon: '/pwa-192x192.png',
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kendala saat menganalisis bacaan.'
      );
    } finally {
      setSubmitting(false);
    }
  };
  analyzeLatestRef.current = handleAnalyzeRecitation;

  const handleSaveAsSession = async (res: RecitationCheckResult, sessionType: SessionType) => {
    const pagesEstimate = Math.max(
      0.25,
      Math.round(((res.ayahTo - res.ayahFrom + 1) / Math.max(1, selectedSurah.ayahs)) * selectedSurah.pages * 4) /
        4
    );
    const quality =
      res.daftarKesalahan.length === 0
        ? 'mutqin'
        : res.daftarKesalahan.length === 1
          ? 'lancar'
          : 'perlu_ulang';

    const mistakeNote =
      res.daftarKesalahan.length > 0
        ? `Koreksi AI (${res.daftarKesalahan.length} catatan): Ayat ${res.daftarKesalahan
            .map((m) => m.ayat)
            .slice(0, 3)
            .join(', ')} — ${res.daftarKesalahan[0].catatan}`
        : `Koreksi bacaan AI: ${res.skorKelancaran}% Mutqin.`;

    await onLogSessionFromCheck(
      {
        type: sessionType,
        surahId: res.surahId,
        surahName: res.surahName,
        juzNumber: getSurahById(res.surahId).juzStart,
        ayahFrom: res.ayahFrom,
        ayahTo: res.ayahTo,
        pagesCount: Math.min(20, pagesEstimate),
        quality,
        dateKey: formatLocalDateKey(new Date()),
        notes: mistakeNote.slice(0, 300),
      },
      {
        markSurahMemorized:
          sessionType === 'hafalan_baru' &&
          res.ayahFrom === 1 &&
          res.ayahTo >= getSurahById(res.surahId).ayahs,
      }
    );
    setSavedNotice('Hasil setoran berhasil dicatat ke Riwayat Sesi.');
  };

  const unresolvedCount = checks.filter((c) => !c.resolved && c.daftarKesalahan.length > 0).length;

  return (
    <div className={isDesktopShell ? 'space-y-8' : 'space-y-5'}>
      {/* Header */}
      <div
        className={`flex gap-4 border-b border-[var(--border-hairline)] ${
          isDesktopShell ? 'flex-row items-end justify-between pb-6' : 'flex-col pb-5'
        }`}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Koreksi Bacaan & Pemberitahuan Kesalahan
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Uji setoran hafalan Anda (Tasmi&apos;) lewat rekaman suara atau dikte Arab, lengkap dengan deteksi salah harakat, lafaz, dan ayat yang terlewat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSoundAlertEnabled((v) => !v)}
          className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap self-start"
        >
          {soundAlertEnabled ? (
            <Volume2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4 text-[var(--text-secondary)]" aria-hidden="true" />
          )}
          <span>{soundAlertEnabled ? 'Nada Peringatan: Aktif' : 'Nada Peringatan: Hening'}</span>
        </button>
      </div>

      {/* Main Split Grid */}
      <div className={`grid gap-6 ${isDesktopShell ? 'grid-cols-12 items-start' : 'grid-cols-1'}`}>
        {/* Left: Target Surah & Recitation Recorder */}
        <section
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-5 ${
            isDesktopShell ? 'col-span-6 p-6' : 'p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              1. Pilih Ayat & Rekam Bacaan
            </h2>
            <button
              type="button"
              onClick={() => setHideMushaf((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
            >
              {hideMushaf ? (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lihat Teks Mushaf</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sembunyikan (Tasmi&apos;)</span>
                </>
              )}
            </button>
          </div>

          {/* Musyrif Setoran Mode & Auto-Record Controls */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Tujuan Setoran ke Musyrif AI
              </span>
              <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setSetoranType('murojaah')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    setoranType === 'murojaah'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Setoran Murojaah
                </button>
                <button
                  type="button"
                  onClick={() => setSetoranType('hafalan_baru')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    setoranType === 'hafalan_baru'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Setoran Hafalan Baru
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-[var(--border-hairline)]">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={autoRecordOnPass}
                  onChange={(e) => setAutoRecordOnPass(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--accent)] rounded shrink-0"
                />
                <span>
                  <strong>Otomatis catat setoran</strong> ke riwayat &amp; progres jika bacaan benar semua (0 kesalahan, skor ≥ 90%)
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={autoCheckOnStop}
                  onChange={(e) => setAutoCheckOnStop(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--accent)] rounded shrink-0"
                />
                <span>
                  Langsung periksa ke Musyrif AI segera setelah rekaman suara dihentikan
                </span>
              </label>
            </div>
          </div>

          {/* Surah + Ayah range */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="koreksi-surah"
                className="block text-xs text-[var(--text-secondary)] mb-1.5"
              >
                Surat (114 Surat)
              </label>
              <select
                id="koreksi-surah"
                value={surahId}
                onChange={(e) => handleSurahChange(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                {SURAHS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}. {s.name} ({s.ayahs} ayat)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="koreksi-ayah-from"
                className="block text-xs text-[var(--text-secondary)] mb-1.5"
              >
                Dari Ayat
              </label>
              <input
                id="koreksi-ayah-from"
                type="number"
                min={1}
                max={selectedSurah.ayahs}
                value={ayahFrom}
                onChange={(e) => setAyahFrom(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num"
              />
            </div>
            <div>
              <label
                htmlFor="koreksi-ayah-to"
                className="block text-xs text-[var(--text-secondary)] mb-1.5"
              >
                Sampai Ayat
              </label>
              <input
                id="koreksi-ayah-to"
                type="number"
                min={1}
                max={selectedSurah.ayahs}
                value={ayahTo}
                onChange={(e) => setAyahTo(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num"
              />
            </div>
          </div>

          {/* Optional Mushaf Text Preview */}
          {!hideMushaf && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 max-h-52 overflow-y-auto">
              {loadingMushaf ? (
                <p className="text-xs text-[var(--text-secondary)]">Memuat teks mushaf...</p>
              ) : visibleReferenceVerses.length > 0 ? (
                <p dir="rtl" className="font-arabic text-xl leading-[2.2] text-[var(--text-primary)]">
                  {visibleReferenceVerses.map((v) => (
                    <span key={v.numberInSurah}>
                      {v.text}{' '}
                      <span className="text-sm font-mono-num text-[var(--accent)] mx-1">
                        ﴿{v.numberInSurah}﴾
                      </span>{' '}
                    </span>
                  ))}
                </p>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  Teks mushaf tidak tersedia saat offline; sistem koreksi tetap memeriksa dari hafalan mushaf saat online.
                </p>
              )}
            </div>
          )}

          {/* Audio Recorder & File Upload */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Rekam Suara Bacaan
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {recording
                    ? `Sedang merekam... ${Math.floor(recordSeconds / 60)}:${String(recordSeconds % 60).padStart(2, '0')}`
                    : audioBlob
                      ? 'Rekaman audio siap diperiksa.'
                      : 'Bacakan ayat dengan jelas di dekat mikrofon.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!recording ? (
                  <button
                    type="button"
                    onClick={() => void handleStartRecording()}
                    className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>{audioBlob ? 'Rekam Ulang Setoran' : 'Mulai Setoran Suara'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    className="inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-[var(--danger)] text-white text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {autoCheckOnStop ? 'Selesai & Setor ke Musyrif' : 'Hentikan Rekam'}
                    </span>
                  </button>
                )}

                <label className="inline-flex items-center gap-1.5 px-3 min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer whitespace-nowrap">
                  <FileAudio className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>Unggah Audio</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleUploadAudio}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {audioUrl && (
              <div className="flex items-center gap-3 pt-2 border-t border-[var(--border-hairline)]">
                <audio controls src={audioUrl} className="w-full h-9" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(audioUrl);
                    setAudioUrl('');
                    setAudioBlob(null);
                  }}
                  aria-label="Hapus rekaman audio"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--danger)]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Optional Arabic Transcript / Live Dictation */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="koreksi-transcript"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Atau Tulis / Dikte Teks Bacaan Arab (opsional)
              </label>
              <button
                type="button"
                onClick={handleToggleDictation}
                className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                {dictating ? 'Hentikan Dikte Arab' : 'Dikte Suara Arab'}
              </button>
            </div>
            <textarea
              id="koreksi-transcript"
              dir="rtl"
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="اكتب أو أملِ الآيات التي قرأتها هنا للمقارنة..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 font-arabic text-lg text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger)]/40 bg-[var(--bg-canvas)] px-4 py-3 text-xs text-[var(--danger)]"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={submitting || recording}
            onClick={() => void handleAnalyzeRecitation()}
            className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Memeriksa Bacaan...</span>
              </>
            ) : (
              <span>Periksa Bacaan & Deteksi Kesalahan</span>
            )}
          </button>
        </section>

        {/* Right: Correction Result & Mistake Alert Panel */}
        <section
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-5 ${
            isDesktopShell ? 'col-span-6 p-6' : 'p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              2. Hasil Koreksi & Peringatan Kesalahan
            </h2>
            {unresolvedCount > 0 && (
              <span className="text-xs font-mono-num font-semibold text-[var(--danger)]">
                {unresolvedCount} sesi perlu murojaah
              </span>
            )}
          </div>

          {!activeResult ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-[var(--border-hairline)] rounded-xl px-4">
              <BookOpen className="w-6 h-6 text-[var(--accent)] mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Belum ada sesi koreksi yang dijalankan
              </p>
              <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                Pilih surat dan ayat, rekam suara bacaan atau ketik teks Arab, lalu tekan tombol periksa untuk melihat peringatan kesalahan harakat, lafaz, atau ayat yang tertukar.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Alert Banner */}
              <div
                role="status"
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  activeResult.daftarKesalahan.length > 0
                    ? 'border-[var(--danger)]/45 bg-[var(--bg-canvas)]'
                    : 'border-[var(--accent)]/45 bg-[var(--accent-soft)]'
                }`}
              >
                {activeResult.daftarKesalahan.length > 0 ? (
                  <AlertTriangle
                    className="w-5 h-5 text-[var(--danger)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {activeResult.daftarKesalahan.length > 0
                        ? `Pemberitahuan: ${activeResult.daftarKesalahan.length} Kesalahan Bacaan Ditemukan`
                        : 'MasyaAllah, Bacaan Tepat & Lancar'}
                    </p>
                    <span className="text-sm font-mono-num font-semibold text-[var(--text-primary)]">
                      {activeResult.skorKelancaran}%
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    QS. {activeResult.surahName} (Ayat {activeResult.ayahFrom}–{activeResult.ayahTo}) ·{' '}
                    {activeResult.ringkasan}
                  </p>
                </div>
              </div>

              {/* Detailed Mistakes List */}
              {activeResult.daftarKesalahan.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    Rincian Kesalahan & Perbaikan
                  </p>
                  {activeResult.daftarKesalahan.map((mistake, idx) => (
                    <div
                      key={`${mistake.ayat}-${idx}`}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Ayat {mistake.ayat} · {MISTAKE_TYPE_LABEL[mistake.jenis] || mistake.jenis}
                        </span>
                        <span
                          className={`font-medium ${
                            mistake.tingkat === 'berat'
                              ? 'text-[var(--danger)]'
                              : mistake.tingkat === 'sedang'
                                ? 'text-[var(--accent-warm)]'
                                : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {SEVERITY_LABEL[mistake.tingkat] || mistake.tingkat}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-right">
                        <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--bg-surface)] p-2.5">
                          <span className="block text-left text-[11px] text-[var(--danger)] mb-1">
                            Bacaan Terdeteksi
                          </span>
                          <p dir="rtl" className="font-arabic text-lg text-[var(--text-primary)]">
                            {mistake.bacaanPengguna || '—'}
                          </p>
                        </div>
                        <div className="rounded-lg border border-[var(--accent)]/35 bg-[var(--bg-surface)] p-2.5">
                          <span className="block text-left text-[11px] text-[var(--accent)] mb-1">
                            Seharusnya (Mushaf)
                          </span>
                          <p dir="rtl" className="font-arabic text-lg text-[var(--text-primary)]">
                            {mistake.bacaanSeharusnya || '—'}
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {mistake.catatan}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Auto-logged Musyrif Confirmation OR Manual Actions */}
              {activeResult.autoLoggedType ? (
                <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--text-primary)] space-y-1">
                  <p className="font-semibold text-[var(--accent)]">
                    Setoran Diterima Musyrif AI &amp; Otomatis Tercatat
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    Tersimpan otomatis ke Riwayat sebagai{' '}
                    <strong>
                      {activeResult.autoLoggedType === 'hafalan_baru'
                        ? 'Hafalan Baru'
                        : 'Murojaah'}
                    </strong>
                    {activeResult.autoMarkedSurah
                      ? ` · Surat ${activeResult.surahName} otomatis ditandai terhafal.`
                      : '.'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => void handleSaveAsSession(activeResult, 'murojaah')}
                    className="px-3.5 min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-medium hover:opacity-90 whitespace-nowrap"
                  >
                    Simpan sebagai Murojaah
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveAsSession(activeResult, 'hafalan_baru')}
                    className="px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
                  >
                    Simpan sebagai Hafalan Baru
                  </button>
                  {activeResult.daftarKesalahan.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onToggleResolveCheck(activeResult.id)}
                      className="px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                    >
                      {activeResult.resolved ? 'Buka Tanda Perlu Ulang' : 'Tandai Sudah Diperbaiki'}
                    </button>
                  )}
                </div>
              )}

              {savedNotice && !activeResult.autoLoggedType && (
                <p role="status" className="text-xs font-medium text-[var(--accent)]">
                  {savedNotice}
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* History of Recitation Checks & Mistake Alerts */}
      {checks.length > 0 && (
        <section
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4 ${
            isDesktopShell ? 'p-6' : 'p-5'
          }`}
        >
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Riwayat Koreksi & Catatan Kesalahan ({checks.length})
          </h2>
          <ul className="divide-y divide-[var(--border-hairline)]">
            {checks.map((item) => (
              <li
                key={item.id}
                className={`py-3.5 flex gap-3 ${
                  isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveResult(item)}
                  className="text-left flex-1 min-w-0 hover:opacity-80"
                >
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    QS. {item.surahName} · Ayat {item.ayahFrom}–{item.ayahTo} ·{' '}
                    <span className="font-mono-num">{item.skorKelancaran}%</span>
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {item.daftarKesalahan.length === 0
                      ? 'Bebas kesalahan'
                      : item.resolved
                        ? `${item.daftarKesalahan.length} catatan (Sudah diperbaiki)`
                        : `${item.daftarKesalahan.length} kesalahan perlu diulang`}
                    {' · '}
                    {item.ringkasan}
                  </p>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {item.daftarKesalahan.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onToggleResolveCheck(item.id)}
                      className="px-3 min-h-[36px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
                    >
                      {item.resolved ? 'Perlu Ulang' : 'Tandai Selesai'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteCheck(item.id)}
                    aria-label={`Hapus riwayat koreksi ${item.surahName}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
