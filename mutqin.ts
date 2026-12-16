export type ThemeMode = 'light' | 'mushaf' | 'dark' | 'emerald';

export type WeeklyTargetMode = 'one_surah' | 'two_pages';

export type SessionType = 'murojaah' | 'hafalan_baru';

export type SessionQuality = 'mutqin' | 'lancar' | 'perlu_ulang';

export interface SurahInfo {
  id: number;
  name: string;
  arabic: string;
  ayahs: number;
  pages: number;
  startPage: number;
  juzStart: number;
  juzEnd: number;
  revelation: 'Makkiyah' | 'Madaniyah';
}

export interface JuzInfo {
  juz: number;
  label: string;
  surahIds: number[];
  totalPages: number;
  startLabel: string;
}

export interface SessionLog {
  id: string;
  uid?: string;
  type: SessionType;
  surahId: number;
  surahName: string;
  juzNumber: number;
  ayahFrom: number;
  ayahTo: number;
  pagesCount: number;
  quality: SessionQuality;
  dateKey: string; // YYYY-MM-DD
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MutqinSettings {
  theme: ThemeMode;
  weeklyTargetMode: WeeklyTargetMode;
  murojaahReminderEnabled: boolean;
  murojaahReminderTime: string; // HH:MM
  hafalanReminderEnabled: boolean;
  hafalanReminderTime: string; // HH:MM
}

export interface MutqinState {
  settings: MutqinSettings;
  memorizedSurahIds: number[];
  memorizedJuzIds: number[];
  logs: SessionLog[];
}
