import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

const BASE_AUDIO_MIME_ALIASES: Record<string, string> = {
  'audio/webm': 'audio/webm',
  'audio/ogg': 'audio/ogg',
  'audio/mp4': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
  'audio/x-m4a': 'audio/mp4',
  'audio/mpeg': 'audio/mpeg',
  'audio/mp3': 'audio/mpeg',
  'audio/wav': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/aac': 'audio/aac',
  'audio/flac': 'audio/flac',
};

export interface HandlerHttpResult {
  status: number;
  data: Record<string, unknown>;
}

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(
  req: IncomingMessage & { body?: unknown },
  maxBytes = 16 * 1024 * 1024
): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8').trim();
      return str ? JSON.parse(str) : {};
    }
    return req.body;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        reject(new Error('Ukuran permintaan terlalu besar.'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Format body JSON tidak valid.'));
      }
    });
    req.on('error', reject);
  });
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function normalizeAudioMimeType(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;
  const base = cleaned.split(';')[0]?.trim() ?? '';
  return BASE_AUDIO_MIME_ALIASES[base] ?? null;
}

export function isTransientDemandError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.toLowerCase().includes('high demand')
  );
}

export function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('403')
  ) {
    return {
      status: 403,
      message:
        'Akses Gemini API ditolak atau API key tidak valid. Periksa GEMINI_API_KEY di Environment Variables server.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Batas kuota Gemini API tercapai sementara. Silakan coba lagi beberapa saat lagi.',
    };
  }
  if (isTransientDemandError(err)) {
    return {
      status: 503,
      message:
        'Layanan AI sedang mengalami lonjakan trafik sementara. Silakan coba lagi beberapa detik lagi.',
    };
  }
  return {
    status: 500,
    message: raw || 'Terjadi kesalahan saat memproses permintaan ke layanan AI.',
  };
}

export async function handleRecitationCheck(rawBody: unknown): Promise<HandlerHttpResult> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      data: {
        error:
          'Layanan koreksi bacaan belum aktif karena GEMINI_API_KEY belum terkonfigurasi di server.',
      },
    };
  }

  const body =
    rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};
  const surahId = Number(body.surahId);
  const surahName =
    typeof body.surahName === 'string' ? body.surahName.trim().slice(0, 60) : '';
  const ayahFrom = Number(body.ayahFrom);
  const ayahTo = Number(body.ayahTo);
  const transcriptInput =
    typeof body.transcript === 'string' ? body.transcript.trim().slice(0, 4000) : '';
  const referenceText =
    typeof body.referenceText === 'string' ? body.referenceText.trim().slice(0, 6000) : '';
  const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
  const audioMimeType = audioBase64
    ? normalizeAudioMimeType(body.audioMimeType) ?? 'audio/webm'
    : null;

  if (
    !Number.isInteger(surahId) ||
    surahId < 1 ||
    surahId > 114 ||
    !surahName ||
    !Number.isInteger(ayahFrom) ||
    !Number.isInteger(ayahTo) ||
    ayahFrom < 1 ||
    ayahTo < ayahFrom ||
    ayahTo > 286
  ) {
    return {
      status: 400,
      data: { error: 'Parameter surat atau rentang ayat tidak valid.' },
    };
  }

  if (!audioBase64 && !transcriptInput) {
    return {
      status: 400,
      data: {
        error: 'Kirim rekaman audio bacaan atau teks bacaan Arab untuk diperiksa.',
      },
    };
  }

  if (audioBase64) {
    if (typeof body.audioMimeType === 'string' && body.audioMimeType.trim() && !normalizeAudioMimeType(body.audioMimeType)) {
      return {
        status: 400,
        data: {
          error:
            'Format audio tidak didukung. Gunakan WebM, MP3, WAV, OGG, AAC, atau MP4/M4A.',
        },
      };
    }
    if (audioBase64.length > 14 * 1024 * 1024) {
      return {
        status: 413,
        data: { error: 'Ukuran rekaman audio terlalu besar (maksimal ~10 MB).' },
      };
    }
  }

  const promptText = [
    `Periksa bacaan Al-Qur'an pengguna untuk QS. ${surahName} (Surat ke-${surahId}), Ayat ${ayahFrom} sampai ${ayahTo}.`,
    referenceText ? `Teks referensi mushaf:\n${referenceText}` : '',
    transcriptInput
      ? `Teks/transkrip bacaan yang dimasukkan pengguna:\n${transcriptInput}`
      : 'Analisis audio bacaan yang dilampirkan kata demi kata dan huruf demi huruf secara teliti.',
    "Bandingkan bacaan pengguna dengan teks mushaf Al-Qur'an yang sahih (riwayat Hafs 'an 'Ashim).",
    'Identifikasi seluruh kesalahan: penggantian lafaz/kata, kesalahan harakat (fathah/kasrah/dhammah/sukun), ayat/kata yang terlewat atau tertambah, ketertukaran dengan ayat mutasyabihat di surat lain, atau kesalahan panjang mad/tajwid yang jelas terdengar.',
    'Jika bacaan sudah benar dan lancar tanpa kesalahan berarti, beri skor tinggi (90-100) dan daftarKesalahan kosong.',
    'Gunakan bahasa Indonesia yang santun, jelas, dan membangun untuk catatan dan ringkasan.',
  ]
    .filter(Boolean)
    .join('\n\n');

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'audio'; mime_type: string; data: string }
  > = [];

  if (audioBase64 && audioMimeType) {
    inputBlocks.push({
      type: 'audio',
      mime_type: audioMimeType,
      data: audioBase64,
    });
  }
  inputBlocks.push({ type: 'text', text: promptText });

  try {
    const requestPayload = {
      system_instruction:
        "Anda adalah guru tahfidz dan ahli tajwid Al-Qur'an yang teliti. Anda selalu memeriksa bacaan sesuai Mushaf Utsmani (Hafs 'an 'Ashim) dan memberikan koreksi yang akurat tanpa mengada-ada.",
      input: inputBlocks,
      store: false as const,
      response_format: {
        type: 'text' as const,
        mime_type: 'application/json' as const,
        schema: {
          type: 'object',
          properties: {
            skorKelancaran: {
              type: 'integer',
              description: 'Skor ketepatan bacaan antara 0 sampai 100.',
            },
            status: {
              type: 'string',
              description: 'Salah satu dari: mutqin, lancar, perlu_perbaikan.',
            },
            transkripTerdeteksi: {
              type: 'string',
              description: 'Teks Arab yang terdengar/terdeteksi dari bacaan pengguna.',
            },
            teksReferensi: {
              type: 'string',
              description: "Teks Arab Al-Qur'an yang benar untuk ayat yang diminta.",
            },
            ringkasan: {
              type: 'string',
              description: 'Ringkasan evaluasi bacaan dalam bahasa Indonesia (1-2 kalimat).',
            },
            daftarKesalahan: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  ayat: { type: 'integer' },
                  jenis: {
                    type: 'string',
                    description:
                      'Salah satu dari: lafaz, harakat, terlewat, tertukar_mutasyabihat, tajwid_mad.',
                  },
                  tingkat: {
                    type: 'string',
                    description: 'Salah satu dari: ringan, sedang, berat.',
                  },
                  bacaanPengguna: {
                    type: 'string',
                    description: 'Potongan kata Arab atau kondisi yang dibaca pengguna.',
                  },
                  bacaanSeharusnya: {
                    type: 'string',
                    description: 'Potongan kata Arab yang seharusnya menurut mushaf.',
                  },
                  catatan: {
                    type: 'string',
                    description: 'Penjelasan kesalahan dan tips perbaikan singkat.',
                  },
                },
                required: [
                  'ayat',
                  'jenis',
                  'tingkat',
                  'bacaanPengguna',
                  'bacaanSeharusnya',
                  'catatan',
                ],
              },
            },
          },
          required: [
            'skorKelancaran',
            'status',
            'transkripTerdeteksi',
            'teksReferensi',
            'ringkasan',
            'daftarKesalahan',
          ],
        },
      },
    };

    let interaction;
    try {
      interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        generation_config: { thinking_level: 'low' },
        ...requestPayload,
      });
    } catch (primaryErr) {
      if (!isTransientDemandError(primaryErr)) throw primaryErr;
      interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        ...requestPayload,
      });
    }

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        status: 502,
        data: { error: 'Model tidak mengembalikan hasil evaluasi bacaan.' },
      };
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    return { status: 200, data: parsed };
  } catch (err) {
    const mapped = extractGeminiError(err);
    return { status: mapped.status, data: { error: mapped.message } };
  }
}

export async function handleMutasyabihatAnalyze(rawBody: unknown): Promise<HandlerHttpResult> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      data: {
        error:
          'Analisis Mutasyabihat AI belum aktif karena GEMINI_API_KEY belum terkonfigurasi di server.',
      },
    };
  }

  const body =
    rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};
  const targetSurahId = Number(body.targetSurahId);
  const targetSurahName =
    typeof body.targetSurahName === 'string'
      ? body.targetSurahName.trim().slice(0, 60)
      : '';
  const memorizedSurahNames = Array.isArray(body.memorizedSurahNames)
    ? body.memorizedSurahNames
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 60))
        .slice(0, 114)
    : [];

  if (
    !Number.isInteger(targetSurahId) ||
    targetSurahId < 1 ||
    targetSurahId > 114 ||
    !targetSurahName
  ) {
    return { status: 400, data: { error: 'Target surat tidak valid.' } };
  }

  const memorizedContext =
    memorizedSurahNames.length > 0
      ? `Surat yang SUDAH dihafal pengguna: ${memorizedSurahNames.join(', ')}. Prioritaskan perbandingan ayat mutasyabihat antara ${targetSurahName} dengan surat-surat yang sudah dihafal ini!`
      : 'Pengguna belum menandai surat hafalan sebelumnya, jadi tampilkan ayat-ayat mutasyabihat paling terkenal di dalam surat ini serta kemiripannya dengan surat lain yang populer.';

  const promptText = [
    `Pengguna akan menghafal surat baru: QS. ${targetSurahName} (Surat ke-${targetSurahId}).`,
    memorizedContext,
    'Berikan daftar 3 sampai 6 titik ayat mutasyabihat yang paling rawan tertukar saat menghafal surat ini.',
    'Pastikan teks Arab (berharakat) akurat sesuai Mushaf Utsmani dan jelaskan secara spesifik kata pembeda serta kaidah pengingat (dhabt) dalam bahasa Indonesia.',
  ].join('\n\n');

  try {
    const requestPayload = {
      system_instruction:
        "Anda adalah musyrif tahfidz pakar ilmu Mutasyabihat Al-Qur'an. Berikan perbandingan ayat yang akurat nomor surat, nomor ayat, teks Arab, kata kunci pembeda, dan trik hafalan yang praktis.",
      input: promptText,
      store: false as const,
      response_format: {
        type: 'text' as const,
        mime_type: 'application/json' as const,
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              judul: { type: 'string' },
              kategori: {
                type: 'string',
                description:
                  'Salah satu dari: kemiripan_awal_ayat, kemiripan_akhir_ayat, kisah_serupa, perbedaan_kata_kunci.',
              },
              ringkasanPerbedaan: { type: 'string' },
              kaidahPengingat: { type: 'string' },
              ayatTerkait: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    surahId: { type: 'integer' },
                    surahName: { type: 'string' },
                    ayahNumber: { type: 'integer' },
                    arabicText: { type: 'string' },
                    perbedaanKata: { type: 'string' },
                  },
                  required: [
                    'surahId',
                    'surahName',
                    'ayahNumber',
                    'arabicText',
                    'perbedaanKata',
                  ],
                },
              },
            },
            required: [
              'judul',
              'kategori',
              'ringkasanPerbedaan',
              'kaidahPengingat',
              'ayatTerkait',
            ],
          },
        },
      },
    };

    let interaction;
    try {
      interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        generation_config: { thinking_level: 'low' },
        ...requestPayload,
      });
    } catch (primaryErr) {
      if (!isTransientDemandError(primaryErr)) throw primaryErr;
      interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        ...requestPayload,
      });
    }

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        status: 502,
        data: { error: 'Model tidak mengembalikan analisis mutasyabihat.' },
      };
    }

    const parsed = JSON.parse(rawText) as unknown;
    return {
      status: 200,
      data: { items: Array.isArray(parsed) ? parsed : [] },
    };
  } catch (err) {
    const mapped = extractGeminiError(err);
    return { status: mapped.status, data: { error: mapped.message } };
  }
}
