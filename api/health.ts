import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson } from '../lib/mutqinAiHandlers.js';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  sendJson(res, 200, { ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
}
