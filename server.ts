import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  handleMutasyabihatAnalyze,
  handleRecitationCheck,
  writeNdjsonStream,
} from './lib/mutqinAiHandlers.js';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/recitation/check', async (req, res) => {
    const accept = String(req.headers.accept ?? '');
    if (accept.includes('application/x-ndjson')) {
      await writeNdjsonStream(res, () => handleRecitationCheck(req.body));
      return;
    }
    const result = await handleRecitationCheck(req.body);
    res.status(result.status).json(result.data);
  });

  app.post('/api/mutasyabihat/analyze', async (req, res) => {
    const accept = String(req.headers.accept ?? '');
    if (accept.includes('application/x-ndjson')) {
      await writeNdjsonStream(res, () => handleMutasyabihatAnalyze(req.body));
      return;
    }
    const result = await handleMutasyabihatAnalyze(req.body);
    res.status(result.status).json(result.data);
  });

  if (isProduction) {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const hmrEnabled = process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled,
        ws: hmrEnabled ? undefined : false,
      },
      appType: 'spa',
    });

    if (!hmrEnabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            next();
            return;
          }
          const patched = transformed.code
            .replace(
              /\btransport\.connect\(createHMRHandler\(handleMessage\)\);/,
              '/* HMR WebSocket disabled */'
            )
            .replace(
              /throw new SendBeforeConnectError\((["'])send was called before connect\1\)/,
              'return'
            )
            .replace(
              /throw new SendBeforeConnectError\((["'])invoke was called before connect\1\)/,
              'return'
            );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mutqin server listening on http://localhost:${PORT}`);
  });
}

void startServer();
