import test from 'node:test';
import assert from 'node:assert/strict';
import { SURAHS, JUZ_LIST } from './quranData';
import {
  applySurahRange,
  buildDailyChartSeries,
  calculateMemorizationSummary,
  calculateQualityBreakdown,
  calculateStreakDays,
  calculateWeeklyTargetProgress,
  formatLocalDateKey,
  sanitizeSessionLogInput,
  toggleJuzSelection,
} from './mutqinLogic';
import type { SessionLog } from '../types/mutqin';

test('quran dataset has exactly 114 surahs and 30 juz', () => {
  assert.equal(SURAHS.length, 114);
  assert.equal(JUZ_LIST.length, 30);
  assert.equal(SURAHS[0].name, 'Al-Fatihah');
  assert.equal(SURAHS[113].name, 'An-Nas');
});

test('toggleJuzSelection adds and removes Juz 30 surahs cleanly', () => {
  const added = toggleJuzSelection([], [], 30);
  assert.deepEqual(added.memorizedJuzIds, [30]);
  assert.ok(added.memorizedSurahIds.includes(78));
  assert.ok(added.memorizedSurahIds.includes(114));

  const removed = toggleJuzSelection(added.memorizedJuzIds, added.memorizedSurahIds, 30);
  assert.deepEqual(removed.memorizedJuzIds, []);
  assert.equal(removed.memorizedSurahIds.includes(78), false);
});

test('applySurahRange handles reversed ranges and recalculates Juz completion', () => {
  const res = applySurahRange([], 114, 78, 'add');
  assert.equal(res.memorizedSurahIds.length, 37);
  assert.ok(res.memorizedJuzIds.includes(30));

  const summary = calculateMemorizationSummary(res.memorizedSurahIds);
  assert.equal(summary.totalSurahs, 37);
  assert.equal(summary.totalJuz, 1);
  assert.ok(summary.estimatedPages > 15);
});

test('calculateWeeklyTargetProgress computes both 1 surah and 2 pages weekly targets', () => {
  const ref = new Date(2026, 11, 16); // Wednesday Dec 16, 2026
  const todayKey = formatLocalDateKey(ref);
  const logs: SessionLog[] = [
    {
      id: 'l1',
      type: 'hafalan_baru',
      surahId: 67,
      surahName: 'Al-Mulk',
      juzNumber: 29,
      ayahFrom: 1,
      ayahTo: 15,
      pagesCount: 1.5,
      quality: 'lancar',
      dateKey: todayKey,
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
    {
      id: 'l2',
      type: 'murojaah',
      surahId: 78,
      surahName: "An-Naba'",
      juzNumber: 30,
      ayahFrom: 1,
      ayahTo: 40,
      pagesCount: 2,
      quality: 'mutqin',
      dateKey: todayKey,
      notes: '',
      createdAtMs: 2,
      updatedAtMs: 2,
    },
  ];

  const oneSurah = calculateWeeklyTargetProgress(logs, 'one_surah', ref);
  assert.equal(oneSurah.currentValue, 1);
  assert.equal(oneSurah.achieved, true);

  const twoPages = calculateWeeklyTargetProgress(logs, 'two_pages', ref);
  assert.equal(twoPages.currentValue, 1.5);
  assert.equal(twoPages.achieved, false);
  assert.equal(twoPages.percent, 75);
});

test('buildDailyChartSeries, streak, and quality breakdown work deterministically', () => {
  const ref = new Date(2026, 11, 16);
  const d0 = formatLocalDateKey(ref);
  const d1 = formatLocalDateKey(new Date(2026, 11, 15));
  const logs: SessionLog[] = [
    {
      id: '1',
      type: 'murojaah',
      surahId: 1,
      surahName: 'Al-Fatihah',
      juzNumber: 1,
      ayahFrom: 1,
      ayahTo: 7,
      pagesCount: 1,
      quality: 'mutqin',
      dateKey: d0,
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
    {
      id: '2',
      type: 'hafalan_baru',
      surahId: 67,
      surahName: 'Al-Mulk',
      juzNumber: 29,
      ayahFrom: 1,
      ayahTo: 10,
      pagesCount: 1,
      quality: 'perlu_ulang',
      dateKey: d1,
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
  ];

  const series = buildDailyChartSeries(logs, 7, ref);
  assert.equal(series.length, 7);
  assert.equal(series[6].murojaahPages, 1);
  assert.equal(series[5].hafalanPages, 1);
  assert.equal(calculateStreakDays(logs, ref), 2);
  const breakdown = calculateQualityBreakdown(logs);
  assert.equal(breakdown.mutqin, 1);
  assert.equal(breakdown.perluUlang, 1);
});

test('sanitizeSessionLogInput rejects invalid ayah ranges and accepts valid input', () => {
  const bad = sanitizeSessionLogInput({
    type: 'murojaah',
    surahId: 1,
    ayahFrom: 5,
    ayahTo: 10, // Al-Fatihah only has 7 ayahs
    pagesCount: 1,
    quality: 'mutqin',
    dateKey: '2026-12-16',
    notes: 'test',
  });
  assert.equal(bad.valid, false);

  const ok = sanitizeSessionLogInput({
    type: 'murojaah',
    surahId: 1,
    ayahFrom: 1,
    ayahTo: 7,
    pagesCount: 1,
    quality: 'mutqin',
    dateKey: '2026-12-16',
    notes: ' Lancar ',
  });
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.normalized.notes, 'Lancar');
    assert.equal(ok.normalized.surahName, 'Al-Fatihah');
  }
});
