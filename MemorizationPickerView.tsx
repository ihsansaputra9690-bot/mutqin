import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { JUZ_LIST, SURAHS } from '../utils/quranData';
import {
  applySurahRange,
  calculateMemorizationSummary,
  toggleJuzSelection,
} from '../utils/mutqinLogic';

interface MemorizationPickerViewProps {
  memorizedSurahIds: number[];
  memorizedJuzIds: number[];
  onUpdateMemorization: (surahIds: number[], juzIds: number[]) => void;
  isDesktopShell?: boolean;
}

export const MemorizationPickerView: React.FC<MemorizationPickerViewProps> = ({
  memorizedSurahIds,
  memorizedJuzIds,
  onUpdateMemorization,
  isDesktopShell = false,
}) => {
  const [pickerMode, setPickerMode] = useState<'juz' | 'surah'>('juz');
  const [fromSurah, setFromSurah] = useState<number>(78);
  const [toSurah, setToSurah] = useState<number>(114);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');

  const summary = calculateMemorizationSummary(memorizedSurahIds);
  const memorizedSet = useMemo(() => new Set(memorizedSurahIds), [memorizedSurahIds]);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        String(s.id) === q ||
        `juz ${s.juzStart}` === q
    );
  }, [searchQuery]);

  const handleToggleJuz = (juzNumber: number) => {
    const next = toggleJuzSelection(memorizedJuzIds, memorizedSurahIds, juzNumber);
    onUpdateMemorization(next.memorizedSurahIds, next.memorizedJuzIds);
    setFeedback(`Juz ${juzNumber} diperbarui.`);
  };

  const handleApplyRange = (mode: 'add' | 'remove') => {
    const next = applySurahRange(memorizedSurahIds, fromSurah, toSurah, mode);
    onUpdateMemorization(next.memorizedSurahIds, next.memorizedJuzIds);
    const low = Math.min(fromSurah, toSurah);
    const high = Math.max(fromSurah, toSurah);
    setFeedback(
      mode === 'add'
        ? `Surat ${low}–${high} ditandai terhafal.`
        : `Surat ${low}–${high} dihapus dari hafalan.`
    );
  };

  const handleToggleSingleSurah = (surahId: number) => {
    const mode = memorizedSet.has(surahId) ? 'remove' : 'add';
    const next = applySurahRange(memorizedSurahIds, surahId, surahId, mode);
    onUpdateMemorization(next.memorizedSurahIds, next.memorizedJuzIds);
  };

  const handleSelectJuz30 = () => {
    const next = applySurahRange(memorizedSurahIds, 78, 114, 'add');
    onUpdateMemorization(next.memorizedSurahIds, next.memorizedJuzIds);
    setFeedback('Juz 30 (An-Naba\' – An-Nas) ditandai terhafal.');
  };

  const handleClearAll = () => {
    onUpdateMemorization([], []);
    setFeedback('Semua pilihan hafalan awal direset.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div
        className={`flex gap-4 border-b border-[var(--border-hairline)] ${
          isDesktopShell ? 'flex-row items-end justify-between pb-6' : 'flex-col pb-5'
        }`}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Pemilihan Cepat Hafalan Awal
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Tandai hafalan yang sudah Anda miliki per Juz (1–30) atau pilih rentang di antara 114 surat.
          </p>
        </div>

        <div className="text-sm font-mono-num text-[var(--text-primary)] shrink-0">
          <span>{summary.totalJuz} Juz</span>
          <span aria-hidden="true" className="text-[var(--text-secondary)]"> · </span>
          <span>{summary.totalSurahs}/114 Surat</span>
          <span aria-hidden="true" className="text-[var(--text-secondary)]"> · </span>
          <span>{summary.estimatedPages} hal</span>
        </div>
      </div>

      {/* Mode Switch + Quick Presets */}
      <div
        className={`flex gap-4 ${
          isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
        }`}
      >
        <div
          role="tablist"
          aria-label="Mode pemilihan hafalan"
          className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={pickerMode === 'juz'}
            onClick={() => setPickerMode('juz')}
            className={`px-4 min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              pickerMode === 'juz'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Per Juz (1–30)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pickerMode === 'surah'}
            onClick={() => setPickerMode('surah')}
            className={`px-4 min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              pickerMode === 'surah'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Rentang Surat (114 Surat)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSelectJuz30}
            className="px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
          >
            Pilih Juz 30 (Amma)
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--danger)] whitespace-nowrap"
          >
            Reset Pilihan
          </button>
        </div>
      </div>

      {feedback && (
        <p role="status" className="text-xs font-medium text-[var(--accent)]">
          {feedback}
        </p>
      )}

      {pickerMode === 'juz' ? (
        <div
          className={`grid gap-3 ${
            isDesktopShell ? 'grid-cols-3 md:grid-cols-5 lg:grid-cols-6' : 'grid-cols-2'
          }`}
        >
          {JUZ_LIST.map((juz) => {
            const isSelected = memorizedJuzIds.includes(juz.juz);
            const memorizedCount = juz.surahIds.filter((id) => memorizedSet.has(id)).length;
            const isPartial = !isSelected && memorizedCount > 0;

            return (
              <button
                key={juz.juz}
                type="button"
                onClick={() => handleToggleJuz(juz.juz)}
                aria-pressed={isSelected}
                className={`text-left rounded-2xl border p-4 min-h-[96px] flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold font-mono-num text-[var(--text-primary)]">
                    Juz {juz.juz}
                  </span>
                  {isSelected && (
                    <Check className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="mt-2">
                  <p className="text-xs text-[var(--text-secondary)] truncate">{juz.startLabel}</p>
                  <p className="text-[11px] font-mono-num text-[var(--text-secondary)] mt-0.5">
                    {isSelected
                      ? 'Terhafal penuh'
                      : isPartial
                        ? `${memorizedCount}/${juz.surahIds.length} surat`
                        : `${juz.totalPages} hal`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Range selector */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Pilih Rentang Surat Sekaligus
            </h2>
            <div
              className={`grid gap-3 items-end ${
                isDesktopShell ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-1'
              }`}
            >
              <div>
                <label
                  htmlFor="range-from-surah"
                  className="block text-xs text-[var(--text-secondary)] mb-1.5"
                >
                  Dari Surat
                </label>
                <select
                  id="range-from-surah"
                  value={fromSurah}
                  onChange={(e) => setFromSurah(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                >
                  {SURAHS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id}. {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="range-to-surah"
                  className="block text-xs text-[var(--text-secondary)] mb-1.5"
                >
                  Sampai Surat
                </label>
                <select
                  id="range-to-surah"
                  value={toSurah}
                  onChange={(e) => setToSurah(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                >
                  {SURAHS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id}. {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => handleApplyRange('add')}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium hover:opacity-90 whitespace-nowrap"
              >
                Tandai Rentang Terhafal
              </button>

              <button
                type="button"
                onClick={() => handleApplyRange('remove')}
                className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-sm font-medium text-[var(--text-primary)] hover:opacity-85 whitespace-nowrap"
              >
                Hapus Rentang
              </button>
            </div>
          </div>

          {/* Search 114 Surahs */}
          <div className="space-y-4">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Cari dari 114 surat"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau nomor surat (contoh: Al-Mulk, 67, juz 30)..."
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
              />
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y divide-[var(--border-hairline)]">
              {filteredSurahs.map((surah) => {
                const checked = memorizedSet.has(surah.id);
                return (
                  <button
                    key={surah.id}
                    type="button"
                    onClick={() => handleToggleSingleSurah(surah.id)}
                    aria-pressed={checked}
                    className="w-full px-5 py-3.5 min-h-[58px] flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-subtle)]/60 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-mono-num font-medium shrink-0 ${
                          checked
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {checked ? <Check className="w-4 h-4" aria-hidden="true" /> : surah.id}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {surah.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          <span>Juz {surah.juzStart}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-num">{surah.ayahs} ayat</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-num">{surah.pages} hal</span>
                          <span aria-hidden="true"> · </span>
                          <span>{surah.revelation}</span>
                        </p>
                      </div>
                    </div>

                    <span className="font-arabic text-xl text-[var(--text-primary)] shrink-0" dir="rtl">
                      {surah.arabic}
                    </span>
                  </button>
                );
              })}
              {filteredSurahs.length === 0 && (
                <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
                  Tidak ada surat yang sesuai dengan pencarian "{searchQuery}".
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
