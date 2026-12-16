import test from 'node:test';
import assert from 'node:assert/strict';
import { SURAHS, JUZ_LIST } from './quranData';
import { MUTASYABIHAT_ENTRIES } from './mutasyabihatData';
import {
  applySurahRange,
  buildDailyChartSeries,
  calculateMemorizationSummary,
  calculateQualityBreakdown,
  calculateStreakDays,
  calculateWeeklyTargetProgress,
  countUnresolvedRecitationMistakes,
  evaluateMusyrifAutoLog,
  findMutasyabihatForTargetSurah,
  formatLocalDateKey,
  sanitizeSessionLogInput,
  suggestNextTargetSurahId,
  toggleJuzSelection,
} from './mutqinLogic';
import { parseApiJsonResponse } from './apiResponse';
import { normalizeAudioMimeType, handleRecitationCheck } from '../../lib/mutqinAiHandlers';
import type { RecitationCheckResult, SessionLog } from '../types/mutqin';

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

test('findMutasyabihatForTargetSurah prioritizes overlaps with already memorized surahs', () => {
  // User memorized Al-Fatihah (1) and Al-Mulk (67), planning to memorize Yasin (36)
  const grouped = findMutasyabihatForTargetSurah(36, [1, 67], MUTASYABIHAT_ENTRIES);
  assert.ok(grouped.prioritasHafalan.length >= 2);
  assert.ok(grouped.overlappingMemorizedSurahIds.includes(1));
  assert.ok(grouped.overlappingMemorizedSurahIds.includes(67));
});

test('countUnresolvedRecitationMistakes counts only unresolved checks with mistakes', () => {
  const checks: RecitationCheckResult[] = [
    {
      id: 'c1',
      surahId: 67,
      surahName: 'Al-Mulk',
      ayahFrom: 1,
      ayahTo: 5,
      skorKelancaran: 82,
      status: 'perlu_perbaikan',
      transkripTerdeteksi: '...',
      teksReferensi: '...',
      ringkasan: 'Perhatikan harakat',
      daftarKesalahan: [
        {
          ayat: 2,
          jenis: 'harakat',
          tingkat: 'sedang',
          bacaanPengguna: 'أَحْسَنُ',
          bacaanSeharusnya: 'أَحْسَنَ',
          catatan: 'Fathah di huruf nun.',
        },
      ],
      createdAtMs: 100,
      resolved: false,
    },
    {
      id: 'c2',
      surahId: 1,
      surahName: 'Al-Fatihah',
      ayahFrom: 1,
      ayahTo: 7,
      skorKelancaran: 90,
      status: 'lancar',
      transkripTerdeteksi: '...',
      teksReferensi: '...',
      ringkasan: 'Sudah diperbaiki',
      daftarKesalahan: [
        {
          ayat: 4,
          jenis: 'tajwid_mad',
          tingkat: 'ringan',
          bacaanPengguna: 'مَالِكِ',
          bacaanSeharusnya: 'مَالِكِ',
          catatan: 'Mad thabi\'i 2 harakat.',
        },
      ],
      createdAtMs: 50,
      resolved: true,
    },
  ];

  const stats = countUnresolvedRecitationMistakes(checks);
  assert.equal(stats.unresolvedSessions, 1);
  assert.equal(stats.totalMistakes, 1);

  assert.equal(suggestNextTargetSurahId([1, 67]), 68);
});

test('evaluateMusyrifAutoLog auto-logs clean recitation and rejects when mistakes exist', () => {
  const cleanFull = evaluateMusyrifAutoLog({
    surahId: 112, // Al-Ikhlas (4 ayahs)
    ayahFrom: 1,
    ayahTo: 4,
    skorKelancaran: 97,
    status: 'mutqin',
    mistakesCount: 0,
    sessionType: 'hafalan_baru',
    autoRecordEnabled: true,
  });
  assert.equal(cleanFull.passed, true);
  assert.equal(cleanFull.shouldAutoLog, true);
  assert.equal(cleanFull.quality, 'mutqin');
  assert.equal(cleanFull.markSurahMemorized, true);
  assert.ok(cleanFull.pagesEstimate >= 0.25);

  const withMistake = evaluateMusyrifAutoLog({
    surahId: 112,
    ayahFrom: 1,
    ayahTo: 4,
    skorKelancaran: 88,
    status: 'perlu_perbaikan',
    mistakesCount: 1,
    sessionType: 'murojaah',
    autoRecordEnabled: true,
  });
  assert.equal(withMistake.passed, false);
  assert.equal(withMistake.shouldAutoLog, false);
  assert.equal(withMistake.markSurahMemorized, false);
});

test('normalizeAudioMimeType accepts mobile codec parameters and aliases', () => {
  assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm');
  assert.equal(normalizeAudioMimeType('audio/mp4;codecs=mp4a.40.2'), 'audio/mp4');
  assert.equal(normalizeAudioMimeType('audio/x-m4a'), 'audio/mp4');
  assert.equal(normalizeAudioMimeType('audio/mp3'), 'audio/mpeg');
  assert.equal(normalizeAudioMimeType('video/mp4'), null);
});

test('handleRecitationCheck rejects invalid payload cleanly without calling API', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'dummy-test-key';
  try {
    const res = await handleRecitationCheck({
      surahId: 1,
      surahName: 'Al-Fatihah',
      ayahFrom: 1,
      ayahTo: 7,
    });
    assert.equal(res.status, 400);
    assert.ok(typeof res.data.error === 'string' && res.data.error.length > 0);
  } finally {
    process.env.GEMINI_API_KEY = prevKey;
  }
});

test('parseApiJsonResponse handles Vercel 404 plain text without throwing JSON syntax error', async () => {
  const fake404 = new Response('The page could not be found\n\nNOT_FOUND', {
    status: 404,
    headers: { 'Content-Type': 'text/plain' },
  });
  await assert.rejects(
    () => parseApiJsonResponse(fake404, 'Gagal memeriksa bacaan.'),
    (err: unknown) =>
      err instanceof Error &&
      err.message.includes('Endpoint layanan AI (/api)') &&
      !err.message.includes('Unexpected token')
  );
});

test('parseApiJsonResponse handles NDJSON keepalive stream success and error payloads', async () => {
  const okStream = new Response(
    [
      '{"event":"pending"}',
      '{"event":"pending"}',
      '{"event":"result","status":200,"data":{"skorKelancaran":96,"status":"mutqin"}}',
    ].join('\n'),
    {
      status: 200,
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
    }
  );
  const parsed = await parseApiJsonResponse<{ skorKelancaran: number; status: string }>(
    okStream,
    'Gagal.'
  );
  assert.equal(parsed.skorKelancaran, 96);
  assert.equal(parsed.status, 'mutqin');

  const errStream = new Response(
    [
      '{"event":"pending"}',
      '{"event":"result","status":503,"data":{"error":"Layanan sibuk sementara"}}',
    ].join('\n'),
    {
      status: 200,
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
    }
  );
  await assert.rejects(
    () => parseApiJsonResponse(errStream, 'Gagal.'),
    (err: unknown) => err instanceof Error && err.message === 'Layanan sibuk sementara'
  );
});
