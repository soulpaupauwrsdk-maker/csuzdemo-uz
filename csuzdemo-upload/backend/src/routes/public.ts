import { Router } from 'express';
import { getDb, getRemoteConfig } from '../db.js';
import { FAQ_DATA } from '../seed.js';
import { checkSupabaseConnection } from '../supabase.js';

export const publicRouter = Router();

publicRouter.get('/health', async (_req, res) => {
  const supabase = await checkSupabaseConnection();
  res.json({
    status: 'ok',
    service: 'csuzdemo-api',
    domain: 'csuzdemo.uz',
    supabase,
    timestamp: new Date().toISOString(),
  });
});

publicRouter.get('/app/version', (_req, res) => {
  const remoteConfig = getRemoteConfig();
  res.json({
    platform: 'CSUZDEMO',
    domain: 'csuzdemo.uz',
    api_version: '1.0.0',
    min_mobile_version: '1.0.0',
    latest_mobile_version: '1.2.0',
    remote_config: remoteConfig,
  });
});

publicRouter.get('/faq', (req, res) => {
  const langParam = String(req.query.lang || 'uz').toLowerCase();
  const lang: 'uz' | 'ru' | 'en' = langParam === 'ru' || langParam === 'en' ? langParam : 'uz';
  res.json({ lang, items: FAQ_DATA[lang] });
});

publicRouter.get('/feed', (req, res) => {
  const db = getDb();
  const mapFilter = req.query.map ? String(req.query.map) : null;
  const typeFilter = req.query.type ? String(req.query.type) : null;

  let sql = "SELECT * FROM render_jobs WHERE is_public = 1 AND status = 'completed'";
  const params: string[] = [];
  if (mapFilter && mapFilter !== 'all') {
    sql += ' AND map_name = ?';
    params.push(mapFilter);
  }
  if (typeFilter && typeFilter !== 'all') {
    sql += ' AND highlight_type = ?';
    params.push(typeFilter);
  }
  sql += ' ORDER BY likes DESC, created_at DESC LIMIT 50';

  const items = db.prepare(sql).all(...params);
  res.json({ items });
});

publicRouter.get('/openapi.json', (_req, res) => {
  res.json({
    openapi: '3.1.0',
    info: {
      title: 'FRAGPULSE CS2 Analytics & Render API',
      version: '1.0.0',
      description: 'Local-first & production-ready REST API for CS2 demo parsing, 37-metric analytics, 2D replay, highlight rendering, coins economy, and admin operations.',
    },
    servers: [{ url: 'http://localhost:4000/api', description: 'Local Development Server' }],
    paths: {
      '/health': { get: { summary: 'Health check', tags: ['Core'] } },
      '/app/version': { get: { summary: 'App version & remote config', tags: ['Core'] } },
      '/faq': { get: { summary: 'Localized FAQ items (uz/ru/en)', tags: ['Core'] } },
      '/auth/register': { post: { summary: 'Register email/password account (+20 starter coins)', tags: ['Auth'] } },
      '/auth/login': { post: { summary: 'Sign in with email & password', tags: ['Auth'] } },
      '/auth/oauth/{provider}': { post: { summary: 'Steam OpenID / FACEIT OAuth login bridge', tags: ['Auth'] } },
      '/auth/me': { get: { summary: 'Current authenticated user profile', tags: ['Auth'] } },
      '/matches': { get: { summary: 'List user matches with map/source filters', tags: ['Matches'] } },
      '/matches/{id}': { get: { summary: 'Full match breakdown: scoreboard, rounds, killfeed, 37 metrics, highlights', tags: ['Matches'] } },
      '/matches/import/upload': { post: { summary: 'Upload and analyze a .dem file', tags: ['Matches'] } },
      '/matches/import/code': { post: { summary: 'Import via Steam Match Share Code or FACEIT Match ID', tags: ['Matches'] } },
      '/clips': { get: { summary: 'List user highlight render jobs', tags: ['Clips'] } },
      '/clips/render': { post: { summary: 'Enqueue MP4 highlight render job with coin deduction', tags: ['Clips'] } },
      '/clips/{id}/like': { post: { summary: 'Like a public highlight clip', tags: ['Community'] } },
      '/feed': { get: { summary: 'Public community highlight reels feed', tags: ['Community'] } },
      '/coins': { get: { summary: 'Wallet balance, packages, and transaction history', tags: ['Coins'] } },
      '/coins/daily': { post: { summary: 'Claim daily free coins (24h cooldown)', tags: ['Coins'] } },
      '/coins/topup': { post: { summary: 'Simulate UZS coin top-up with bonus tiers', tags: ['Coins'] } },
      '/coins/promo': { post: { summary: 'Redeem partner/creator promo code', tags: ['Coins'] } },
      '/admin/overview': { get: { summary: 'Admin KPI dashboard & system telemetry', tags: ['Admin'] } },
      '/admin/users': { get: { summary: 'List & manage users, roles, coins, bans', tags: ['Admin'] } },
      '/admin/matches': { get: { summary: 'Inspect or delete any parsed match', tags: ['Admin'] } },
      '/admin/jobs': { get: { summary: 'Monitor, retry, or manage render jobs', tags: ['Admin'] } },
      '/admin/config': { get: { summary: 'Get/update live remote config & coin pricing', tags: ['Admin'] } },
      '/admin/hosts': { get: { summary: 'Manage CS2 servers, S3 storage & render worker nodes', tags: ['Admin'] } },
      '/admin/promos': { get: { summary: 'Create & toggle partner promo codes', tags: ['Admin'] } },
    },
  });
});
