import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import type { SessionLog, SessionType } from '../types/mutqin';
import {
  buildDailyChartSeries,
  calculateQualityBreakdown,
  calculateStreakDays,
} from '../utils/mutqinLogic';
import { JUZ_LIST } from '../utils/quranData';

interface StatsAndHistoryViewProps {
  logs: SessionLog[];
  memorizedSurahIds: number[];
  onEditLog: (log: SessionLog) => void;
  onDeleteLog: (logId: string) => void;
  onOpenLogModal: (type: SessionType) => void;
  isDesktopShell?: boolean;
}

const QUALITY_LABEL: Record<SessionLog['quality'], string> = {
  mutqin: 'Mutqin',
  lancar: 'Lancar',
  perlu_ulang: 'Perlu Ulang',
};

export const StatsAndHistoryView: React.FC<StatsAndHistoryViewProps> = ({
  logs,
  memorizedSurahIds,
  onEditLog,
  onDeleteLog,
  onOpenLogModal,
  isDesktopShell = false,
}) => {
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | SessionType>('all');
  const [searchText, setSearchText] = useState<string>('');

  const series = useMemo(() => buildDailyChartSeries(logs, chartDays), [logs, chartDays]);
  const breakdown = useMemo(() => calculateQualityBreakdown(logs), [logs]);
  const streak = useMemo(() => calculateStreakDays(logs), [logs]);
  const memorizedSet = useMemo(() => new Set(memorizedSurahIds), [memorizedSurahIds]);

  const totalMurojaahPages = useMemo(
    () =>
      Math.round(
        logs.filter((l) => l.type === 'murojaah').reduce((sum, l) => sum + l.pagesCount, 0) * 10
      ) / 10,
    [logs]
  );

  const totalHafalanPages = useMemo(
    () =>
      Math.round(
        logs.filter((l) => l.type === 'hafalan_baru').reduce((sum, l) => sum + l.pagesCount, 0) *
          10
      ) / 10,
    [logs]
  );

  const maxDayTotal = useMemo(() => {
    const peak = Math.max(
      2,
      ...series.map((p) => p.murojaahPages + p.hafalanPages)
    );
    return Math.ceil(peak);
  }, [series]);

  const activePoint =
    series.find((p) => p.dateKey === hoveredDay) ?? series[series.length - 1];

  const filteredLogs = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return logs.filter((log) => {
      if (filterType !== 'all' && log.type !== filterType) return false;
      if (!q) return true;
      return (
        log.surahName.toLowerCase().includes(q) ||
        log.notes.toLowerCase().includes(q) ||
        log.dateKey.includes(q) ||
        `juz ${log.juzNumber}` === q
      );
    });
  }, [logs, filterType, searchText]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Statistik & Riwayat Hafalan
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Visualisasi konsistensi murojaah, penambahan hafalan baru, dan kualitas bacaan Anda.
        </p>
      </div>

      {/* Top KPI Row */}
      <div className={`grid gap-4 ${isDesktopShell ? 'grid-cols-4' : 'grid-cols-2 gap-3'}`}>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Total Murojaah</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
            {totalMurojaahPages} <span className="text-xs font-normal text-[var(--text-secondary)]">hal</span>
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Total Hafalan Baru</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
            {totalHafalanPages} <span className="text-xs font-normal text-[var(--text-secondary)]">hal</span>
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Rasio Mutqin</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
            {breakdown.total > 0 ? Math.round((breakdown.mutqin / breakdown.total) * 100) : 0}%
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Streak Aktif</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
            {streak} <span className="text-xs font-normal text-[var(--text-secondary)]">hari</span>
          </p>
        </div>
      </div>

      {/* Main Chart: Daily Murojaah vs Hafalan Baru */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-5 ${
          isDesktopShell ? 'p-6' : 'p-4'
        }`}
      >
        <div
          className={`flex gap-3 ${
            isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
          }`}
        >
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Grafik Halaman Harian
            </h2>
            {activePoint && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono-num">
                {activePoint.dateKey}: {activePoint.murojaahPages} hal Murojaah ·{' '}
                {activePoint.hafalanPages} hal Hafalan Baru
              </p>
            )}
          </div>

          <div
            className={`flex items-center gap-3 ${
              isDesktopShell ? 'justify-end' : 'justify-between flex-wrap'
            }`}
          >
            <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent)]" aria-hidden="true" />
                Murojaah
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent-warm)]" aria-hidden="true" />
                Hafalan Baru
              </span>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => setChartDays(7)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  chartDays === 7
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => setChartDays(14)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  chartDays === 14
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                14 Hari
              </button>
            </div>
          </div>
        </div>

        {/* Clean SVG Bar Chart */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 680 220"
            role="img"
            aria-label={`Grafik batang halaman murojaah dan hafalan baru ${chartDays} hari terakhir`}
            className="w-full min-w-[460px] h-56"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 180 - ratio * 150;
              const tickValue = Math.round(ratio * maxDayTotal * 10) / 10;
              return (
                <g key={ratio}>
                  <line
                    x1="36"
                    y1={y}
                    x2="664"
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.09"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x="28"
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-secondary)"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {tickValue}
                  </text>
                </g>
              );
            })}

            {series.map((point, index) => {
              const plotWidth = 620;
              const slotWidth = plotWidth / series.length;
              const barWidth = Math.min(30, slotWidth * 0.55);
              const x = 40 + index * slotWidth + (slotWidth - barWidth) / 2;

              const murojaahHeight = (point.murojaahPages / maxDayTotal) * 150;
              const hafalanHeight = (point.hafalanPages / maxDayTotal) * 150;
              const murojaahY = 180 - murojaahHeight;
              const hafalanY = murojaahY - hafalanHeight;
              const isActive = hoveredDay === point.dateKey;

              return (
                <g
                  key={point.dateKey}
                  onMouseEnter={() => setHoveredDay(point.dateKey)}
                  onFocus={() => setHoveredDay(point.dateKey)}
                  tabIndex={0}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x={x - 4}
                    y={24}
                    width={barWidth + 8}
                    height={160}
                    rx={6}
                    fill="var(--text-primary)"
                    fillOpacity={isActive ? 0.05 : 0}
                  />
                  {point.murojaahPages > 0 && (
                    <rect
                      x={x}
                      y={murojaahY}
                      width={barWidth}
                      height={Math.max(3, murojaahHeight)}
                      rx={point.hafalanPages > 0 ? 0 : 4}
                      fill="var(--accent)"
                    />
                  )}
                  {point.hafalanPages > 0 && (
                    <rect
                      x={x}
                      y={hafalanY}
                      width={barWidth}
                      height={Math.max(3, hafalanHeight)}
                      rx={4}
                      fill="var(--accent-warm)"
                    />
                  )}
                  <text
                    x={x + barWidth / 2}
                    y={202}
                    textAnchor="middle"
                    fontSize="10"
                    fill={isActive ? 'var(--text-primary)' : 'var(--text-secondary)'}
                    fontWeight={isActive ? '600' : '400'}
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {point.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Two-Column Secondary Stats: Juz Mastery Heatmap + Quality Breakdown */}
      <div className={`grid gap-6 ${isDesktopShell ? 'grid-cols-2' : 'grid-cols-1 gap-5'}`}>
        {/* 30 Juz Mastery Grid */}
        <section
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4 ${
            isDesktopShell ? 'p-6' : 'p-5'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Peta Penguasaan 30 Juz
            </h2>
            <span className="text-xs font-mono-num text-[var(--text-secondary)]">
              {memorizedSurahIds.length}/114 surat
            </span>
          </div>

          <ul className={`grid gap-2 ${isDesktopShell ? 'grid-cols-10' : 'grid-cols-5'}`}>
            {JUZ_LIST.map((juz) => {
              const count = juz.surahIds.filter((id) => memorizedSet.has(id)).length;
              const ratio = juz.surahIds.length > 0 ? count / juz.surahIds.length : 0;
              const pct = Math.round(ratio * 100);
              return (
                <li
                  key={juz.juz}
                  title={`Juz ${juz.juz}: ${pct}% (${count}/${juz.surahIds.length} surat)`}
                  className="rounded-lg border border-[var(--border-hairline)] p-2 text-center"
                  style={{
                    backgroundColor:
                      pct === 100
                        ? 'var(--accent)'
                        : pct > 0
                          ? 'var(--accent-soft)'
                          : 'var(--bg-subtle)',
                    color: pct === 100 ? 'var(--accent-ink)' : 'var(--text-primary)',
                  }}
                >
                  <span className="block text-xs font-mono-num font-semibold">{juz.juz}</span>
                  <span className="block text-[10px] font-mono-num opacity-80">{pct}%</span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Quality Distribution */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Distribusi Kualitas Hafalan
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Berdasarkan {breakdown.total} sesi tercatat
            </p>
          </div>

          {breakdown.total === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-4">
              Belum ada data kualitas bacaan. Catat sesi murojaah pertama Anda.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="h-3 rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
                <div
                  style={{ width: `${(breakdown.mutqin / breakdown.total) * 100}%` }}
                  className="bg-[var(--accent)]"
                  title={`Mutqin: ${breakdown.mutqin}`}
                />
                <div
                  style={{ width: `${(breakdown.lancar / breakdown.total) * 100}%` }}
                  className="bg-[var(--accent-warm)]"
                  title={`Lancar: ${breakdown.lancar}`}
                />
                <div
                  style={{ width: `${(breakdown.perluUlang / breakdown.total) * 100}%` }}
                  className="bg-[var(--text-secondary)]/45"
                  title={`Perlu Ulang: ${breakdown.perluUlang}`}
                />
              </div>

              <div className="divide-y divide-[var(--border-hairline)] text-sm">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent)]" aria-hidden="true" />
                    <span>Mutqin (Sangat Kuat)</span>
                  </span>
                  <span className="font-mono-num font-medium">
                    {breakdown.mutqin} sesi ({Math.round((breakdown.mutqin / breakdown.total) * 100)}%)
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent-warm)]" aria-hidden="true" />
                    <span>Lancar</span>
                  </span>
                  <span className="font-mono-num font-medium">
                    {breakdown.lancar} sesi ({Math.round((breakdown.lancar / breakdown.total) * 100)}%)
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-xs bg-[var(--text-secondary)]/45"
                      aria-hidden="true"
                    />
                    <span>Perlu Ulang</span>
                  </span>
                  <span className="font-mono-num font-medium">
                    {breakdown.perluUlang} sesi (
                    {Math.round((breakdown.perluUlang / breakdown.total) * 100)}%)
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Full Filterable History */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-5 ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div
          className={`flex gap-4 ${
            isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
          }`}
        >
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Riwayat Lengkap ({filteredLogs.length})
          </h2>

          <div className={`flex gap-3 ${isDesktopShell ? 'flex-row' : 'flex-col'}`}>
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] self-start">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'murojaah', label: 'Murojaah' },
                  { id: 'hafalan_baru', label: 'Hafalan Baru' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    filterType === tab.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {tab.label}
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
                aria-label="Cari riwayat"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari surat atau catatan..."
                className={`min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pl-9 pr-3 text-xs text-[var(--text-primary)] ${
                  isDesktopShell ? 'w-56' : 'w-full'
                }`}
              />
            </div>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              Belum ada riwayat yang cocok dengan filter ini.
            </p>
            <button
              type="button"
              onClick={() => onOpenLogModal('murojaah')}
              className="px-4 min-h-[42px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium"
            >
              Catat Aktivitas
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {filteredLogs.map((log) => (
              <li
                key={log.id}
                className={`py-4 flex gap-3 ${
                  isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {log.surahName} · Ayat {log.ayahFrom}–{log.ayahTo}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    <span>{log.type === 'murojaah' ? 'Murojaah' : 'Hafalan Baru'}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num">Juz {log.juzNumber}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num">{log.pagesCount} halaman</span>
                    <span aria-hidden="true"> · </span>
                    <span>{QUALITY_LABEL[log.quality]}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num">{log.dateKey}</span>
                  </p>
                  {log.notes && (
                    <p className="text-xs text-[var(--text-secondary)]">{log.notes}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditLog(log)}
                    aria-label={`Ubah catatan ${log.surahName} ${log.dateKey}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    aria-label={`Hapus catatan ${log.surahName} ${log.dateKey}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
