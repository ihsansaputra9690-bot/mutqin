import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  handleMutasyabihatAnalyze,
  readJsonBody,
  sendJson,
  writeNdjsonStream,
} from '../../lib/mutqinAiHandlers.js';

export const config = {
  maxDuration: 60,
};

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Metode HTTP harus POST.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const accept = String(req.headers.accept ?? '');
    if (accept.includes('application/x-ndjson')) {
      await writeNdjsonStream(res, () => handleMutasyabihatAnalyze(body));
      return;
    }
    const result = await handleMutasyabihatAnalyze(body);
    sendJson(res, result.status, result.data);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gagal membaca permintaan analisis mutasyabihat.';
    sendJson(res, 400, { error: message });
  }
}
