import React from 'react';
import type { ThemeMode } from '../types/mutqin';

export const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  swatchBg: string;
  swatchBorder: string;
  swatchAccent: string;
  description: string;
}[] = [
  {
    id: 'light',
    label: 'Terang',
    swatchBg: '#FAF9F6',
    swatchBorder: '#D8D4CB',
    swatchAccent: '#146C43',
    description: 'Putih bersih minimalis ala Wahy',
  },
  {
    id: 'mushaf',
    label: 'Kuning Mushaf',
    swatchBg: '#F5EBD0',
    swatchBorder: '#D4C39A',
    swatchAccent: '#8C5319',
    description: 'Kertas mushaf klasik nyaman di mata',
  },
  {
    id: 'dark',
    label: 'Gelap',
    swatchBg: '#101214',
    swatchBorder: '#2C3238',
    swatchAccent: '#34B379',
    description: 'Latar malam tenang kontras lembut',
  },
  {
    id: 'emerald',
    label: 'Zamrud Malam',
    swatchBg: '#071713',
    swatchBorder: '#1A3E33',
    swatchAccent: '#4CD39D',
    description: 'Nuansa zamrud gelap yang khusyuk',
  },
];

export const ThemeQuickSwitcher: React.FC<{
  theme: ThemeMode;
  onChangeTheme: (next: ThemeMode) => void;
}> = ({ theme, onChangeTheme }) => {
  return (
    <div
      role="group"
      aria-label="Pilih tema tampilan"
      className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] w-full"
    >
      {THEME_OPTIONS.map((opt) => {
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeTheme(opt.id)}
            aria-pressed={active}
            className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span
              aria-hidden="true"
              className="w-3 h-3 rounded-full border shrink-0"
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
  );
};
