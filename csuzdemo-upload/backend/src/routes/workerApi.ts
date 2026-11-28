import fs from 'node:fs';
import path from 'node:path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { getDb } from '../db.js';
import { sendTelegramClipReady } from '../telegramBot.js';
import type { RenderJobRecord } from '../types.js';

export const workerApiRouter = Router();

const clipsDir = path.resolve(process.cwd(), 'uploads', 'clips');
fs.mkdirSync(clipsDir, { recursive: true });

let lastGpuHeartbeatMs = 0;

export function isExternalGpuWorkerOnline(): boolean {
  return Date.now() - lastGpuHeartbeatMs < 45_000;
}

function getExpectedWorkerSecret(): string {
  return process.env.WORKER_SECRET || 'csuzdemo-gpu-worker-v1';
}

function requireWorkerAuth(req: Request, res: Response, next: NextFunction): void {
  const provided = String(req.headers['x-worker-secret'] || '');
  if (!provided || provided !== getExpectedWorkerSecret()) {
    res.status(401).json({ detail: 'Invalid worker secret' });
    return;
  }
  next();
}

const uploadClip = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, clipsDir),
    filename: (req, _file, cb) => {
      const safeSlug = String(req.params.id || 'clip').replace(/[^a-zA-Z0-9_-]/g, '');
      cb(null, `${safeSlug}.mp4`);
    },
  }),
  limits: { fileSize: 200 * 1024 * 1024 },
});

workerApiRouter.post('/heartbeat', requireWorkerAuth, (req, res) => {
  lastGpuHeartbeatMs = Date.now();
  const hostname = String((req.body as { hostname?: string }).hostname || 'PC-GPU-Worker').slice(0, 48);
  const cs2Ready = Boolean((req.body as { cs2_ready?: boolean }).cs2_ready);
  const paused = Boolean((req.body as { paused_for_game?: boolean }).paused_for_game);

  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO render_hosts (id, name, region, gpu_model, status, active_jobs, max_jobs, last_heartbeat)
    VALUES ('host_pc_gpu', ?, 'UZ-PC', ?, ?, 0, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      gpu_model = excluded.gpu_model,
      status = excluded.status,
      last_heartbeat = excluded.last_heartbeat
  `).run(
    hostname,
    cs2Ready ? 'CS2 + FFmpeg GPU' : 'FFmpeg GPU',
    paused ? 'degraded' : 'online',
    now
  );

  res.json({ ok: true, server_time: now });
});

workerApiRouter.get('/next-job', requireWorkerAuth, (_req, res) => {
  lastGpuHeartbeatMs = Date.now();
  const db = getDb();
  const job = db
    .prepare("SELECT * FROM render_jobs WHERE status = 'queued' ORDER BY created_at ASC LIMIT 1")
    .get() as unknown as RenderJobRecord | undefined;

  if (!job) {
    res.json({ job: null });
    return;
  }

  db.prepare("UPDATE render_jobs SET status = 'rendering', progress = 10 WHERE id = ?").run(job.id);
  const match = db
    .prepare('SELECT id, map_name, demo_filename, score_my, score_opp, my_kills, my_deaths, my_assists FROM matches WHERE id = ?')
    .get(job.match_id) as Record<string, unknown> | undefined;

  res.json({
    job: {
      id: job.id,
      match_id: job.match_id,
      user_id: job.user_id,
      username: job.username,
      map_name: job.map_name,
      title: job.title,
      highlight_type: job.highlight_type,
      mode: job.mode,
      options: JSON.parse(job.options_json || '{}'),
      match: match || null,
    },
  });
});

workerApiRouter.post('/progress/:id', requireWorkerAuth, (req, res) => {
  lastGpuHeartbeatMs = Date.now();
  const jobId = String(req.params.id);
  const progress = Math.max(5, Math.min(99, Number((req.body as { progress?: number }).progress || 50)));
  const db = getDb();
  db.prepare("UPDATE render_jobs SET status = 'rendering', progress = ? WHERE id = ?").run(progress, jobId);
  res.json({ ok: true, progress });
});

workerApiRouter.post('/upload/:id', requireWorkerAuth, uploadClip.single('video'), (req, res) => {
  lastGpuHeartbeatMs = Date.now();
  const jobId = String(req.params.id);
  if (!req.file) {
    res.status(400).json({ detail: 'Missing MP4 video file' });
    return;
  }

  const db = getDb();
  const job = db.prepare('SELECT * FROM render_jobs WHERE id = ?').get(jobId) as unknown as RenderJobRecord | undefined;
  if (!job) {
    res.status(404).json({ detail: 'Render job not found' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE render_jobs SET status = 'completed', progress = 100, completed_at = ? WHERE id = ?").run(now, jobId);
  void sendTelegramClipReady(job.user_id, { ...job, status: 'completed', progress: 100 });

  res.json({
    ok: true,
    id: jobId,
    bytes: req.file.size,
    download_url: `/api/clips/${jobId}/download`,
  });
});
