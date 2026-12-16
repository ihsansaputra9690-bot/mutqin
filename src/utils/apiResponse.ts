export async function parseApiJsonResponse<T>(
  response: Response,
  fallbackError: string
): Promise<T> {
  const contentType = response.headers.get('content-type') ?? '';
  const rawText = await response.text();

  if (contentType.includes('application/x-ndjson')) {
    const lines = rawText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    let finalResult: { event?: string; status?: number; data?: unknown } | null = null;

    for (const line of lines) {
      try {
        const obj = JSON.parse(line) as { event?: string; status?: number; data?: unknown };
        if (obj && obj.event === 'result') {
          finalResult = obj;
        }
      } catch {
        // Ignore partial/malformed lines
      }
    }

    if (!finalResult) {
      throw new Error(
        'Waktu proses server AI habis. Coba rekam ayat yang lebih singkat lalu ulangi.'
      );
    }

    const resultStatus = typeof finalResult.status === 'number' ? finalResult.status : 500;
    const data = finalResult.data;
    if (resultStatus >= 400) {
      const errObj = data && typeof data === 'object' ? (data as { error?: unknown }) : {};
      const msg =
        typeof errObj.error === 'string' && errObj.error.trim()
          ? errObj.error.trim()
          : `${fallbackError} (HTTP ${resultStatus})`;
      throw new Error(msg);
    }
    return data as T;
  }

  let parsed: unknown = null;

  if (rawText.trim()) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as { error?: unknown };
    if (!response.ok) {
      const msg =
        typeof obj.error === 'string' && obj.error.trim()
          ? obj.error.trim()
          : `${fallbackError} (HTTP ${response.status})`;
      throw new Error(msg);
    }
    return parsed as T;
  }

  if (response.status === 404) {
    throw new Error(
      'Endpoint layanan AI (/api) belum aktif di server hosting ini. Pastikan deployment terbaru sudah menyertakan folder api.'
    );
  }
  if (response.status === 413) {
    throw new Error(
      'Ukuran rekaman audio melebihi batas server (~4 MB). Coba rekam rentang ayat yang lebih singkat.'
    );
  }
  if (response.status === 502 || response.status === 504) {
    throw new Error(
      'Waktu proses server AI habis. Coba rekam ayat yang lebih singkat lalu ulangi.'
    );
  }
  if (!response.ok) {
    throw new Error(`${fallbackError} (HTTP ${response.status})`);
  }
  throw new Error('Respons server tidak berformat JSON yang valid.');
}
