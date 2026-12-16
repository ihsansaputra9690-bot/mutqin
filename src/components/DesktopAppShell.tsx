import React from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Cloud,
  GitCompare,
  Home,
  LogIn,
  LogOut,
  Mic,
  Monitor,
  Plus,
  Smartphone,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { MutqinSettings, ThemeMode } from '../types/mutqin';
import { calculateMemorizationSummary } from '../utils/mutqinLogic';
import { THEME_OPTIONS } from './ThemeStrip';
import type { AppTab } from './TopBar';

export type ViewLayoutPreference = 'auto' | 'desktop' | 'mobile';

interface DesktopAppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenLogModal: () => void;
  settings: MutqinSettings;
  memorizedSurahIds: number[];
  user: User | null;
  authLoading: boolean;
  syncing: boolean;
  onChangeTheme: (theme: ThemeMode) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  viewLayout: ViewLayoutPreference;
  onChangeViewLayout: (layout: ViewLayoutPreference) => void;
  unresolvedMistakesCount?: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  { id: 'beranda', label: 'Beranda', icon: <Home className="w-4 h-4" aria-hidden="true" /> },
  { id: 'hafalan', label: 'Hafalan', icon: <BookOpen className="w-4 h-4" aria-hidden="true" /> },
  { id: 'koreksi', label: 'Koreksi Bacaan', icon: <Mic className="w-4 h-4" aria-hidden="true" /> },
  {
    id: 'mutasyabihat',
    label: 'Mutasyabihat',
    icon: <GitCompare className="w-4 h-4" aria-hidden="true" />,
  },
  { id: 'statistik', label: 'Statistik', icon: <BarChart3 className="w-4 h-4" aria-hidden="true" /> },
  { id: 'pengingat', label: 'Pengingat', icon: <Bell className="w-4 h-4" aria-hidden="true" /> },
];

const TAB_TITLES: Record<AppTab, string> = {
  beranda: 'Ringkasan Hafalan',
  hafalan: 'Pemilihan Cepat Hafalan',
  koreksi: 'Koreksi Bacaan & Peringatan Kesalahan',
  mutasyabihat: 'Peta Ayat Mutasyabihat',
  statistik: 'Statistik & Riwayat',
  pengingat: 'Pengingat & Pengaturan',
};

export const DesktopAppShell: React.FC<DesktopAppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenLogModal,
  settings,
  memorizedSurahIds,
  user,
  authLoading,
  syncing,
  onChangeTheme,
  onSignInGoogle,
  onSignOut,
  viewLayout,
  onChangeViewLayout,
  unresolvedMistakesCount = 0,
  children,
}) => {
  const summary = calculateMemorizationSummary(memorizedSurahIds);

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Left Desktop App Sidebar */}
      <aside
        aria-label="Navigasi aplikasi desktop"
        className="w-72 shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col justify-between sticky top-0 h-screen overflow-y-auto"
      >
        <div className="p-5 space-y-6">
          {/* App Brand */}
          <div className="flex items-center justify-between px-2">
            <button
              type="button"
              onClick={() => onSelectTab('beranda')}
              className="text-left focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <span className="block text-xl font-bold tracking-tight text-[var(--text-primary)]">
                Mutqin
              </span>
              <span className="block text-[11px] text-[var(--text-secondary)]">
                Pencatat Murojaah & Hafalan
              </span>
            </button>
            <span className="font-arabic text-lg text-[var(--accent)]" dir="rtl" aria-hidden="true">
              مُتْقِن
            </span>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Navigasi utama" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'koreksi' && unresolvedMistakesCount > 0 && (
                    <span className="text-xs font-mono-num font-semibold text-[var(--danger)]">
                      {unresolvedMistakesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Progress Summary in Sidebar */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Progres Khatam</span>
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                {summary.completionPercent}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${summary.completionPercent}%` }}
              />
            </div>
            <p className="text-[11px] font-mono-num text-[var(--text-secondary)]">
              {summary.totalJuz} Juz · {summary.totalSurahs}/114 Surat
            </p>
          </div>
        </div>

        {/* Bottom Sidebar: Theme Switcher & Google Cloud Account */}
        <div className="p-5 border-t border-[var(--border-hairline)] space-y-4">
          <div className="space-y-2">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
              Mode Tampilan
            </span>
            <div
              role="group"
              aria-label="Pilih tema tampilan"
              className="grid grid-cols-2 gap-1.5"
            >
              {THEME_OPTIONS.map((opt) => {
                const active = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    aria-pressed={active}
                    className={`flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full border shrink-0"
                      style={{
                        backgroundColor: opt.swatchBg,
                        borderColor: active ? opt.swatchAccent : opt.swatchBorder,
                      }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-hairline)]">
            {authLoading ? (
              <p className="text-xs text-[var(--text-secondary)]">Memeriksa akun...</p>
            ) : user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <Cloud className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {user.displayName || user.email}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {syncing ? 'Menyinkronkan...' : 'Tersinkron Cloud'}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--danger)]"
                  >
                    <LogOut className="w-3 h-3" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="w-full inline-flex items-center justify-center gap-2 px-3 min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                <span>Masuk Google</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Desktop App Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md px-6 lg:px-8 flex items-center justify-between gap-6">
          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {TAB_TITLES[activeTab]}
          </p>

          <div className="flex items-center gap-3 shrink-0">
            <div
              role="group"
              aria-label="Pilih mode tata letak aplikasi"
              className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-subtle)]"
            >
              <button
                type="button"
                onClick={() => onChangeViewLayout('auto')}
                aria-pressed={viewLayout !== 'mobile'}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  viewLayout !== 'mobile'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Desktop App</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeViewLayout('mobile')}
                aria-pressed={viewLayout === 'mobile'}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  viewLayout === 'mobile'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mobile App</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenLogModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 min-h-[40px] text-sm font-medium text-[var(--accent-ink)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Catat Aktivitas</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-6 lg:px-8 py-7">
          {children}
        </main>
      </div>
    </div>
  );
};
