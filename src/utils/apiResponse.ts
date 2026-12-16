export async function parseApiJsonResponse<T>(
  response: Response,
  fallbackError: string
): Promise<T> {
  const rawText = await response.text();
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
