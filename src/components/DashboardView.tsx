import React from 'react';
import {
  AlertTriangle,
  Bell,
  BookMarked,
  Check,
  Cloud,
  GitCompare,
  LogIn,
  LogOut,
  Mic,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  MutqinSettings,
  RecitationCheckResult,
  SessionLog,
  SessionType,
  ThemeMode,
  WeeklyTargetMode,
} from '../types/mutqin';
import {
  buildDailyChartSeries,
  calculateMemorizationSummary,
  calculateStreakDays,
  calculateWeeklyTargetProgress,
  formatLocalDateKey,
  isTimeDueNow,
} from '../utils/mutqinLogic';
import { ThemeQuickSwitcher } from './ThemeStrip';
import type { AppTab } from './TopBar';

interface DashboardViewProps {
  user: User | null;
  authLoading: boolean;
  syncing: boolean;
  settings: MutqinSettings;
  memorizedSurahIds: number[];
  logs: SessionLog[];
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeWeeklyTarget: (mode: WeeklyTargetMode) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onOpenLogModal: (type: SessionType) => void;
  onNavigate: (tab: AppTab) => void;
  isDesktopShell?: boolean;
  unresolvedRecitationChecks?: RecitationCheckResult[];
}

const QUALITY_LABEL: Record<SessionLog['quality'], string> = {
  mutqin: 'Mutqin',
  lancar: 'Lancar',
  perlu_ulang: 'Perlu Ulang',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  authLoading,
  syncing,
  settings,
  memorizedSurahIds,
  logs,
  onChangeTheme,
  onChangeWeeklyTarget,
  onSignInGoogle,
  onSignOut,
  onOpenLogModal,
  onNavigate,
  isDesktopShell = false,
  unresolvedRecitationChecks = [],
}) => {
  const summary = calculateMemorizationSummary(memorizedSurahIds);
  const weekly = calculateWeeklyTargetProgress(logs, settings.weeklyTargetMode);
  const streak = calculateStreakDays(logs);
  const weekActivity = buildDailyChartSeries(logs, 7);

  const todayKey = formatLocalDateKey(new Date());
  const todayLogs = logs.filter((l) => l.dateKey === todayKey);
  const todayMurojaahPages = todayLogs
    .filter((l) => l.type === 'murojaah')
    .reduce((sum, l) => sum + l.pagesCount, 0);
  const todayHafalanPages = todayLogs
    .filter((l) => l.type === 'hafalan_baru')
    .reduce((sum, l) => sum + l.pagesCount, 0);

  const murojaahDue =
    settings.murojaahReminderEnabled &&
    todayMurojaahPages === 0 &&
    isTimeDueNow(settings.murojaahReminderTime);
  const hafalanDue =
    settings.hafalanReminderEnabled &&
    todayHafalanPages === 0 &&
    isTimeDueNow(settings.hafalanReminderTime);

  const recentLogs = logs.slice(0, 5);

  return (
    <div className={isDesktopShell ? 'space-y-8' : 'space-y-5'}>
      {/* Mobile App Workspace Bar + 7-Day Touch Strip (Desktop App has sidebar for Theme & Cloud Sync) */}
      {!isDesktopShell && (
        <>
          <div className="flex flex-col gap-3 pb-5 border-b border-[var(--border-hairline)]">
            <ThemeQuickSwitcher theme={settings.theme} onChangeTheme={onChangeTheme} />

            <div className="flex items-center justify-between gap-3">
              {authLoading ? (
                <span className="text-xs text-[var(--text-secondary)]">Memeriksa sesi akun...</span>
              ) : user ? (
                <div className="flex items-center justify-between w-full gap-3">
                  <p className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 truncate">
                    <Cloud className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.displayName || user.email}</span>
                    <span className="text-[var(--text-secondary)] font-normal">
                      · {syncing ? 'Menyinkronkan' : 'Cloud'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>Masuk Google (Sinkron Cloud)</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile 7-Day Activity Strip */}
          <section
            aria-label="Aktivitas 7 hari terakhir"
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Pekan Ini
              </span>
              <span className="text-[11px] font-mono-num text-[var(--text-secondary)]">
                Streak {streak} hari
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {weekActivity.map((day) => {
                const isToday = day.dateKey === todayKey;
                const hasActivity = day.totalSessions > 0;
                const dayNum = day.dateKey.slice(8, 10);
                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => onNavigate('statistik')}
                    className={`flex flex-col items-center justify-center py-2 min-h-[54px] rounded-xl border transition-colors ${
                      isToday
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : hasActivity
                          ? 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]'
                          : 'border-transparent bg-transparent'
                    }`}
                  >
                    <span className="text-[10px] text-[var(--text-secondary)]">{day.label}</span>
                    <span className="text-xs font-mono-num font-semibold text-[var(--text-primary)] mt-0.5">
                      {dayNum}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mt-1 w-1.5 h-1.5 rounded-full ${
                        hasActivity ? 'bg-[var(--accent)]' : 'bg-[var(--border-hairline)]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Due Daily Reminders Callout (only if due and not yet logged today) */}
      {(murojaahDue || hafalanDue) && (
        <section
          aria-label="Pengingat jadwal hari ini"
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex gap-4 ${
            isDesktopShell
              ? 'px-5 py-4 flex-row items-center justify-between'
              : 'px-4 py-4 flex-col'
          }`}
        >
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[var(--accent-warm)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Waktunya menjaga hafalan hari ini
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {murojaahDue && `Pengingat Murojaah (${settings.murojaahReminderTime})`}
                {murojaahDue && hafalanDue && ' · '}
                {hafalanDue && `Pengingat Hafalan Baru (${settings.hafalanReminderTime})`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {murojaahDue && (
              <button
                type="button"
                onClick={() => onOpenLogModal('murojaah')}
                className="px-3.5 min-h-[40px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-medium whitespace-nowrap"
              >
                Mulai Murojaah
              </button>
            )}
            {hafalanDue && (
              <button
                type="button"
                onClick={() => onOpenLogModal('hafalan_baru')}
                className="px-3.5 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
              >
                Catat Hafalan Baru
              </button>
            )}
          </div>
        </section>
      )}

      {/* Pemberitahuan Kesalahan Bacaan yang Perlu Diperbaiki */}
      {unresolvedRecitationChecks.length > 0 && (
        <section
          aria-label="Pemberitahuan kesalahan bacaan"
          className={`rounded-2xl border border-[var(--danger)]/40 bg-[var(--bg-surface)] flex gap-4 ${
            isDesktopShell
              ? 'px-5 py-4 flex-row items-center justify-between'
              : 'px-4 py-4 flex-col'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 text-[var(--danger)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Pemberitahuan Kesalahan Bacaan ({unresolvedRecitationChecks.length} sesi perlu ulang)
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Terakhir: QS. {unresolvedRecitationChecks[0].surahName} Ayat{' '}
                {unresolvedRecitationChecks[0].ayahFrom}–{unresolvedRecitationChecks[0].ayahTo} (
                {unresolvedRecitationChecks[0].daftarKesalahan.length} catatan perbaikan)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('koreksi')}
            className="px-3.5 min-h-[40px] rounded-xl bg-[var(--danger)] text-white text-xs font-medium whitespace-nowrap self-start"
          >
            Periksa & Perbaiki
          </button>
        </section>
      )}

      {/* Hero Focal Anchor: Calm Wahy-inspired Memorization Overview */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
          isDesktopShell ? 'p-8' : 'p-5'
        }`}
      >
        <div
          className={`flex gap-5 ${
            isDesktopShell ? 'flex-row items-end justify-between gap-6' : 'flex-col'
          }`}
        >
          <div className="space-y-3 max-w-2xl">
            <p className="text-left">
              <span
                dir="rtl"
                className={`inline-block font-arabic text-[var(--accent)] leading-relaxed ${
                  isDesktopShell ? 'text-3xl' : 'text-2xl'
                }`}
              >
                وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا
              </span>
            </p>
            <h1
              className={`font-semibold tracking-tight text-[var(--text-primary)] text-balance ${
                isDesktopShell ? 'text-4xl' : 'text-2xl'
              }`}
            >
              Jaga hafalan Anda tetap mutqin setiap hari
            </h1>
            <p
              className={`text-[var(--text-secondary)] leading-relaxed ${
                isDesktopShell ? 'text-base' : 'text-sm'
              }`}
            >
              Pantau setoran murojaah harian, pilih hafalan awal per juz atau rentang 114 surat, dan capai target pekanan dengan tenang.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLogModal('murojaah')}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Catat Murojaah</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLogModal('hafalan_baru')}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-sm font-medium text-[var(--text-primary)] hover:opacity-85 transition-opacity whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Hafalan Baru</span>
            </button>
          </div>
        </div>

        {/* Clean summary strip separated by hairline divider */}
        <div
          className={`border-t border-[var(--border-hairline)] grid ${
            isDesktopShell
              ? 'mt-8 pt-6 grid-cols-4 gap-6'
              : 'mt-6 pt-5 grid-cols-2 gap-4'
          }`}
        >
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Total Juz Selesai</p>
            <p className="mt-1 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
              {summary.totalJuz} <span className="text-sm font-normal text-[var(--text-secondary)]">/ 30</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Surat Terhafal</p>
            <p className="mt-1 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
              {summary.totalSurahs}{' '}
              <span className="text-sm font-normal text-[var(--text-secondary)]">/ 114</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Estimasi Halaman</p>
            <p className="mt-1 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
              {summary.estimatedPages}{' '}
              <span className="text-sm font-normal text-[var(--text-secondary)]">/ 604</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Konsistensi Beruntun</p>
            <p className="mt-1 text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
              {streak}{' '}
              <span className="text-sm font-normal text-[var(--text-secondary)]">hari</span>
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-2">
            <span>Progres Khatam Hafalan</span>
            <span className="font-mono-num font-medium text-[var(--text-primary)]">
              {summary.completionPercent}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${summary.completionPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Two-Column Middle Row on Desktop / Single-Column Stack on Mobile */}
      <div
        className={`grid gap-6 items-stretch ${
          isDesktopShell ? 'grid-cols-2' : 'grid-cols-1 gap-5'
        }`}
      >
        {/* Target Tambahan Mingguan */}
        <section
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col justify-between space-y-5 ${
            isDesktopShell ? 'p-6' : 'p-5'
          }`}
        >
          <div className="space-y-4">
            <div
              className={`flex gap-3 ${
                isDesktopShell ? 'flex-wrap items-center justify-between' : 'flex-col'
              }`}
            >
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Target Tambahan Mingguan
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Pilih target tambahan hafalan baru setiap pekan
                </p>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)]">
                <button
                  type="button"
                  onClick={() => onChangeWeeklyTarget('one_surah')}
                  className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.weeklyTargetMode === 'one_surah'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  1 Pekan 1 Surat
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWeeklyTarget('two_pages')}
                  className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.weeklyTargetMode === 'two_pages'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  1 Pekan 2 Halaman
                </button>
              </div>
            </div>

            <div className="pt-2">
              <div className="flex items-baseline justify-between mb-2">
                <p className="text-2xl font-semibold font-mono-num text-[var(--text-primary)]">
                  {weekly.currentValue}{' '}
                  <span className="text-sm font-normal text-[var(--text-secondary)]">
                    / {weekly.targetValue} {weekly.unitLabel}
                  </span>
                </p>
                <span className="text-xs font-medium text-[var(--accent)] inline-flex items-center gap-1">
                  {weekly.achieved && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  {weekly.achieved ? 'Target Tercapai' : `${weekly.percent}%`}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-warm)] transition-all duration-300"
                  style={{ width: `${weekly.percent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>
              Total pekan ini: <strong className="font-mono-num text-[var(--text-primary)]">{weekly.pagesCount} hal</strong> ·{' '}
              <strong className="font-mono-num text-[var(--text-primary)]">{weekly.distinctSurahsCount} surat</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('hafalan')}
              className="font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              Atur Hafalan Awal
            </button>
          </div>
        </section>

        {/* Aktivitas & Pengingat Harian Terpisah */}
        <section
          className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col justify-between space-y-5 ${
            isDesktopShell ? 'p-6' : 'p-5'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Ritme Harian & Pengingat
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Jadwal terpisah untuk menjaga dan menambah hafalan
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pengingat')}
                className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap min-h-[36px]"
              >
                Ubah Jadwal
              </button>
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Murojaah Harian</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {settings.murojaahReminderEnabled
                      ? `Pengingat pukul ${settings.murojaahReminderTime}`
                      : 'Pengingat nonaktif'}
                    {' · '}
                    <span className="font-mono-num text-[var(--text-primary)]">
                      Hari ini: {todayMurojaahPages} hal
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLogModal('murojaah')}
                  className="px-3 min-h-[38px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
                >
                  Catat
                </button>
              </div>

              <div className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Hafalan Baru Harian</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {settings.hafalanReminderEnabled
                      ? `Pengingat pukul ${settings.hafalanReminderTime}`
                      : 'Pengingat nonaktif'}
                    {' · '}
                    <span className="font-mono-num text-[var(--text-primary)]">
                      Hari ini: {todayHafalanPages} hal
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLogModal('hafalan_baru')}
                  className="px-3 min-h-[38px] rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
                >
                  Catat
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <BookMarked className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>Total {logs.length} sesi tercatat</span>
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('koreksi')}
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Koreksi Bacaan</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mutasyabihat')}
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cek Mutasyabihat</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Recent Activity List */}
      <section
        className={`rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
          isDesktopShell ? 'p-6' : 'p-5'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Riwayat Aktivitas Terbaru
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('statistik')}
            className="text-xs font-medium text-[var(--accent)] hover:underline min-h-[36px]"
          >
            Semua Riwayat
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              Belum ada catatan murojaah atau hafalan baru.
            </p>
            <button
              type="button"
              onClick={() => onOpenLogModal('murojaah')}
              className="px-4 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-sm font-medium"
            >
              Catat Sesi Pertama
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {recentLogs.map((log) => (
              <li
                key={log.id}
                className={`py-3.5 flex gap-2 ${
                  isDesktopShell ? 'flex-row items-center justify-between' : 'flex-col'
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {log.surahName} · Ayat {log.ayahFrom}–{log.ayahTo}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    <span>{log.type === 'murojaah' ? 'Murojaah' : 'Hafalan Baru'}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num">Juz {log.juzNumber}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num">{log.pagesCount} hal</span>
                    <span aria-hidden="true"> · </span>
                    <span>{QUALITY_LABEL[log.quality]}</span>
                    {log.notes ? ` · ${log.notes}` : ''}
                  </p>
                </div>
                <span className="text-xs font-mono-num text-[var(--text-secondary)] shrink-0">
                  {log.dateKey}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
