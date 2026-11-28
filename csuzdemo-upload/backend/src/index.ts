import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { initDb } from './db.js';
import { seedDatabase } from './seed.js';
import { startRenderWorker } from './worker.js';
import { startTelegramBotPolling } from './telegramBot.js';
import { ensureSupabaseBuckets, restoreSecretsFromSupabase, restoreUsersFromSupabase } from './supabase.js';
import { publicRouter } from './routes/public.js';
import { authRouter } from './routes/auth.js';
import { matchesRouter } from './routes/matches.js';
import { clipsRouter } from './routes/clips.js';
import { coinsRouter } from './routes/coins.js';
import { adminRouter } from './routes/admin.js';
import { telegramRouter } from './routes/telegram.js';
import { workerApiRouter } from './routes/workerApi.js';

export function createApp(customDbPath?: string) {
  initDb(customDbPath);
  seedDatabase();

  const app = express();
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));

  app.use('/api', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/clips', clipsRouter);
  app.use('/api/coins', coinsRouter);
  app.use('/api/telegram', telegramRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/worker', workerApiRouter);

  // Serve built React frontend in production (single-container 24/7 hosting)
  const frontendDist = path.resolve(process.cwd(), '..', 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    const status = (err as { status?: number }).status || 500;
    res.status(status).json({ detail: err.message || 'Internal server error' });
  });

  return app;
}

const isMainModule =
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isMainModule) {
  const PORT = Number(process.env.PORT || 4000);
  const app = createApp();
  void (async () => {
    await Promise.all([restoreSecretsFromSupabase(), restoreUsersFromSupabase()]);
    startRenderWorker();
    startTelegramBotPolling();
    void ensureSupabaseBuckets();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[FRAGPULSE API] Listening on http://localhost:${PORT}`);
    });
  })();
}
