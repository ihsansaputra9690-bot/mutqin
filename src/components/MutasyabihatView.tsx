import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookCheck,
  GitCompare,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { MutasyabihatCategory, MutasyabihatEntry } from '../types/mutqin';
import { MUTASYABIHAT_ENTRIES } from '../utils/mutasyabihatData';
import { SURAHS, getSurahById } from '../utils/quranData';
import {
  findMutasyabihatForTargetSurah,
  suggestNextTargetSurahId,
} from '../utils/mutqinLogic';
import { parseApiJsonResponse } from '../utils/apiResponse';
import type { AppTab } from './TopBar';

interface MutasyabihatViewProps {
  memorizedSurahIds: number[];
  onNavigate: (tab: AppTab) => void;
  isDesktopShell?: boolean;
}

const CATEGORY_LABELS: Record<'all' | MutasyabihatCategory, string> = {
  all: 'Semua',
  kemiripan_awal_ayat: 'Awal Ayat',
  kemiripan_akhir_ayat: 'Akhir Ayat',
  kisah_serupa: 'Kisah Serupa',
  perbedaan_kata_kunci: 'Beda Kata Kunci',
};

const AI_CACHE_KEY = 'mutqin_mutasyabihat_ai_cache_v1';

function loadAiCache(): Record<string, MutasyabihatEntry[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(AI_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, MutasyabihatEntry[]>) : {};
  } catch {
    return {};
  }
}

export const MutasyabihatView: React.FC<MutasyabihatViewProps> = ({
  memorizedSurahIds,
  onNavigate,
  isDesktopShell = false,
}) => {
  const [targetSurahId, setTargetSurahId] = useState<number>(() =>
    suggestNextTargetSurahId(memorizedSurahIds)
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | MutasyabihatCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [aiCache, setAiCache] = useState<Record<string, MutasyabihatEntry[]>>(() =>
    loadAiCache()
  );
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string>('');

  const memorizedSet = useMemo(() => new Set(memorizedSurahIds), [memorizedSurahIds]);
  const targetSurah = getSurahById(targetSurahId);
  const cacheKey = `${targetSurahId}_${memorizedSurahIds.slice().sort((a, b) => a - b).join(',')}`;

  const combinedEntries = useMemo(() => {
    const aiItems = aiCache[cacheKey] ?? [];
    return [...MUTASYABIHAT_ENTRIES, ...aiItems];
  }, [aiCache, cacheKey]);

  const grouped = useMemo(
    () => findMutasyabihatForTargetSurah(targetSurahId, memorizedSurahIds, combinedEntries),
    [targetSurahId, memorizedSurahIds, combinedEntries]
  );

  const matchesFilter = (entry: MutasyabihatEntry): boolean => {
    if (categoryFilter !== 'all' && entry.kategori !== categoryFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.judul.toLowerCase().includes(q) ||
      entry.ringkasanPerbedaan.toLowerCase().includes(q) ||
      entry.kaidahPengingat.toLowerCase().includes(q) ||
      entry.ayatTerkait.some(
        (ref) =>
          ref.surahName.toLowerCase().includes(q) ||
          ref.arabicText.includes(searchQuery.trim()) ||
          ref.perbedaanKata.toLowerCase().includes(q)
      )
    );
  };

  const filteredPriority = grouped.prioritasHafalan.filter((item) => matchesFilter(item.entry));
  const filteredOther = grouped.lainnya.filter((entry) => matchesFilter(entry));

  const quickNextTargets = useMemo(() => {
    const popular = [67, 68, 69, 71, 36, 18, 2, 3, 55, 57, 79, 82];
    const unmemorized = popular.filter((id) => !memorizedSet.has(id)).slice(0, 6);
    return unmemorized.length > 0 ? unmemorized : popular.slice(0, 6);
  }, [memorizedSet]);

  const handleFetchAiMutasyabihat = async () => {
    setAiError('');
    setLoadingAi(true);
    try {
      const memorizedNames = memorizedSurahIds
        .slice(0, 50)
        .map((id) => getSurahById(id).name);

      const res = await fetch('/api/mutasyabihat/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/x-ndjson, application/json',
        },
        body: JSON.stringify({
          targetSurahId,
          targetSurahName: targetSurah.name,
          memorizedSurahNames: memorizedNames,
        }),
      });
      const payload = await parseApiJsonResponse<{
        items?: Array<Omit<MutasyabihatEntry, 'id'>>;
      }>(res, 'Gagal memuat analisis mutasyabihat.');
      const normalized: MutasyabihatEntry[] = (payload.items ?? []).map((item, idx) => ({
        ...item,
        id: `ai_mut_${targetSurahId}_${Date.now()}_${idx}`,
        source: 'ai',
      }));
      const nextCache = { ...aiCache, [cacheKey]: normalized };
      setAiCache(nextCache);
      try {
        window.localStorage.setItem(AI_CACHE_KEY, JSON.stringify(nextCache));
      } catch {
        // Ignore quota
      }
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Gagal memuat analisis mutasyabihat AI.'
      );
    } finally {
      setLoadingAi(false);
    }
  };

  const renderEntryCard = (
    entry: MutasyabihatEntry,
    matchedMemorizedSurahIds: number[] = []
  ) => (
    <article
      key={entry.id}
      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">{entry.judul}</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {CATEGORY_LABELS[entry.kategori]}
            {entry.source === 'ai' ? ' · Analisis AI' : ' · Referensi Mushaf'}
            {matchedMemorizedSurahIds.length > 0 &&
              ` · Bertemu dengan hafalan Anda (${matchedMemorizedSurahIds
                .map((id) => getSurahById(id).name)
                .join(', ')})`}
          </p>
        </div>
      </div>

      {/* Verse comparison grid */}
      <div
        className={`grid gap-3 ${
          isDesktopShell && entry.ayatTerkait.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {entry.ayatTerkait.map((ref, idx) => {
          const isTarget = ref.surahId === targetSurahId;
          const isMemorized = memorizedSet.has(ref.surahId);

          return (
            <div
              key={`${entry.id}-${ref.surahId}-${ref.ayahNumber}-${idx}`}
              className={`rounded-xl border p-4 space-y-2 ${
                isTarget
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : isMemorized
                    ? 'border-[var(--accent-warm)]/60 bg-[var(--bg-canvas)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  QS. {ref.surahName} : Ayat{' '}
                  <span className="font-mono-num">{ref.ayahNumber}</span>
                </span>
                <span
                  className={`font-medium ${
                    isTarget
                      ? 'text-[var(--accent)]'
                      : isMemorized
                        ? 'text-[var(--accent-warm)]'
                        : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {isTarget ? 'Target Baru' : isMemorized ? 'Sudah Anda Hafal' : 'Pembanding'}
                </span>
              </div>

              <p
                dir="rtl"
                className="font-arabic text-xl leading-[2.0] text-[var(--text-primary)] text-right"
              >
                {ref.arabicText}
              </p>

              <p className="text-xs text-[var(--text-secondary)] pt-1 border-t border-[var(--border-hairline)]">
                Kunci pembeda: <strong className="text-[var(--text-primary)]">{ref.perbedaanKata}</strong>
              </p>
            </div>
          );
        })}
      </div>

      {/* Explanation & Dhabt rule */}
      <div className="rounded-xl bg-[var(--bg-subtle)] p-4 space-y-1.5 text-xs leading-relaxed">
        <p className="text-[var(--text-primary)]">{entry.ringkasanPerbedaan}</p>
        <p className="text-[var(--text-secondary)]">
          <strong className="text-[var(--accent)]">Kaidah Pengingat (Dhabt):</strong>{' '}
          {entry.kaidahPengingat}
        </p>
      </div>
    </article>
  );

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
            Peta Ayat Mutasyabihat
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Ketahui ayat-ayat yang mirip sebelum menghafal surat baru, diprioritaskan dengan {memorizedSurahIds.length} surat yang sudah Anda hafal agar tidak tertukar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('hafalan')}
          className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap self-start"
        >
          <BookCheck className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          <span>Kelola Hafalan Saya ({memorizedSurahIds.length})</span>
        </button>
      </div>

      {/* Target New Surah Selector */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4 ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div
          className={`flex gap-4 ${
            isDesktopShell ? 'flex-row items-end justify-between' : 'flex-col'
          }`}
        >
          <div className="flex-1 min-w-0 space-y-1.5">
            <label
              htmlFor="mutasyabihat-target-surah"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Pilih Surat Baru yang Ingin Dihafal
            </label>
            <select
              id="mutasyabihat-target-surah"
              value={targetSurahId}
              onChange={(e) => setTargetSurahId(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
            >
              {SURAHS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.name} ({s.arabic}) — {s.ayahs} ayat
                  {memorizedSet.has(s.id) ? ' [Sudah Terhafal]' : ''}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={loadingAi}
            onClick={() => void handleFetchAiMutasyabihat()}
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loadingAi ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Memuat Mutasyabihat...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Muat Analisis Mutasyabihat Lengkap (AI)</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Next Surah Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--text-secondary)]">Rekomendasi surat berikutnya:</span>
          {quickNextTargets.map((id) => {
            const s = getSurahById(id);
            const active = targetSurahId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTargetSurahId(id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s.id}. {s.name}
              </button>
            );
          })}
        </div>

        {aiError && (
          <p role="alert" className="text-xs text-[var(--danger)] font-medium">
            {aiError}
          </p>
        )}
      </section>

      {/* Filter & Search Bar */}
      <div className={`flex gap-3 ${isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'}`}>
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)] self-start">
          {(Object.keys(CATEGORY_LABELS) as Array<'all' | MutasyabihatCategory>).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari ayat mutasyabihat"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kata kunci atau nama surat..."
            className={`min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs text-[var(--text-primary)] ${
              isDesktopShell ? 'w-64' : 'w-full'
            }`}
          />
        </div>
      </div>

      {/* Section 1: Overlaps with User's Already-Memorized Surahs */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <GitCompare className="w-4 h-4 text-[var(--accent-warm)] shrink-0" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Titik Rawan Tertukar dengan Hafalan Anda ({filteredPriority.length})
          </h2>
        </div>

        {filteredPriority.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                {memorizedSurahIds.length === 0
                  ? 'Anda belum menandai surat yang sudah dihafal di menu Hafalan.'
                  : `Belum ditemukan irisan mutasyabihat lokal antara QS. ${targetSurah.name} dan daftar surat terhafal Anda.`}
              </p>
            </div>
            <button
              type="button"
              disabled={loadingAi}
              onClick={() => void handleFetchAiMutasyabihat()}
              className="px-3.5 min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              Cek Lebih Dalam via AI
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPriority.map((item) =>
              renderEntryCard(item.entry, item.matchedMemorizedSurahIds)
            )}
          </div>
        )}
      </section>

      {/* Section 2: Other Mutasyabihat in Target Surah */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Mutasyabihat Lainnya di QS. {targetSurah.name} ({filteredOther.length})
        </h2>

        {filteredOther.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)] space-y-3">
            <p>
              Klik &ldquo;Muat Analisis Mutasyabihat Lengkap (AI)&rdquo; di atas untuk memuat daftar ayat mutasyabihat lengkap bagi QS. {targetSurah.name}.
            </p>
          </div>
        ) : (
          <div className="space-y-4">{filteredOther.map((entry) => renderEntryCard(entry))}</div>
        )}
      </section>
    </div>
  );
};
