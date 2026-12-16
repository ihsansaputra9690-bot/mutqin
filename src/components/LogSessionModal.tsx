import React, { useEffect, useMemo, useState } from 'react';
import { GitCompare, X } from 'lucide-react';
import type { SessionLog, SessionQuality, SessionType } from '../types/mutqin';
import { MUTASYABIHAT_ENTRIES } from '../utils/mutasyabihatData';
import { SURAHS, getSurahById } from '../utils/quranData';
import {
  findMutasyabihatForTargetSurah,
  formatLocalDateKey,
  sanitizeSessionLogInput,
} from '../utils/mutqinLogic';

interface LogSessionModalProps {
  isOpen: boolean;
  initialType?: SessionType;
  editingLog?: SessionLog | null;
  memorizedSurahIds?: number[];
  onOpenMutasyabihat?: () => void;
  onClose: () => void;
  onSubmit: (
    data: Omit<SessionLog, 'id' | 'createdAtMs' | 'updatedAtMs'>,
    options: { markSurahMemorized: boolean; editId?: string }
  ) => Promise<void> | void;
}

export const LogSessionModal: React.FC<LogSessionModalProps> = ({
  isOpen,
  initialType = 'murojaah',
  editingLog,
  memorizedSurahIds = [],
  onOpenMutasyabihat,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState<SessionType>(initialType);
  const [surahId, setSurahId] = useState<number>(78);
  const [ayahFrom, setAyahFrom] = useState<number>(1);
  const [ayahTo, setAyahTo] = useState<number>(40);
  const [pagesCount, setPagesCount] = useState<string>('1');
  const [quality, setQuality] = useState<SessionQuality>('mutqin');
  const [dateKey, setDateKey] = useState<string>(formatLocalDateKey(new Date()));
  const [notes, setNotes] = useState<string>('');
  const [markSurahMemorized, setMarkSurahMemorized] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingLog) {
      setType(editingLog.type);
      setSurahId(editingLog.surahId);
      setAyahFrom(editingLog.ayahFrom);
      setAyahTo(editingLog.ayahTo);
      setPagesCount(String(editingLog.pagesCount));
      setQuality(editingLog.quality);
      setDateKey(editingLog.dateKey);
      setNotes(editingLog.notes);
      setMarkSurahMemorized(false);
    } else {
      const defaultSurah = initialType === 'hafalan_baru' ? getSurahById(67) : getSurahById(78);
      setType(initialType);
      setSurahId(defaultSurah.id);
      setAyahFrom(1);
      setAyahTo(defaultSurah.ayahs);
      setPagesCount(String(Math.max(0.5, Math.min(2, defaultSurah.pages))));
      setQuality(initialType === 'hafalan_baru' ? 'lancar' : 'mutqin');
      setDateKey(formatLocalDateKey(new Date()));
      setNotes('');
      setMarkSurahMemorized(initialType === 'hafalan_baru');
    }
  }, [isOpen, initialType, editingLog]);

  const mutasyabihatMatches = useMemo(
    () => findMutasyabihatForTargetSurah(surahId, memorizedSurahIds, MUTASYABIHAT_ENTRIES),
    [surahId, memorizedSurahIds]
  );

  if (!isOpen) return null;

  const selectedSurah = getSurahById(surahId);

  const handleSurahChange = (nextId: number) => {
    const surah = getSurahById(nextId);
    setSurahId(nextId);
    setAyahFrom(1);
    setAyahTo(surah.ayahs);
    setPagesCount(String(Math.max(0.25, Math.min(20, surah.pages))));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedPages = Number(pagesCount);
    const check = sanitizeSessionLogInput({
      type,
      surahId,
      ayahFrom,
      ayahTo,
      pagesCount: parsedPages,
      quality,
      dateKey,
      notes,
    });

    if (check.valid === false) {
      setError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(check.normalized, {
        markSurahMemorized: type === 'hafalan_baru' && markSurahMemorized,
        editId: editingLog?.id,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <h2 id="log-modal-title" className="text-base font-semibold">
            {editingLog ? 'Ubah Catatan Aktivitas' : 'Catat Murojaah atau Hafalan Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela catatan"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
          {/* Segmented control: Murojaah vs Hafalan Baru */}
          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Jenis Aktivitas
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => setType('murojaah')}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  type === 'murojaah'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Murojaah
              </button>
              <button
                type="button"
                onClick={() => setType('hafalan_baru')}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  type === 'hafalan_baru'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Hafalan Baru
              </button>
            </div>
          </div>

          {/* Surah Selector */}
          <div>
            <label
              htmlFor="log-surah"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Surat ({selectedSurah.ayahs} ayat · Juz {selectedSurah.juzStart})
            </label>
            <select
              id="log-surah"
              value={surahId}
              onChange={(e) => handleSurahChange(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:outline-2 focus:outline-[var(--accent)]"
            >
              {SURAHS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.name} ({s.arabic}) — {s.ayahs} ayat
                </option>
              ))}
            </select>
            {type === 'hafalan_baru' && mutasyabihatMatches.prioritasHafalan.length > 0 && (
              <div className="mt-2 rounded-xl border border-[var(--accent-warm)]/45 bg-[var(--bg-canvas)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <GitCompare className="w-3.5 h-3.5 text-[var(--accent-warm)] shrink-0" aria-hidden="true" />
                  <span>
                    Ada <strong className="text-[var(--text-primary)]">{mutasyabihatMatches.prioritasHafalan.length} ayat mutasyabihat</strong> dengan hafalan Anda ({mutasyabihatMatches.overlappingMemorizedSurahIds.map((id) => getSurahById(id).name).slice(0, 3).join(', ')}).
                  </span>
                </span>
                {onOpenMutasyabihat && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMutasyabihat();
                    }}
                    className="font-semibold text-[var(--accent)] hover:underline shrink-0"
                  >
                    Lihat
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Ayah range + Pages */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="log-ayah-from"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Dari Ayat
              </label>
              <input
                id="log-ayah-from"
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
                htmlFor="log-ayah-to"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Sampai Ayat
              </label>
              <input
                id="log-ayah-to"
                type="number"
                min={1}
                max={selectedSurah.ayahs}
                value={ayahTo}
                onChange={(e) => setAyahTo(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num"
              />
            </div>
            <div>
              <label
                htmlFor="log-pages"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Halaman
              </label>
              <input
                id="log-pages"
                type="number"
                step="0.25"
                min={0.25}
                max={604}
                value={pagesCount}
                onChange={(e) => setPagesCount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num"
              />
            </div>
          </div>

          {/* Quick page buttons */}
          <div className="flex flex-wrap gap-2">
            {[0.5, 1, 2, 5, 10, 20].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setPagesCount(String(preset))}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono-num border transition-colors ${
                  Number(pagesCount) === preset
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {preset} hal
              </button>
            ))}
          </div>

          {/* Quality + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Kualitas Kelancaran
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
                {(
                  [
                    { id: 'mutqin', label: 'Mutqin' },
                    { id: 'lancar', label: 'Lancar' },
                    { id: 'perlu_ulang', label: 'Ulang' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQuality(q.id)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      quality === q.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="log-date"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Tanggal
              </label>
              <input
                id="log-date"
                type="date"
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="log-notes"
              className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
            >
              Catatan Singkat (opsional)
            </label>
            <textarea
              id="log-notes"
              rows={2}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Lancar tanpa melihat mushaf, perhatikan ayat 15..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60"
            />
          </div>

          {type === 'hafalan_baru' && !editingLog && (
            <label className="flex items-center gap-2.5 text-sm text-[var(--text-primary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={markSurahMemorized}
                onChange={(e) => setMarkSurahMemorized(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)] rounded"
              />
              <span>Tandai Surah {selectedSurah.name} sudah terhafal</span>
            </label>
          )}

          {error && (
            <p role="alert" className="text-sm text-[var(--danger)] font-medium">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editingLog ? 'Simpan Perubahan' : 'Simpan Catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
