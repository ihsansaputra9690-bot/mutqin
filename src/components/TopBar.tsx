import React from 'react';
import { BarChart3, Bell, BookOpen, GitCompareArrows, Home, Mic, Plus } from 'lucide-react';

export type AppTab =
  | 'beranda'
  | 'hafalan'
  | 'koreksi'
  | 'mutasyabihat'
  | 'statistik'
  | 'pengingat';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenLogModal: () => void;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'hafalan', label: 'Hafalan' },
  { id: 'koreksi', label: 'Koreksi' },
  { id: 'mutasyabihat', label: 'Mutasyabihat' },
  { id: 'statistik', label: 'Statistik' },
  { id: 'pengingat', label: 'Pengingat' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenLogModal,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-12 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('beranda')}
          className="text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Mutqin
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[var(--accent)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenLogModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--accent-ink)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Catat Aktivitas</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export const MobileBottomNav: React.FC<{
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}> = ({ activeTab, onSelectTab }) => {
  const icons: Record<AppTab, React.ReactNode> = {
    beranda: <Home className="w-5 h-5" aria-hidden="true" />,
    hafalan: <BookOpen className="w-5 h-5" aria-hidden="true" />,
    koreksi: <Mic className="w-5 h-5" aria-hidden="true" />,
    mutasyabihat: <GitCompareArrows className="w-5 h-5" aria-hidden="true" />,
    statistik: <BarChart3 className="w-5 h-5" aria-hidden="true" />,
    pengingat: <Bell className="w-5 h-5" aria-hidden="true" />,
  };

  return (
    <nav
      aria-label="Navigasi seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
    >
      <div className="grid grid-cols-6 h-14">
        {NAV_ITEMS.map((item) => {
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
              {icons[item.id]}
              <span className="text-[11px] leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
