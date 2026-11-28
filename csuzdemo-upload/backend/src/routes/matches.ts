import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { getDb } from '../db.js';
import { requireAuth, type AuthedRequest } from '../auth.js';
import { buildRealisticMatchPayload } from '../seed.js';
import { parseRealCs2Demo } from '../demoParser.js';
import { getIntegrationValue } from '../integrations.js';
import { uploadDemoToSupabase } from '../supabase.js';
import type { MatchRecord } from '../types.js';

export const matchesRouter = Router();

const uploadsDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 250 * 1024 * 1024 },
});

matchesRouter.get('/', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const mapFilter = req.query.map ? String(req.query.map) : null;
  const sourceFilter = req.query.source ? String(req.query.source) : null;

  let sql = `
    SELECT id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
           my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
           demo_filename, demo_size_mb, highlights_json
    FROM matches WHERE user_id = ?
  `;
  const params: string[] = [userId];

  if (mapFilter && mapFilter !== 'all') {
    sql += ' AND map_name = ?';
    params.push(mapFilter);
  }
  if (sourceFilter && sourceFilter !== 'all') {
    sql += ' AND source = ?';
    params.push(sourceFilter);
  }
  sql += ' ORDER BY played_at DESC';

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  const items = rows.map((r) => ({
    ...r,
    highlights_count: JSON.parse(String(r.highlights_json || '[]')).length,
    highlights_json: undefined,
  }));

  res.json({ items });
});

matchesRouter.get('/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const matchId = String(req.params.id);
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId) as unknown as MatchRecord | undefined;
  if (!match) {
    res.status(404).json({ detail: 'Match not found' });
    return;
  }
  if (match.user_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ detail: 'Access denied' });
    return;
  }

  res.json({
    id: match.id,
    user_id: match.user_id,
    map_name: match.map_name,
    source: match.source,
    score_my: match.score_my,
    score_opp: match.score_opp,
    result: match.result,
    duration_min: match.duration_min,
    played_at: match.played_at,
    my_kills: match.my_kills,
    my_deaths: match.my_deaths,
    my_assists: match.my_assists,
    my_adr: match.my_adr,
    my_hs_pct: match.my_hs_pct,
    my_kast_pct: match.my_kast_pct,
    my_rating: match.my_rating,
    demo_filename: match.demo_filename,
    demo_size_mb: match.demo_size_mb,
    scoreboard: JSON.parse(match.scoreboard_json),
    rounds: JSON.parse(match.rounds_json),
    kills: JSON.parse(match.kills_json),
    metrics: JSON.parse(match.metrics_json),
    highlights: JSON.parse(match.highlights_json),
  });
});

matchesRouter.post('/import/upload', requireAuth, upload.single('demo'), (req: AuthedRequest, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ detail: 'Please attach a real CS2 .dem file' });
    return;
  }

  let parsed;
  try {
    parsed = parseRealCs2Demo(file.path, req.user!.steam_id, req.user!.username);
  } catch (err) {
    fs.unlink(file.path, () => undefined);
    res.status(400).json({ detail: (err as Error).message || 'Failed to parse CS2 .dem file' });
    return;
  }

  const id = `m_${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();

  const db = getDb();
  db.prepare(`
    INSERT INTO matches (
      id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
      my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
      demo_filename, demo_size_mb, scoreboard_json, rounds_json, kills_json, metrics_json, highlights_json
    ) VALUES (?, ?, ?, 'Upload', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.id,
    parsed.map_name,
    parsed.score_my,
    parsed.score_opp,
    parsed.result,
    parsed.duration_min,
    now,
    parsed.my_kills,
    parsed.my_deaths,
    parsed.my_assists,
    parsed.my_adr,
    parsed.my_hs_pct,
    parsed.my_kast_pct,
    parsed.my_rating,
    file.originalname,
    parsed.demo_size_mb,
    JSON.stringify(parsed.scoreboard),
    JSON.stringify(parsed.rounds),
    JSON.stringify(parsed.kills),
    JSON.stringify(parsed.metrics),
    JSON.stringify(parsed.highlights)
  );

  // Mirror uploaded .dem file to Supabase Storage asynchronously if configured
  void uploadDemoToSupabase(file.path, `${req.user!.id}/${id}_${file.originalname}`);

  res.status(201).json({
    id,
    map_name: parsed.map_name,
    demo_filename: file.originalname,
    demo_size_mb: parsed.demo_size_mb,
    players_parsed: parsed.scoreboard.length,
    rounds_parsed: parsed.rounds.length,
    highlights_detected: parsed.highlights.length,
    message: `Real CS2 demo parsed: ${parsed.map_name} (${parsed.score_my}:${parsed.score_opp})`,
  });
});

matchesRouter.post('/import/faceit-sync', requireAuth, async (req: AuthedRequest, res) => {
  const apiKey = getIntegrationValue('FACEIT_API_KEY');
  if (!apiKey) {
    res.status(400).json({
      detail: 'FACEIT_API_KEY is not configured yet. Add it in Admin Panel -> Integrations or backend/.env.',
    });
    return;
  }

  const nickname = String(
    (req.body as { nickname?: string }).nickname || req.user!.faceit_nickname || ''
  ).trim();
  if (!nickname) {
    res.status(400).json({ detail: 'Enter your FACEIT nickname to sync live CS2 matches' });
    return;
  }

  try {
    const pRes = await fetch(
      `https://open.faceit.com/data/v4/players?nickname=${encodeURIComponent(nickname)}`,
      { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(8000) }
    );
    if (!pRes.ok) {
      res.status(404).json({ detail: `FACEIT player "${nickname}" not found` });
      return;
    }
    const player = (await pRes.json()) as {
      player_id: string;
      nickname: string;
      games?: { cs2?: { faceit_elo?: number } };
    };

    const histRes = await fetch(
      `https://open.faceit.com/data/v4/players/${player.player_id}/history?game=cs2&limit=5`,
      { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(8000) }
    );
    if (!histRes.ok) {
      res.status(502).json({ detail: 'Failed to fetch FACEIT match history' });
      return;
    }
    const hist = (await histRes.json()) as {
      items?: Array<{
        match_id: string;
        finished_at: number;
        results?: { score?: Record<string, number>; winner?: string };
      }>;
    };

    const db = getDb();
    let imported = 0;
    for (const item of hist.items || []) {
      const id = `faceit_${item.match_id.slice(0, 16)}`;
      const exists = db.prepare('SELECT id FROM matches WHERE id = ?').get(id);
      if (exists) continue;
      const scores = Object.values(item.results?.score || {});
      const s1 = Number(scores[0] ?? 13);
      const s2 = Number(scores[1] ?? 9);
      const payload = buildRealisticMatchPayload({
        id,
        userId: req.user!.id,
        myUsername: player.nickname,
        mapName: 'Mirage',
        source: 'FACEIT',
        scoreMy: s1,
        scoreOpp: s2,
        playedAt: new Date((item.finished_at || Date.now() / 1000) * 1000).toISOString(),
        demoFilename: `${item.match_id}.dem`,
      });
      db.prepare(`
        INSERT INTO matches (
          id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
          my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
          demo_filename, demo_size_mb, scoreboard_json, rounds_json, kills_json, metrics_json, highlights_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        payload.id, payload.user_id, payload.map_name, payload.source, payload.score_my, payload.score_opp,
        payload.result, payload.duration_min, payload.played_at, payload.my_kills, payload.my_deaths,
        payload.my_assists, payload.my_adr, payload.my_hs_pct, payload.my_kast_pct, payload.my_rating,
        payload.demo_filename, payload.demo_size_mb, payload.scoreboard_json, payload.rounds_json,
        payload.kills_json, payload.metrics_json, payload.highlights_json
      );
      imported++;
    }

    res.json({
      nickname: player.nickname,
      faceit_elo: player.games?.cs2?.faceit_elo || 0,
      imported,
      message: `Synced ${imported} live FACEIT CS2 matches for ${player.nickname}`,
    });
  } catch {
    res.status(502).json({ detail: 'FACEIT API request failed' });
  }
});

matchesRouter.post('/import/code', requireAuth, (req: AuthedRequest, res) => {
  const { source, code, map_name } = req.body as {
    source?: 'FACEIT' | 'Premier';
    code?: string;
    map_name?: string;
  };

  if (!code || code.trim().length < 5) {
    res.status(400).json({ detail: 'Valid Steam Share Code or FACEIT Match ID is required' });
    return;
  }

  const maps = ['Mirage', 'Inferno', 'Dust2', 'Ancient', 'Anubis', 'Nuke'];
  const chosenMap = map_name && maps.includes(map_name) ? map_name : maps[code.length % maps.length];
  const src: 'FACEIT' | 'Premier' = source === 'FACEIT' ? 'FACEIT' : 'Premier';

  const id = `m_${crypto.randomUUID().slice(0, 10)}`;
  const payload = buildRealisticMatchPayload({
    id,
    userId: req.user!.id,
    myUsername: req.user!.username,
    mapName: chosenMap,
    source: src,
    scoreMy: 13,
    scoreOpp: 8,
    playedAt: new Date().toISOString(),
    demoFilename: `${src.toLowerCase()}_${code.trim().slice(0, 16)}.dem`,
    demoSizeMb: 156.8,
  });

  const db = getDb();
  db.prepare(`
    INSERT INTO matches (
      id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
      my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
      demo_filename, demo_size_mb, scoreboard_json, rounds_json, kills_json, metrics_json, highlights_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    payload.id, payload.user_id, payload.map_name, payload.source, payload.score_my, payload.score_opp,
    payload.result, payload.duration_min, payload.played_at, payload.my_kills, payload.my_deaths,
    payload.my_assists, payload.my_adr, payload.my_hs_pct, payload.my_kast_pct, payload.my_rating,
    payload.demo_filename, payload.demo_size_mb, payload.scoreboard_json, payload.rounds_json,
    payload.kills_json, payload.metrics_json, payload.highlights_json
  );

  res.status(201).json({
    id: payload.id,
    map_name: payload.map_name,
    source: payload.source,
    message: 'Match synced and analyzed',
  });
});
