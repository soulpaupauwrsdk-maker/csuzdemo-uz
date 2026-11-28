import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb, getRemoteConfig, saveRemoteConfig } from '../db.js';
import { requireAdmin, toPublicUser } from '../auth.js';
import { getIntegrationsStatus, setIntegrationValue, type IntegrationKey } from '../integrations.js';
import { startTelegramBotPolling, syncBotUsernameFromToken } from '../telegramBot.js';
import type { RemoteConfig, RenderHostRecord, UserRecord, UserRole } from '../types.js';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get('/overview', (_req, res) => {
  const db = getDb();
  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const totalMatches = (db.prepare('SELECT COUNT(*) as c FROM matches').get() as { c: number }).c;
  const totalJobs = (db.prepare('SELECT COUNT(*) as c FROM render_jobs').get() as { c: number }).c;
  const activeJobs = (
    db.prepare("SELECT COUNT(*) as c FROM render_jobs WHERE status IN ('queued', 'rendering')").get() as { c: number }
  ).c;
  const totalCoins = (db.prepare('SELECT COALESCE(SUM(coins), 0) as s FROM users').get() as { s: number }).s;
  const totalSpent = (
    db.prepare("SELECT COALESCE(SUM(ABS(amount)), 0) as s FROM coin_transactions WHERE amount < 0").get() as { s: number }
  ).s;
  const onlineHosts = (
    db.prepare("SELECT COUNT(*) as c FROM render_hosts WHERE status = 'online'").get() as { c: number }
  ).c;

  const mapBreakdown = db
    .prepare('SELECT map_name, COUNT(*) as count FROM matches GROUP BY map_name ORDER BY count DESC')
    .all();

  const recentJobs = db
    .prepare('SELECT id, username, map_name, title, mode, status, progress, coin_cost, created_at FROM render_jobs ORDER BY created_at DESC LIMIT 8')
    .all();

  res.json({
    kpi: {
      total_users: totalUsers,
      total_matches: totalMatches,
      total_jobs: totalJobs,
      active_jobs: activeJobs,
      total_coins_balance: totalCoins,
      total_coins_spent: totalSpent,
      online_hosts: onlineHosts,
      uptime_sec: Math.floor(process.uptime()),
    },
    map_breakdown: mapBreakdown,
    recent_jobs: recentJobs,
  });
});

adminRouter.get('/users', (_req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as unknown as UserRecord[];
  res.json({ items: users.map(toPublicUser) });
});

adminRouter.patch('/users/:id', (req, res) => {
  const { role, coins, is_banned } = req.body as {
    role?: UserRole;
    coins?: number;
    is_banned?: boolean;
  };
  const db = getDb();
  const userId = String(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as UserRecord | undefined;
  if (!existing) {
    res.status(404).json({ detail: 'User not found' });
    return;
  }

  const nextRole: UserRole =
    role === 'admin' || role === 'partner' || role === 'user' ? role : existing.role;
  const nextCoins = typeof coins === 'number' && Number.isFinite(coins) ? Math.max(0, Math.floor(coins)) : existing.coins;
  const nextBanned = typeof is_banned === 'boolean' ? (is_banned ? 1 : 0) : existing.is_banned;

  db.prepare('UPDATE users SET role = ?, coins = ?, is_banned = ? WHERE id = ?').run(
    nextRole,
    nextCoins,
    nextBanned,
    userId
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as UserRecord;
  res.json({ user: toPublicUser(updated) });
});

adminRouter.get('/matches', (_req, res) => {
  const db = getDb();
  const items = db
    .prepare(`
      SELECT m.id, m.user_id, u.username, m.map_name, m.source, m.score_my, m.score_opp,
             m.result, m.my_rating, m.demo_filename, m.demo_size_mb, m.played_at
      FROM matches m
      LEFT JOIN users u ON u.id = m.user_id
      ORDER BY m.played_at DESC
      LIMIT 100
    `)
    .all();
  res.json({ items });
});

adminRouter.delete('/matches/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM matches WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

adminRouter.get('/jobs', (_req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM render_jobs ORDER BY created_at DESC LIMIT 100').all();
  res.json({ items });
});

adminRouter.patch('/jobs/:id', (req, res) => {
  const { status } = req.body as { status?: 'queued' | 'rendering' | 'completed' | 'failed' };
  const valid = ['queued', 'rendering', 'completed', 'failed'];
  if (!status || !valid.includes(status)) {
    res.status(400).json({ detail: 'Invalid status' });
    return;
  }
  const db = getDb();
  const progress = status === 'completed' ? 100 : status === 'queued' ? 0 : 40;
  db.prepare('UPDATE render_jobs SET status = ?, progress = ? WHERE id = ?').run(status, progress, req.params.id);
  res.json({ updated: true, status, progress });
});

adminRouter.get('/config', (_req, res) => {
  res.json({ config: getRemoteConfig() });
});

adminRouter.put('/config', (req, res) => {
  const body = req.body as Partial<RemoteConfig>;
  const current = getRemoteConfig();
  const merged: RemoteConfig = {
    ...current,
    starter_coins: typeof body.starter_coins === 'number' ? body.starter_coins : current.starter_coins,
    daily_free_coins: typeof body.daily_free_coins === 'number' ? body.daily_free_coins : current.daily_free_coins,
    uzs_per_coin: typeof body.uzs_per_coin === 'number' ? body.uzs_per_coin : current.uzs_per_coin,
    min_topup_coins: typeof body.min_topup_coins === 'number' ? body.min_topup_coins : current.min_topup_coins,
    max_topup_coins: typeof body.max_topup_coins === 'number' ? body.max_topup_coins : current.max_topup_coins,
    costs: { ...current.costs, ...(body.costs || {}) },
    features: { ...current.features, ...(body.features || {}) },
  };
  const saved = saveRemoteConfig(merged);
  res.json({ config: saved });
});

adminRouter.get('/hosts', (_req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM render_hosts ORDER BY name ASC').all();
  res.json({ items });
});

adminRouter.post('/hosts', (req, res) => {
  const { name, type, endpoint, region, gpu_model, max_jobs } = req.body as Partial<RenderHostRecord>;
  if (!name || !endpoint) {
    res.status(400).json({ detail: 'Host name and endpoint are required' });
    return;
  }
  const db = getDb();
  const id = `host_${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO render_hosts (id, name, type, endpoint, region, status, gpu_model, active_jobs, max_jobs, last_heartbeat)
    VALUES (?, ?, ?, ?, ?, 'online', ?, 0, ?, ?)
  `).run(
    id,
    name.trim(),
    type || 'render_node',
    endpoint.trim(),
    region || 'Tashkent UZ',
    gpu_model || 'RTX 4090 / CS2 Node',
    max_jobs || 4,
    now
  );
  res.status(201).json({ id, status: 'online' });
});

adminRouter.patch('/hosts/:id', (req, res) => {
  const { status } = req.body as { status?: 'online' | 'idle' | 'offline' };
  if (!status || !['online', 'idle', 'offline'].includes(status)) {
    res.status(400).json({ detail: 'Invalid host status' });
    return;
  }
  const db = getDb();
  db.prepare('UPDATE render_hosts SET status = ?, last_heartbeat = ? WHERE id = ?').run(
    status,
    new Date().toISOString(),
    req.params.id
  );
  res.json({ updated: true, status });
});

adminRouter.delete('/hosts/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM render_hosts WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

adminRouter.get('/promos', (_req, res) => {
  const db = getDb();
  const items = db.prepare('SELECT * FROM promo_codes ORDER BY created_at DESC').all();
  res.json({ items });
});

adminRouter.post('/promos', (req, res) => {
  const { code, partner_name, bonus_coins, max_uses } = req.body as {
    code?: string;
    partner_name?: string;
    bonus_coins?: number;
    max_uses?: number;
  };
  const cleanCode = (code || '').trim().toUpperCase();
  if (cleanCode.length < 3) {
    res.status(400).json({ detail: 'Promo code must be at least 3 characters' });
    return;
  }
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO promo_codes (code, partner_name, bonus_coins, uses_count, max_uses, is_active, created_at)
    VALUES (?, ?, ?, 0, ?, 1, ?)
  `).run(
    cleanCode,
    (partner_name || 'Partner').trim(),
    Math.max(1, Number(bonus_coins) || 10),
    Math.max(1, Number(max_uses) || 200),
    new Date().toISOString()
  );
  res.status(201).json({ code: cleanCode });
});

adminRouter.patch('/promos/:code', (req, res) => {
  const { is_active } = req.body as { is_active?: boolean };
  const db = getDb();
  db.prepare('UPDATE promo_codes SET is_active = ? WHERE code = ?').run(is_active ? 1 : 0, req.params.code);
  res.json({ updated: true });
});

adminRouter.get('/integrations', (_req, res) => {
  res.json(getIntegrationsStatus());
});

adminRouter.put('/integrations', async (req, res) => {
  const allowed: IntegrationKey[] = [
    'STEAM_API_KEY',
    'FACEIT_CLIENT_ID',
    'FACEIT_CLIENT_SECRET',
    'FACEIT_API_KEY',
    'TELEGRAM_BOT_TOKEN',
    'TELEGRAM_BOT_USERNAME',
    'APP_PUBLIC_URL',
    'FRONTEND_URL',
  ];
  const body = req.body as Partial<Record<IntegrationKey, string>>;
  for (const key of allowed) {
    if (typeof body[key] === 'string') {
      setIntegrationValue(key, body[key]!);
    }
  }
  if (typeof body.TELEGRAM_BOT_TOKEN === 'string' && body.TELEGRAM_BOT_TOKEN.trim()) {
    await syncBotUsernameFromToken();
    startTelegramBotPolling();
  }
  res.json(getIntegrationsStatus());
});
