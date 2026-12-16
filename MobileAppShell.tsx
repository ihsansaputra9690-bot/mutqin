import React from 'react';
import { BarChart3, Bell, BookOpen, Home, Monitor, Plus } from 'lucide-react';
import type { AppTab } from './TopBar';
import type { ViewLayoutPreference } from './DesktopAppShell';

interface MobileAppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenLogModal: () => void;
  isPreviewOnDesktop: boolean;
  onSwitchLayout: (layout: ViewLayoutPreference) => void;
  children: React.ReactNode;
}

const MOBILE_NAV_ITEMS: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  { id: 'beranda', label: 'Beranda', icon: <Home className="w-5 h-5" aria-hidden="true" /> },
  { id: 'hafalan', label: 'Hafalan', icon: <BookOpen className="w-5 h-5" aria-hidden="true" /> },
  { id: 'statistik', label: 'Statistik', icon: <BarChart3 className="w-5 h-5" aria-hidden="true" /> },
  { id: 'pengingat', label: 'Pengingat', icon: <Bell className="w-5 h-5" aria-hidden="true" /> },
];

export const MobileAppShell: React.FC<MobileAppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenLogModal,
  isPreviewOnDesktop,
  onSwitchLayout,
  children,
}) => {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* If user explicitly toggled Mobile App view on a wide desktop screen, offer clean bar to return to Desktop App */}
      {isPreviewOnDesktop && (
        <div className="hidden lg:flex items-center justify-center gap-4 py-2 px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs">
          <span className="text-[var(--text-secondary)]">
            Menampilkan tampilan versi <strong>Mobile App</strong>
          </span>
          <button
            type="button"
            onClick={() => onSwitchLayout('auto')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-medium text-[var(--text-primary)] hover:opacity-85"
          >
            <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kembali ke Desktop App</span>
          </button>
        </div>
      )}

      {/* Mobile App Container: full-width on real mobile, clean 430px app viewport when forced Mobile App mode on desktop */}
      <div
        className={`flex-1 flex flex-col w-full mx-auto ${
          isPreviewOnDesktop
            ? 'lg:max-w-[430px] lg:my-6 lg:rounded-3xl lg:border lg:border-[var(--border-hairline)] lg:overflow-hidden lg:shadow-sm bg-[var(--bg-canvas)]'
            : ''
        }`}
      >
        {/* Mobile App Top Bar (<= 48px) */}
        <header className="sticky top-0 z-30 h-12 px-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('beranda')}
            className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap"
          >
            Mutqin
          </button>

          <button
            type="button"
            onClick={onOpenLogModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 min-h-[36px] text-xs font-medium text-[var(--accent-ink)] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Catat</span>
          </button>
        </header>

        {/* Scrollable Mobile App Content */}
        <main
          className={`flex-1 px-4 py-5 ${
            isPreviewOnDesktop ? 'pb-6' : 'pb-20'
          }`}
        >
          {children}
        </main>

        {/* Mobile App Bottom Tab Navigation */}
        <nav
          aria-label="Navigasi seluler"
          className={`${
            isPreviewOnDesktop ? 'sticky bottom-0' : 'fixed bottom-0 left-0 right-0'
          } z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md`}
        >
          <div className="grid grid-cols-4 h-14">
            {MOBILE_NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors whitespace-nowrap ${
                    active
                      ? 'text-[var(--accent)] font-semibold'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {item.icon}
                  <span className="text-[11px] leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
