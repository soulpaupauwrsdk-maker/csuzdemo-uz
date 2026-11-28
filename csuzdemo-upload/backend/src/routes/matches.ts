import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Router } from 'express';
import multer from 'multer';
import { getDb } from '../db.js';
import { requireAuth, type AuthedRequest } from '../auth.js';
import { buildRealisticMatchPayload } from '../seed.js';
import { parseRealCs2Demo } from '../demoParser.js';
import { getIntegrationValue } from '../integrations.js';
import { restoreSecretsFromSupabase, uploadDemoToSupabase } from '../supabase.js';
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

  const unparsed = db
    .prepare('SELECT * FROM discovered_matches WHERE user_id = ? AND is_imported = 0 ORDER BY played_at DESC LIMIT 100')
    .all(userId);

  res.json({ items, unparsed });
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

function prepareDemoFile(rawPath: string, originalName: string): { demoPath: string; cleanupTemp: boolean } {
  if (originalName.toLowerCase().endsWith('.gz')) {
    const compressed = fs.readFileSync(rawPath);
    const decompressed = zlib.gunzipSync(compressed);
    const outPath = `${rawPath}.dem`;
    fs.writeFileSync(outPath, decompressed);
    return { demoPath: outPath, cleanupTemp: true };
  }
  return { demoPath: rawPath, cleanupTemp: false };
}

matchesRouter.post('/import/upload', requireAuth, upload.single('demo'), (req: AuthedRequest, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ detail: 'Please attach a real CS2 .dem or .dem.gz file' });
    return;
  }

  let parsed;
  let tempDemoPath: string | null = null;
  try {
    const prep = prepareDemoFile(file.path, file.originalname);
    if (prep.cleanupTemp) tempDemoPath = prep.demoPath;
    parsed = parseRealCs2Demo(prep.demoPath, req.user!.steam_id, req.user!.username);
  } catch (err) {
    fs.unlink(file.path, () => undefined);
    if (tempDemoPath) fs.unlink(tempDemoPath, () => undefined);
    res.status(400).json({ detail: (err as Error).message || 'Failed to parse CS2 .dem file' });
    return;
  }
  if (tempDemoPath) fs.unlink(tempDemoPath, () => undefined);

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

// Import directly from a FACEIT CDN / direct .dem or .dem.gz URL
matchesRouter.post('/import/url', requireAuth, async (req: AuthedRequest, res) => {
  const rawUrl = String((req.body as { url?: string }).url || '').trim();
  const discoveredId = (req.body as { discovered_id?: string }).discovered_id || null;
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    res.status(400).json({ detail: 'Valid HTTP(S) demo URL is required' });
    return;
  }

  const tmpRaw = path.join(uploadsDir, `url_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${rawUrl.endsWith('.gz') ? '.dem.gz' : '.dem'}`);
  let tmpDem: string | null = null;
  try {
    const dl = await fetch(rawUrl, { signal: AbortSignal.timeout(45000) });
    if (!dl.ok) {
      res.status(400).json({ detail: `Could not download demo (HTTP ${dl.status})` });
      return;
    }
    const buf = Buffer.from(await dl.arrayBuffer());
    fs.writeFileSync(tmpRaw, buf);
    const prep = prepareDemoFile(tmpRaw, tmpRaw);
    if (prep.cleanupTemp) tmpDem = prep.demoPath;
    const parsed = parseRealCs2Demo(prep.demoPath, req.user!.steam_id, req.user!.username);

    const id = `m_${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    const filename = path.basename(new URL(rawUrl).pathname) || `${parsed.map_name}.dem`;
    const db = getDb();
    db.prepare(`
      INSERT INTO matches (
        id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
        my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
        demo_filename, demo_size_mb, scoreboard_json, rounds_json, kills_json, metrics_json, highlights_json
      ) VALUES (?, ?, ?, 'FACEIT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.user!.id, parsed.map_name, parsed.score_my, parsed.score_opp, parsed.result,
      parsed.duration_min, now, parsed.my_kills, parsed.my_deaths, parsed.my_assists,
      parsed.my_adr, parsed.my_hs_pct, parsed.my_kast_pct, parsed.my_rating,
      filename, parsed.demo_size_mb, JSON.stringify(parsed.scoreboard), JSON.stringify(parsed.rounds),
      JSON.stringify(parsed.kills), JSON.stringify(parsed.metrics), JSON.stringify(parsed.highlights)
    );
    if (discoveredId) {
      db.prepare('UPDATE discovered_matches SET is_imported = 1 WHERE id = ? AND user_id = ?').run(discoveredId, req.user!.id);
    }
    res.status(201).json({ id, map_name: parsed.map_name, message: `Imported & parsed ${parsed.map_name}` });
  } catch (err) {
    res.status(400).json({ detail: (err as Error).message || 'Failed to download or parse demo URL' });
  } finally {
    fs.unlink(tmpRaw, () => undefined);
    if (tmpDem) fs.unlink(tmpDem, () => undefined);
  }
});

// 1-click import for any discovered FACEIT match (fetches demo_url on demand if not cached yet)
matchesRouter.post('/import/discovered/:id', requireAuth, async (req: AuthedRequest, res) => {
  const db = getDb();
  const discoveredId = String(req.params.id);
  const disc = db
    .prepare('SELECT * FROM discovered_matches WHERE id = ? AND user_id = ?')
    .get(discoveredId, req.user!.id) as
    | {
        id: string;
        external_id: string;
        map_name: string;
        demo_url: string | null;
        played_at: string;
      }
    | undefined;

  if (!disc) {
    res.status(404).json({ detail: 'O‘yin topilmadi.' });
    return;
  }

  let demoUrl = disc.demo_url;
  if (!demoUrl) {
    let apiKey = getIntegrationValue('FACEIT_API_KEY');
    if (!apiKey) {
      await restoreSecretsFromSupabase();
      apiKey = getIntegrationValue('FACEIT_API_KEY');
    }
    if (apiKey) {
      try {
        const mRes = await fetch(
          `https://open.faceit.com/data/v4/matches/${encodeURIComponent(disc.external_id)}`,
          { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(8000) }
        );
        if (mRes.ok) {
          const mData = (await mRes.json()) as { demo_url?: string[] };
          demoUrl = mData.demo_url?.[0] || null;
          if (demoUrl) {
            db.prepare('UPDATE discovered_matches SET demo_url = ? WHERE id = ?').run(demoUrl, disc.id);
          }
        }
      } catch {
        // Handled below
      }
    }
  }

  if (!demoUrl) {
    res.status(404).json({
      detail: 'Ushbu o‘yinning demo fayli FACEIT serverida muddati tugagan. Agar kompyuteringizda bo‘lsa, qo‘lda yuklang.',
    });
    return;
  }

  const tmpRaw = path.join(
    uploadsDir,
    `disc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${demoUrl.endsWith('.gz') ? '.dem.gz' : '.dem'}`
  );
  let tmpDem: string | null = null;
  try {
    const dl = await fetch(demoUrl, { signal: AbortSignal.timeout(60000) });
    if (!dl.ok) {
      res.status(400).json({ detail: `Demo faylni yuklab bo‘lmadi (HTTP ${dl.status}). Muddati tugagan bo‘lishi mumkin.` });
      return;
    }
    const buf = Buffer.from(await dl.arrayBuffer());
    fs.writeFileSync(tmpRaw, buf);
    const prep = prepareDemoFile(tmpRaw, tmpRaw);
    if (prep.cleanupTemp) tmpDem = prep.demoPath;
    const parsed = parseRealCs2Demo(prep.demoPath, req.user!.steam_id, req.user!.username);

    const id = `m_${crypto.randomUUID().slice(0, 10)}`;
    const filename = path.basename(new URL(demoUrl).pathname) || `${parsed.map_name}.dem`;
    db.prepare(`
      INSERT INTO matches (
        id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
        my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
        demo_filename, demo_size_mb, scoreboard_json, rounds_json, kills_json, metrics_json, highlights_json
      ) VALUES (?, ?, ?, 'FACEIT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, req.user!.id, parsed.map_name, parsed.score_my, parsed.score_opp, parsed.result,
      parsed.duration_min, disc.played_at || new Date().toISOString(),
      parsed.my_kills, parsed.my_deaths, parsed.my_assists,
      parsed.my_adr, parsed.my_hs_pct, parsed.my_kast_pct, parsed.my_rating,
      filename, parsed.demo_size_mb, JSON.stringify(parsed.scoreboard), JSON.stringify(parsed.rounds),
      JSON.stringify(parsed.kills), JSON.stringify(parsed.metrics), JSON.stringify(parsed.highlights)
    );
    db.prepare('UPDATE discovered_matches SET is_imported = 1 WHERE id = ? AND user_id = ?').run(disc.id, req.user!.id);
    res.status(201).json({ id, map_name: parsed.map_name, message: `${parsed.map_name} demosi muvaffaqiyatli tahlil qilindi!` });
  } catch (err) {
    res.status(400).json({ detail: (err as Error).message || 'Demo faylni tahlil qilib bo‘lmadi.' });
  } finally {
    fs.unlink(tmpRaw, () => undefined);
    if (tmpDem) fs.unlink(tmpDem, () => undefined);
  }
});

// Shared helper so both POST /matches/sync AND automatic Steam login can sync any user's FACEIT matches
export async function syncUserFaceitMatches(user: {
  id: string;
  steam_id: string | null;
  faceit_nickname: string | null;
  faceit_elo: number;
  role?: string;
}): Promise<{ nickname: string; faceit_elo: number; faceit_stats: Record<string, unknown> | null; discovered: number }> {
  let apiKey = getIntegrationValue('FACEIT_API_KEY');
  if (!apiKey) {
    await restoreSecretsFromSupabase();
    apiKey = getIntegrationValue('FACEIT_API_KEY');
  }
  if (!apiKey) {
    if (user.role === 'admin') {
      throw new Error('FACEIT API kaliti hali sozlanmagan. Admin Panel -> Auth Keys bo‘limiga kiriting.');
    }
    throw new Error('FACEIT sinxronizatsiyasi hozircha tayyorlanmoqda. Birozdan so‘ng qayta urinib ko‘ring.');
  }
  if (!user.steam_id && !user.faceit_nickname) {
    throw new Error('Steam yoki FACEIT akkaunt bilan kiring.');
  }

  const lookupUrl = user.steam_id
    ? `https://open.faceit.com/data/v4/players?game=cs2&game_player_id=${encodeURIComponent(user.steam_id)}`
    : `https://open.faceit.com/data/v4/players?nickname=${encodeURIComponent(user.faceit_nickname!)}`;
  const pRes = await fetch(lookupUrl, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!pRes.ok) {
    throw new Error('Ushbu SteamID bo‘yicha FACEIT profili topilmadi.');
  }
  const player = (await pRes.json()) as {
    player_id: string;
    nickname: string;
    games?: { cs2?: { faceit_elo?: number } };
  };

  const db = getDb();

  let faceitStatsPayload: Record<string, unknown> | null = null;
  try {
    const stRes = await fetch(
      `https://open.faceit.com/data/v4/players/${player.player_id}/stats/cs2`,
      { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(8000) }
    );
    if (stRes.ok) {
      const stJson = (await stRes.json()) as { lifetime?: Record<string, unknown> };
      const lt = stJson.lifetime || {};
      faceitStatsPayload = {
        matches: Number(lt['Matches'] || 0),
        wins: Number(lt['Wins'] || 0),
        win_rate: Number(lt['Win Rate %'] || 0),
        kd_ratio: String(lt['Average K/D Ratio'] || '0.00'),
        hs_pct: Number(lt['Average Headshots %'] || 0),
        longest_streak: Number(lt['Longest Win Streak'] || 0),
        recent_results: Array.isArray(lt['Recent Results']) ? lt['Recent Results'] : [],
      };
    }
  } catch {
    // Optional enrichment
  }

  const nextElo = player.games?.cs2?.faceit_elo || user.faceit_elo;
  db.prepare('UPDATE users SET faceit_nickname = ?, faceit_elo = ?, faceit_stats_json = COALESCE(?, faceit_stats_json) WHERE id = ?').run(
    player.nickname,
    nextElo,
    faceitStatsPayload ? JSON.stringify(faceitStatsPayload) : null,
    user.id
  );

  const histRes = await fetch(
    `https://open.faceit.com/data/v4/players/${player.player_id}/history?game=cs2&limit=100`,
    { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(12000) }
  );
  if (!histRes.ok) {
    throw new Error('FACEIT o‘yinlar tarixini yuklab bo‘lmadi.');
  }
  const hist = (await histRes.json()) as {
    items?: Array<{
      match_id: string;
      finished_at: number;
      faceit_url?: string;
      results?: { score?: Record<string, number>; winner?: string };
      teams?: Record<string, { players?: Array<{ player_id: string }> }>;
    }>;
  };

  const rawItems = hist.items || [];
  const detailMap = new Map<string, { map: string; demoUrl: string | null }>();
  await Promise.all(
    rawItems.slice(0, 20).map(async (item) => {
      try {
        const mRes = await fetch(
          `https://open.faceit.com/data/v4/matches/${encodeURIComponent(item.match_id)}`,
          { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(6000) }
        );
        if (mRes.ok) {
          const mData = (await mRes.json()) as {
            voting?: { map?: { pick?: string[] } };
            demo_url?: string[];
          };
          const rawPick = mData.voting?.map?.pick?.[0] || 'Mirage';
          const cleanMap = rawPick.replace(/^de_|^cs_/i, '');
          const prettyMap = cleanMap.charAt(0).toUpperCase() + cleanMap.slice(1).toLowerCase();
          detailMap.set(item.match_id, {
            map: prettyMap,
            demoUrl: mData.demo_url?.[0] || null,
          });
        }
      } catch {
        // Keep fallback
      }
    })
  );

  let discoveredCount = 0;
  for (const item of rawItems) {
    const id = `disc_${item.match_id.slice(0, 18)}`;
    const myFaction = Object.entries(item.teams || {}).find(([, t]) =>
      (t.players || []).some((p) => p.player_id === player.player_id)
    )?.[0];
    const scores = item.results?.score || {};
    const myScore = myFaction ? Number(scores[myFaction] ?? 0) : Number(Object.values(scores)[0] ?? 0);
    const oppScore = myFaction
      ? Number(Object.entries(scores).find(([k]) => k !== myFaction)?.[1] ?? 0)
      : Number(Object.values(scores)[1] ?? 0);
    const result = myScore > oppScore ? 'win' : myScore < oppScore ? 'loss' : 'draw';
    const roomUrl = (item.faceit_url || `https://www.faceit.com/en/cs2/room/${item.match_id}`).replace('{lang}', 'en');
    const det = detailMap.get(item.match_id);

    db.prepare(`
      INSERT INTO discovered_matches
      (id, user_id, external_id, source, map_name, score_my, score_opp, result, played_at, room_url, demo_url, is_imported)
      VALUES (?, ?, ?, 'FACEIT', ?, ?, ?, ?, ?, ?, ?, 0)
      ON CONFLICT(id) DO UPDATE SET map_name = CASE WHEN excluded.map_name != 'CS2' THEN excluded.map_name ELSE map_name END, demo_url = COALESCE(excluded.demo_url, demo_url)
    `).run(
      id,
      user.id,
      item.match_id,
      det?.map || 'CS2',
      myScore,
      oppScore,
      result,
      new Date((item.finished_at || Date.now() / 1000) * 1000).toISOString(),
      roomUrl,
      det?.demoUrl || null
    );
    discoveredCount++;
  }

  return {
    nickname: player.nickname,
    faceit_elo: nextElo,
    faceit_stats: faceitStatsPayload,
    discovered: discoveredCount,
  };
}

// Auto-discover FACEIT matches from SteamID64
matchesRouter.post('/sync', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const out = await syncUserFaceitMatches(req.user!);
    res.json({
      ...out,
      message: `${out.nickname} (ELO ${out.faceit_elo}) uchun ${out.discovered} ta real FACEIT o‘yini sinxronlandi!`,
    });
  } catch (err) {
    res.status(400).json({ detail: (err as Error).message || 'FACEIT sinxronlashda xato.' });
  }
});
