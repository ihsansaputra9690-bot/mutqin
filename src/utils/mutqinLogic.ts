import type {
  MutqinSettings,
  MutqinState,
  SessionLog,
  WeeklyTargetMode,
} from '../types/mutqin';
import { JUZ_LIST, SURAHS, getSurahById } from './quranData';

export const DEFAULT_SETTINGS: MutqinSettings = {
  theme: 'light',
  weeklyTargetMode: 'one_surah',
  murojaahReminderEnabled: true,
  murojaahReminderTime: '05:30',
  hafalanReminderEnabled: true,
  hafalanReminderTime: '19:30',
};

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
  return next;
}

/**
 * Returns the Monday-Sunday week window (startDateKey, endDateKey) containing the reference date.
 */
export function getWeekBounds(referenceDate: Date = new Date()): {
  startKey: string;
  endKey: string;
  dates: string[];
} {
  const day = referenceDate.getDay(); // 0=Sun, 1=Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = addDays(referenceDate, diffToMonday);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(formatLocalDateKey(addDays(monday, i)));
  }
  return {
    startKey: dates[0],
    endKey: dates[6],
    dates,
  };
}

/**
 * Computes memorized Surah IDs and Juz IDs when toggling a Juz.
 * Selecting a Juz adds all its primary Surahs; unselecting removes Surahs that are not covered by another selected Juz.
 */
export function toggleJuzSelection(
  currentJuzIds: number[],
  currentSurahIds: number[],
  juzNumber: number
): { memorizedJuzIds: number[]; memorizedSurahIds: number[] } {
  const isSelected = currentJuzIds.includes(juzNumber);
  const juzSet = new Set(currentJuzIds);
  const surahSet = new Set(currentSurahIds);

  if (isSelected) {
    juzSet.delete(juzNumber);
    const targetJuz = JUZ_LIST.find((j) => j.juz === juzNumber);
    if (targetJuz) {
      for (const surahId of targetJuz.surahIds) {
        const stillCoveredByAnotherJuz = Array.from(juzSet).some((otherJuz) => {
          const other = JUZ_LIST.find((j) => j.juz === otherJuz);
          return other?.surahIds.includes(surahId) ?? false;
        });
        if (!stillCoveredByAnotherJuz) {
          surahSet.delete(surahId);
        }
      }
    }
  } else {
    juzSet.add(juzNumber);
    const targetJuz = JUZ_LIST.find((j) => j.juz === juzNumber);
    if (targetJuz) {
      for (const surahId of targetJuz.surahIds) {
        surahSet.add(surahId);
      }
    }
  }

  return {
    memorizedJuzIds: Array.from(juzSet).sort((a, b) => a - b),
    memorizedSurahIds: Array.from(surahSet).sort((a, b) => a - b),
  };
}

/**
 * Applies a Surah range [fromId..toId] (inclusive, order-insensitive) as memorized or unmemorized,
 * and recalculates which Juz are fully memorized.
 */
export function applySurahRange(
  currentSurahIds: number[],
  fromSurahId: number,
  toSurahId: number,
  mode: 'add' | 'remove' | 'replace'
): { memorizedSurahIds: number[]; memorizedJuzIds: number[] } {
  const low = Math.max(1, Math.min(fromSurahId, toSurahId));
  const high = Math.min(114, Math.max(fromSurahId, toSurahId));
  const nextSet = mode === 'replace' ? new Set<number>() : new Set(currentSurahIds);

  for (let id = low; id <= high; id++) {
    if (mode === 'remove') {
      nextSet.delete(id);
    } else {
      nextSet.add(id);
    }
  }

  const memorizedSurahIds = Array.from(nextSet).sort((a, b) => a - b);
  const memorizedJuzIds = deriveCompletedJuz(memorizedSurahIds);
  return { memorizedSurahIds, memorizedJuzIds };
}

export function deriveCompletedJuz(memorizedSurahIds: number[]): number[] {
  const set = new Set(memorizedSurahIds);
  return JUZ_LIST.filter((juz) => juz.surahIds.length > 0 && juz.surahIds.every((id) => set.has(id))).map(
    (j) => j.juz
  );
}

export interface MemorizationSummary {
  totalSurahs: number;
  totalJuz: number;
  estimatedPages: number;
  completionPercent: number;
}

export function calculateMemorizationSummary(memorizedSurahIds: number[]): MemorizationSummary {
  const uniqueIds = Array.from(new Set(memorizedSurahIds)).filter((id) => id >= 1 && id <= 114);
  const pages = uniqueIds.reduce((sum, id) => sum + getSurahById(id).pages, 0);
  const cappedPages = Math.min(604, Math.round(pages * 10) / 10);
  const completedJuz = deriveCompletedJuz(uniqueIds).length;
  return {
    totalSurahs: uniqueIds.length,
    totalJuz: completedJuz,
    estimatedPages: cappedPages,
    completionPercent: Math.min(100, Math.round((cappedPages / 604) * 1000) / 10),
  };
}

export interface WeeklyTargetProgress {
  mode: WeeklyTargetMode;
  targetValue: number;
  currentValue: number;
  unitLabel: string;
  percent: number;
  achieved: boolean;
  distinctSurahsCount: number;
  pagesCount: number;
}

export function calculateWeeklyTargetProgress(
  logs: SessionLog[],
  mode: WeeklyTargetMode,
  referenceDate: Date = new Date()
): WeeklyTargetProgress {
  const { startKey, endKey } = getWeekBounds(referenceDate);
  const weeklyNewLogs = logs.filter(
    (log) => log.type === 'hafalan_baru' && log.dateKey >= startKey && log.dateKey <= endKey
  );

  const distinctSurahs = new Set(weeklyNewLogs.map((l) => l.surahId));
  const pages = Math.round(weeklyNewLogs.reduce((sum, l) => sum + l.pagesCount, 0) * 100) / 100;

  if (mode === 'one_surah') {
    const current = distinctSurahs.size;
    return {
      mode,
      targetValue: 1,
      currentValue: current,
      unitLabel: 'surat pekan ini',
      percent: Math.min(100, Math.round((current / 1) * 100)),
      achieved: current >= 1,
      distinctSurahsCount: current,
      pagesCount: pages,
    };
  }

  return {
    mode,
    targetValue: 2,
    currentValue: pages,
    unitLabel: 'halaman pekan ini',
    percent: Math.min(100, Math.round((pages / 2) * 100)),
    achieved: pages >= 2,
    distinctSurahsCount: distinctSurahs.size,
    pagesCount: pages,
  };
}

export interface DailyChartPoint {
  dateKey: string;
  label: string;
  murojaahPages: number;
  hafalanPages: number;
  totalSessions: number;
}

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function buildDailyChartSeries(
  logs: SessionLog[],
  days: number = 7,
  referenceDate: Date = new Date()
): DailyChartPoint[] {
  const points: DailyChartPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(referenceDate, -i);
    const key = formatLocalDateKey(d);
    const dayLogs = logs.filter((l) => l.dateKey === key);
    const murojaahPages =
      Math.round(
        dayLogs.filter((l) => l.type === 'murojaah').reduce((sum, l) => sum + l.pagesCount, 0) * 10
      ) / 10;
    const hafalanPages =
      Math.round(
        dayLogs.filter((l) => l.type === 'hafalan_baru').reduce((sum, l) => sum + l.pagesCount, 0) * 10
      ) / 10;
    points.push({
      dateKey: key,
      label: days <= 7 ? DAY_SHORT_ID[d.getDay()] : `${d.getDate()}/${d.getMonth() + 1}`,
      murojaahPages,
      hafalanPages,
      totalSessions: dayLogs.length,
    });
  }
  return points;
}

export function calculateStreakDays(logs: SessionLog[], referenceDate: Date = new Date()): number {
  if (logs.length === 0) return 0;
  const activeDates = new Set(logs.map((l) => l.dateKey));
  const todayKey = formatLocalDateKey(referenceDate);
  const yesterdayKey = formatLocalDateKey(addDays(referenceDate, -1));

  let cursor = activeDates.has(todayKey)
    ? referenceDate
    : activeDates.has(yesterdayKey)
      ? addDays(referenceDate, -1)
      : null;

  if (!cursor) return 0;

  let streak = 0;
  while (activeDates.has(formatLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function calculateQualityBreakdown(logs: SessionLog[]): {
  mutqin: number;
  lancar: number;
  perluUlang: number;
  total: number;
} {
  let mutqin = 0;
  let lancar = 0;
  let perluUlang = 0;
  for (const log of logs) {
    if (log.quality === 'mutqin') mutqin += 1;
    else if (log.quality === 'lancar') lancar += 1;
    else perluUlang += 1;
  }
  return { mutqin, lancar, perluUlang, total: logs.length };
}

export function buildSeedMutqinState(referenceDate: Date = new Date()): MutqinState {
  const juz30 = JUZ_LIST.find((j) => j.juz === 30)!;
  const seedSurahs = [...juz30.surahIds, 1, 67];
  const uniqueSurahs = Array.from(new Set(seedSurahs)).sort((a, b) => a - b);

  const d0 = formatLocalDateKey(referenceDate);
  const d1 = formatLocalDateKey(addDays(referenceDate, -1));
  const d2 = formatLocalDateKey(addDays(referenceDate, -2));
  const d3 = formatLocalDateKey(addDays(referenceDate, -3));
  const d5 = formatLocalDateKey(addDays(referenceDate, -5));

  const now = referenceDate.getTime();
  const logs: SessionLog[] = [
    {
      id: 'seed-log-1',
      type: 'murojaah',
      surahId: 78,
      surahName: 'An-Naba\'',
      juzNumber: 30,
      ayahFrom: 1,
      ayahTo: 40,
      pagesCount: 1.5,
      quality: 'mutqin',
      dateKey: d0,
      notes: 'Murajaah ba\'da Subuh tanpa melihat mushaf.',
      createdAtMs: now - 3600_000,
      updatedAtMs: now - 3600_000,
    },
    {
      id: 'seed-log-2',
      type: 'hafalan_baru',
      surahId: 67,
      surahName: 'Al-Mulk',
      juzNumber: 29,
      ayahFrom: 1,
      ayahTo: 12,
      pagesCount: 1,
      quality: 'lancar',
      dateKey: d0,
      notes: 'Setoran 1 halaman pertama Al-Mulk.',
      createdAtMs: now - 7200_000,
      updatedAtMs: now - 7200_000,
    },
    {
      id: 'seed-log-3',
      type: 'murojaah',
      surahId: 87,
      surahName: 'Al-A\'la',
      juzNumber: 30,
      ayahFrom: 1,
      ayahTo: 19,
      pagesCount: 2,
      quality: 'mutqin',
      dateKey: d1,
      notes: 'Mengulang rangkaian surah-surah pendek Juz 30.',
      createdAtMs: now - 86400_000,
      updatedAtMs: now - 86400_000,
    },
    {
      id: 'seed-log-4',
      type: 'murojaah',
      surahId: 79,
      surahName: 'An-Nazi\'at',
      juzNumber: 30,
      ayahFrom: 1,
      ayahTo: 46,
      pagesCount: 1.5,
      quality: 'lancar',
      dateKey: d2,
      notes: 'Perlu memperhatikan ayat 27-33.',
      createdAtMs: now - 2 * 86400_000,
      updatedAtMs: now - 2 * 86400_000,
    },
    {
      id: 'seed-log-5',
      type: 'hafalan_baru',
      surahId: 80,
      surahName: '\'Abasa',
      juzNumber: 30,
      ayahFrom: 1,
      ayahTo: 42,
      pagesCount: 1,
      quality: 'mutqin',
      dateKey: d3,
      notes: 'Menuntaskan Surah \'Abasa.',
      createdAtMs: now - 3 * 86400_000,
      updatedAtMs: now - 3 * 86400_000,
    },
    {
      id: 'seed-log-6',
      type: 'murojaah',
      surahId: 1,
      surahName: 'Al-Fatihah',
      juzNumber: 1,
      ayahFrom: 1,
      ayahTo: 7,
      pagesCount: 1,
      quality: 'mutqin',
      dateKey: d5,
      notes: 'Tahsin makhraj dan sifat huruf.',
      createdAtMs: now - 5 * 86400_000,
      updatedAtMs: now - 5 * 86400_000,
    },
  ];

  return {
    settings: { ...DEFAULT_SETTINGS },
    memorizedSurahIds: uniqueSurahs,
    memorizedJuzIds: deriveCompletedJuz(uniqueSurahs),
    logs,
  };
}

export function sanitizeSessionLogInput(input: {
  type: SessionLog['type'];
  surahId: number;
  ayahFrom: number;
  ayahTo: number;
  pagesCount: number;
  quality: SessionLog['quality'];
  dateKey: string;
  notes: string;
}): { valid: true; normalized: Omit<SessionLog, 'id' | 'createdAtMs' | 'updatedAtMs'> } | { valid: false; error: string } {
  const surah = SURAHS.find((s) => s.id === input.surahId);
  if (!surah) {
    return { valid: false, error: 'Surat tidak valid.' };
  }
  const ayahFrom = Math.floor(Number(input.ayahFrom));
  const ayahTo = Math.floor(Number(input.ayahTo));
  if (!Number.isFinite(ayahFrom) || ayahFrom < 1 || ayahFrom > surah.ayahs) {
    return { valid: false, error: `Ayat awal harus antara 1 dan ${surah.ayahs}.` };
  }
  if (!Number.isFinite(ayahTo) || ayahTo < ayahFrom || ayahTo > surah.ayahs) {
    return { valid: false, error: `Ayat akhir harus antara ${ayahFrom} dan ${surah.ayahs}.` };
  }
  const pagesCount = Math.round(Number(input.pagesCount) * 4) / 4;
  if (!Number.isFinite(pagesCount) || pagesCount < 0.25 || pagesCount > 604) {
    return { valid: false, error: 'Jumlah halaman harus antara 0.25 hingga 604.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateKey)) {
    return { valid: false, error: 'Format tanggal harus YYYY-MM-DD.' };
  }
  const notes = input.notes.trim().slice(0, 300);

  return {
    valid: true,
    normalized: {
      type: input.type,
      surahId: surah.id,
      surahName: surah.name,
      juzNumber: surah.juzStart,
      ayahFrom,
      ayahTo,
      pagesCount,
      quality: input.quality,
      dateKey: input.dateKey,
      notes,
    },
  };
}

export function isTimeDueNow(reminderTime: string, now: Date = new Date()): boolean {
  const match = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(reminderTime);
  if (!match) return false;
  const targetMin = Number(match[1]) * 60 + Number(match[2]);
  const currentMin = now.getHours() * 60 + now.getMinutes();
  return currentMin >= targetMin;
}

export interface MutasyabihatMatchGroup {
  prioritasHafalan: Array<{
    entry: import('../types/mutqin').MutasyabihatEntry;
    matchedMemorizedSurahIds: number[];
  }>;
  lainnya: import('../types/mutqin').MutasyabihatEntry[];
  overlappingMemorizedSurahIds: number[];
}

/**
 * Finds all Ayat Mutasyabihat entries involving `targetSurahId`, prioritizing
 * overlaps with surahs already present in `memorizedSurahIds`.
 */
export function findMutasyabihatForTargetSurah(
  targetSurahId: number,
  memorizedSurahIds: number[],
  entries: import('../types/mutqin').MutasyabihatEntry[]
): MutasyabihatMatchGroup {
  const memorizedSet = new Set(memorizedSurahIds);
  const relevant = entries.filter((entry) =>
    entry.ayatTerkait.some((ref) => ref.surahId === targetSurahId)
  );

  const prioritasHafalan: MutasyabihatMatchGroup['prioritasHafalan'] = [];
  const lainnya: import('../types/mutqin').MutasyabihatEntry[] = [];
  const overlapAll = new Set<number>();

  for (const entry of relevant) {
    const matchedMemorizedSurahIds = Array.from(
      new Set(
        entry.ayatTerkait
          .filter((ref) => ref.surahId !== targetSurahId && memorizedSet.has(ref.surahId))
          .map((ref) => ref.surahId)
      )
    );

    if (matchedMemorizedSurahIds.length > 0) {
      matchedMemorizedSurahIds.forEach((id) => overlapAll.add(id));
      prioritasHafalan.push({ entry, matchedMemorizedSurahIds });
    } else {
      lainnya.push(entry);
    }
  }

  return {
    prioritasHafalan,
    lainnya,
    overlappingMemorizedSurahIds: Array.from(overlapAll).sort((a, b) => a - b),
  };
}

export function countUnresolvedRecitationMistakes(
  checks: import('../types/mutqin').RecitationCheckResult[]
): { unresolvedSessions: number; totalMistakes: number } {
  const active = checks.filter((c) => !c.resolved && c.daftarKesalahan.length > 0);
  const totalMistakes = active.reduce((sum, c) => sum + c.daftarKesalahan.length, 0);
  return {
    unresolvedSessions: active.length,
    totalMistakes,
  };
}

/**
 * Suggests a sensible next surah to memorize (preferring unmemorized surahs in Juz 29 or Al-Baqarah).
 */
export function suggestNextTargetSurahId(memorizedSurahIds: number[]): number {
  const memSet = new Set(memorizedSurahIds);
  const candidates = [67, 68, 69, 71, 36, 18, 2, 3, 55, 56, 78, 79];
  for (const id of candidates) {
    if (!memSet.has(id)) return id;
  }
  const firstUnmemorized = SURAHS.find((s) => !memSet.has(s.id));
  return firstUnmemorized ? firstUnmemorized.id : 67;
}

export interface MusyrifAutoLogDecision {
  passed: boolean;
  shouldAutoLog: boolean;
  quality: import('../types/mutqin').SessionQuality;
  pagesEstimate: number;
  markSurahMemorized: boolean;
}

/**
 * Evaluates whether a Musyrif AI recitation check passed cleanly enough
 * to automatically record a session log (0 mistakes & score >= 90).
 */
export function evaluateMusyrifAutoLog(params: {
  surahId: number;
  ayahFrom: number;
  ayahTo: number;
  skorKelancaran: number;
  status: 'mutqin' | 'lancar' | 'perlu_perbaikan';
  mistakesCount: number;
  sessionType: import('../types/mutqin').SessionType;
  autoRecordEnabled: boolean;
}): MusyrifAutoLogDecision {
  const surah = getSurahById(params.surahId);
  const clampedFrom = Math.max(1, Math.min(surah.ayahs, Math.floor(params.ayahFrom)));
  const clampedTo = Math.max(clampedFrom, Math.min(surah.ayahs, Math.floor(params.ayahTo)));
  const fraction = (clampedTo - clampedFrom + 1) / Math.max(1, surah.ayahs);
  const pagesEstimate = Math.min(
    20,
    Math.max(0.25, Math.round(fraction * surah.pages * 4) / 4)
  );

  const passed =
    params.mistakesCount === 0 &&
    params.skorKelancaran >= 90 &&
    (params.status === 'mutqin' || params.status === 'lancar');

  const quality: import('../types/mutqin').SessionQuality =
    params.mistakesCount === 0 && params.skorKelancaran >= 95
      ? 'mutqin'
      : params.mistakesCount <= 1
        ? 'lancar'
        : 'perlu_ulang';

  const isFullSurah = clampedFrom === 1 && clampedTo >= surah.ayahs;
  const markSurahMemorized =
    passed && params.sessionType === 'hafalan_baru' && isFullSurah;

  return {
    passed,
    shouldAutoLog: params.autoRecordEnabled && passed,
    quality,
    pagesEstimate,
    markSurahMemorized,
  };
}


