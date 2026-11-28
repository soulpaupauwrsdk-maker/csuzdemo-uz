import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb, getRemoteConfig } from '../db.js';
import { requireAuth, type AuthedRequest } from '../auth.js';
import type { MatchRecord, RenderJobRecord, RenderOptions } from '../types.js';

export const clipsRouter = Router();

export function calculateRenderCost(options: RenderOptions): number {
  const cfg = getRemoteConfig().costs;
  let total = cfg.single_highlight;
  if (options.mode === 'compilation') total = cfg.compilation;
  else if (options.mode === 'montage') total = cfg.montage;
  else if (options.mode === 'full_round') total = cfg.full_round;
  else if (options.mode === 'full_game') total = cfg.full_game_per_round * 4;

  if (options.include_deaths) total += cfg.include_deaths;
  if (options.quality === '2k') total += cfg.quality_2k;
  if (options.fps === 240) total += cfg.fps_240;
  if (options.remove_watermark) total += cfg.remove_watermark;
  if (options.telegram_delivery) total += cfg.telegram_delivery;
  return total;
}

clipsRouter.get('/', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM render_jobs WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.id) as unknown as RenderJobRecord[];

  res.json({
    items: rows.map((r) => ({
      ...r,
      options: JSON.parse(r.options_json),
      options_json: undefined,
    })),
  });
});

clipsRouter.post('/render', requireAuth, (req: AuthedRequest, res) => {
  const { match_id, highlight_id, title, highlight_type, options, is_public } = req.body as {
    match_id?: string;
    highlight_id?: string | null;
    title?: string;
    highlight_type?: string;
    options?: RenderOptions;
    is_public?: boolean;
  };

  if (!match_id || !options || !options.mode) {
    res.status(400).json({ detail: 'match_id and render options are required' });
    return;
  }

  const db = getDb();
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(match_id) as MatchRecord | undefined;
  if (!match) {
    res.status(404).json({ detail: 'Match not found' });
    return;
  }

  const cost = calculateRenderCost(options);
  const currentUser = db.prepare('SELECT coins FROM users WHERE id = ?').get(req.user!.id) as { coins: number };
  if (currentUser.coins < cost) {
    res.status(402).json({
      detail: `Insufficient coins: need ${cost}, have ${currentUser.coins}`,
      required: cost,
      balance: currentUser.coins,
    });
    return;
  }

  const jobId = `job_${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  const jobTitle = (title && title.trim()) || `${match.map_name} ${options.mode.replace('_', ' ')}`;

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(cost, req.user!.id);
    db.prepare(`
      INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
      VALUES (?, ?, ?, 'render_spend', ?, ?)
    `).run(`tx_${crypto.randomUUID().slice(0, 8)}`, req.user!.id, -cost, `Render clip: ${jobTitle}`, now);

    db.prepare(`
      INSERT INTO render_jobs (
        id, user_id, username, match_id, map_name, highlight_id, title, highlight_type,
        mode, options_json, coin_cost, status, progress, likes, views, is_public, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0, 0, 1, ?, ?)
    `).run(
      jobId,
      req.user!.id,
      req.user!.username,
      match.id,
      match.map_name,
      highlight_id || null,
      jobTitle,
      highlight_type || 'ace',
      options.mode,
      JSON.stringify(options),
      cost,
      is_public === false ? 0 : 1,
      now
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updatedBalance = (db.prepare('SELECT coins FROM users WHERE id = ?').get(req.user!.id) as { coins: number }).coins;
  res.status(201).json({
    id: jobId,
    status: 'queued',
    coin_cost: cost,
    remaining_coins: updatedBalance,
  });
});

clipsRouter.post('/:id/like', (req, res) => {
  const db = getDb();
  const clipId = String(req.params.id);
  const existing = db.prepare('SELECT id, likes FROM render_jobs WHERE id = ?').get(clipId) as
    | { id: string; likes: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ detail: 'Clip not found' });
    return;
  }
  db.prepare('UPDATE render_jobs SET likes = likes + 1, views = views + 1 WHERE id = ?').run(clipId);
  res.json({ id: existing.id, likes: existing.likes + 1 });
});

clipsRouter.delete('/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const clipId = String(req.params.id);
  const job = db.prepare('SELECT user_id FROM render_jobs WHERE id = ?').get(clipId) as
    | { user_id: string }
    | undefined;
  if (!job) {
    res.status(404).json({ detail: 'Clip not found' });
    return;
  }
  if (job.user_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ detail: 'Forbidden' });
    return;
  }
  db.prepare('DELETE FROM render_jobs WHERE id = ?').run(clipId);
  res.json({ deleted: true });
});
