import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb, getRemoteConfig } from '../db.js';
import {
  hashPassword,
  requireAuth,
  signToken,
  toPublicUser,
  verifyPassword,
  type AuthedRequest,
} from '../auth.js';
import {
  getFrontendUrl,
  getIntegrationsStatus,
  getIntegrationValue,
  getPublicBaseUrl,
} from '../integrations.js';
import { restoreSecretsFromSupabase, syncUserToSupabase } from '../supabase.js';
import { syncUserFaceitMatches } from './matches.js';
import type { UserRecord } from '../types.js';

export const authRouter = Router();

interface OAuthStateEntry {
  codeVerifier: string;
  returnTo: string;
  expiresAt: number;
}

const faceitStateStore = new Map<string, OAuthStateEntry>();

function sanitizeReturnTo(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '/matches';
  return s.startsWith('/') && !s.startsWith('//') ? s : '/matches';
}

async function fetchSteamProfile(steamId64: string): Promise<{ username: string; avatarUrl: string | null }> {
  const apiKey = getIntegrationValue('STEAM_API_KEY');
  if (apiKey) {
    try {
      const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${encodeURIComponent(apiKey)}&steamids=${steamId64}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (res.ok) {
        const json = (await res.json()) as {
          response?: { players?: Array<{ personaname?: string; avatarfull?: string }> };
        };
        const player = json.response?.players?.[0];
        if (player?.personaname) {
          return { username: player.personaname, avatarUrl: player.avatarfull || null };
        }
      }
    } catch {
      // Fallback to XML / HTML
    }
  }

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'application/xml,text/html,*/*',
  };

  // 1. Try Steam Community XML
  try {
    const xmlRes = await fetch(`https://steamcommunity.com/profiles/${steamId64}/?xml=1`, {
      headers,
      signal: AbortSignal.timeout(7000),
    });
    if (xmlRes.ok) {
      const xml = await xmlRes.text();
      const nameMatch =
        xml.match(/<steamID><!\[CDATA\[(.*?)\]\]><\/steamID>/i) ||
        xml.match(/<steamID>([^<]+)<\/steamID>/i);
      const avatarMatch =
        xml.match(/<avatarFull><!\[CDATA\[(.*?)\]\]><\/avatarFull>/i) ||
        xml.match(/<avatarFull>([^<]+)<\/avatarFull>/i);
      if (nameMatch?.[1]) {
        return { username: nameMatch[1].trim(), avatarUrl: avatarMatch?.[1]?.trim() || null };
      }
    }
  } catch {
    // Fallback to public HTML OG tags
  }

  // 2. Fallback: parse public Steam profile HTML OpenGraph tags (works reliably from cloud IPs)
  try {
    const htmlRes = await fetch(`https://steamcommunity.com/profiles/${steamId64}`, {
      headers,
      signal: AbortSignal.timeout(7000),
    });
    if (htmlRes.ok) {
      const html = await htmlRes.text();
      const titleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
      const imgMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
      const personaMatch = html.match(/class="actual_persona_name">([^<]+)</i);
      const rawName = (personaMatch?.[1] || titleMatch?.[1] || '')
        .replace(/^Steam Community\s*::\s*/i, '')
        .trim();
      const avatarUrl = imgMatch?.[1]?.trim() || null;
      if (rawName && rawName.toLowerCase() !== 'error') {
        return { username: rawName, avatarUrl };
      }
    }
  } catch {
    // Fallback
  }

  return { username: `Steam_${steamId64.slice(-6)}`, avatarUrl: null };
}

function upsertOAuthUser(params: {
  steamId?: string | null;
  faceitNickname?: string | null;
  faceitElo?: number;
  email?: string | null;
  username: string;
  avatarUrl?: string | null;
}): UserRecord {
  const db = getDb();
  let existing: UserRecord | undefined;

  if (params.steamId) {
    existing = db.prepare('SELECT * FROM users WHERE steam_id = ?').get(params.steamId) as unknown as UserRecord | undefined;
  }
  if (!existing && params.faceitNickname) {
    existing = db
      .prepare('SELECT * FROM users WHERE faceit_nickname = ?')
      .get(params.faceitNickname) as unknown as UserRecord | undefined;
  }
  if (!existing && params.email) {
    existing = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(params.email.toLowerCase()) as unknown as UserRecord | undefined;
  }

  if (existing) {
    db.prepare(`
      UPDATE users
      SET username = ?,
          steam_id = COALESCE(?, steam_id),
          faceit_nickname = COALESCE(?, faceit_nickname),
          faceit_elo = CASE WHEN ? > 0 THEN ? ELSE faceit_elo END,
          avatar_url = COALESCE(?, avatar_url)
      WHERE id = ?
    `).run(
      params.username || existing.username,
      params.steamId || null,
      params.faceitNickname || null,
      params.faceitElo || 0,
      params.faceitElo || existing.faceit_elo,
      params.avatarUrl || null,
      existing.id
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(existing.id) as unknown as UserRecord;
    void syncUserToSupabase(updated);
    return updated;
  }

  const config = getRemoteConfig();
  const id = `usr_${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  const fallbackEmail =
    (params.email && params.email.toLowerCase()) ||
    (params.steamId ? `${params.steamId}@steam.fragpulse.local` : `${id}@faceit.fragpulse.local`);

  db.prepare(`
    INSERT INTO users (
      id, username, email, password_hash, role, steam_id, faceit_nickname,
      faceit_elo, premier_rating, avatar_color, avatar_url, coins, is_banned, created_at
    ) VALUES (?, ?, ?, ?, 'user', ?, ?, ?, 0, '#FF6B1A', ?, ?, 0, ?)
  `).run(
    id,
    params.username,
    fallbackEmail,
    hashPassword(crypto.randomBytes(24).toString('hex')),
    params.steamId || null,
    params.faceitNickname || null,
    params.faceitElo || 1000,
    params.avatarUrl || null,
    config.starter_coins,
    now
  );

  db.prepare(`
    INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
    VALUES (?, ?, ?, 'welcome_bonus', 'Starter welcome coins', ?)
  `).run(`tx_${crypto.randomUUID().slice(0, 8)}`, id, config.starter_coins, now);

  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRecord;
  void syncUserToSupabase(created);
  return created;
}

// --- Provider status ---
authRouter.get('/providers', (_req, res) => {
  res.json(getIntegrationsStatus());
});

// --- REAL Steam OpenID 2.0 ---
authRouter.get('/steam/start', (req, res) => {
  const returnTo = sanitizeReturnTo(req.query.returnTo);
  const publicUrl = getPublicBaseUrl();
  const callbackUrl = `${publicUrl}/api/auth/steam/callback?returnTo=${encodeURIComponent(returnTo)}`;

  const params = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': callbackUrl,
    'openid.realm': publicUrl,
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });

  res.redirect(`https://steamcommunity.com/openid/login?${params.toString()}`);
});

authRouter.get('/steam/callback', async (req, res) => {
  const frontendUrl = getFrontendUrl();
  const returnTo = sanitizeReturnTo(req.query.returnTo);

  try {
    const query = req.query as Record<string, string | undefined>;
    if (query['openid.mode'] !== 'id_res') {
      res.redirect(`${frontendUrl}/login?error=steam_cancelled`);
      return;
    }

    // Verify OpenID 2.0 assertion directly with Valve Steam
    const verifyParams = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (k.startsWith('openid.') && typeof v === 'string') {
        verifyParams.set(k, v);
      }
    }
    verifyParams.set('openid.mode', 'check_authentication');

    const verifyRes = await fetch('https://steamcommunity.com/openid/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: verifyParams.toString(),
      signal: AbortSignal.timeout(8000),
    });

    const verifyText = await verifyRes.text();
    if (!verifyText.includes('is_valid:true')) {
      res.redirect(`${frontendUrl}/login?error=steam_invalid_signature`);
      return;
    }

    const claimedId = query['openid.claimed_id'] || '';
    const match = claimedId.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/);
    if (!match) {
      res.redirect(`${frontendUrl}/login?error=steam_invalid_id`);
      return;
    }

    const steamId64 = match[1];
    const profile = await fetchSteamProfile(steamId64);
    const user = upsertOAuthUser({
      steamId: steamId64,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
    });

    // Automatically sync this player's FACEIT ELO, stats & recent CS2 matches in background!
    void syncUserFaceitMatches(user).catch(() => undefined);

    const token = signToken(user.id, user.role);
    res.redirect(
      `${frontendUrl}/auth/callback?token=${encodeURIComponent(token)}&provider=steam&returnTo=${encodeURIComponent(returnTo)}`
    );
  } catch {
    res.redirect(`${frontendUrl}/login?error=steam_network_error`);
  }
});

// --- REAL FACEIT OAuth2 (PKCE) ---
authRouter.get('/faceit/start', (req, res) => {
  const frontendUrl = getFrontendUrl();
  const returnTo = sanitizeReturnTo(req.query.returnTo);
  const clientId = getIntegrationValue('FACEIT_CLIENT_ID');
  const clientSecret = getIntegrationValue('FACEIT_CLIENT_SECRET');

  if (!clientId || !clientSecret) {
    res.redirect(`${frontendUrl}/login?error=faceit_not_configured`);
    return;
  }

  const state = crypto.randomBytes(20).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

  faceitStateStore.set(state, {
    codeVerifier,
    returnTo,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });

  const redirectUri = `${getPublicBaseUrl()}/api/auth/faceit/callback`;
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    redirect_popup: 'true',
  });

  res.redirect(`https://accounts.faceit.com/accounts?${params.toString()}`);
});

authRouter.get('/faceit/callback', async (req, res) => {
  const frontendUrl = getFrontendUrl();
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';

  const entry = faceitStateStore.get(state);
  faceitStateStore.delete(state);

  if (!code || !entry || entry.expiresAt < Date.now()) {
    res.redirect(`${frontendUrl}/login?error=faceit_invalid_state`);
    return;
  }

  const clientId = getIntegrationValue('FACEIT_CLIENT_ID');
  const clientSecret = getIntegrationValue('FACEIT_CLIENT_SECRET');
  if (!clientId || !clientSecret) {
    res.redirect(`${frontendUrl}/login?error=faceit_not_configured`);
    return;
  }

  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenRes = await fetch('https://api.faceit.com/auth/v1/oauth/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        code_verifier: entry.codeVerifier,
      }).toString(),
      signal: AbortSignal.timeout(8000),
    });

    if (!tokenRes.ok) {
      res.redirect(`${frontendUrl}/login?error=faceit_token_failed`);
      return;
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      res.redirect(`${frontendUrl}/login?error=faceit_token_missing`);
      return;
    }

    const userInfoRes = await fetch('https://api.faceit.com/auth/v1/resources/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      signal: AbortSignal.timeout(8000),
    });

    if (!userInfoRes.ok) {
      res.redirect(`${frontendUrl}/login?error=faceit_userinfo_failed`);
      return;
    }

    const info = (await userInfoRes.json()) as {
      guid?: string;
      nickname?: string;
      email?: string;
      picture?: string;
    };

    let faceitElo = 1000;
    let steamId: string | null = null;
    const faceitApiKey = getIntegrationValue('FACEIT_API_KEY');
    if (faceitApiKey && info.guid) {
      try {
        const pRes = await fetch(`https://open.faceit.com/data/v4/players/${encodeURIComponent(info.guid)}`, {
          headers: { Authorization: `Bearer ${faceitApiKey}` },
          signal: AbortSignal.timeout(6000),
        });
        if (pRes.ok) {
          const pData = (await pRes.json()) as {
            steam_id_64?: string;
            games?: { cs2?: { faceit_elo?: number } };
          };
          faceitElo = pData.games?.cs2?.faceit_elo || 1000;
          steamId = pData.steam_id_64 || null;
        }
      } catch {
        // Optional enrichment
      }
    }

    const user = upsertOAuthUser({
      steamId,
      faceitNickname: info.nickname || `faceit_${(info.guid || '').slice(0, 8)}`,
      faceitElo,
      email: info.email || null,
      username: info.nickname || 'FACEIT_Player',
      avatarUrl: info.picture || null,
    });

    const token = signToken(user.id, user.role);
    res.redirect(
      `${frontendUrl}/auth/callback?token=${encodeURIComponent(token)}&provider=faceit&returnTo=${encodeURIComponent(entry.returnTo)}`
    );
  } catch {
    res.redirect(`${frontendUrl}/login?error=faceit_network_error`);
  }
});

// --- Email / Password Auth ---
authRouter.post('/register', (req, res) => {
  const { username, email, password } = req.body as {
    username?: string;
    email?: string;
    password?: string;
  };

  if (!username || username.trim().length < 2) {
    res.status(400).json({ detail: 'Username must be at least 2 characters' });
    return;
  }
  if (!email || !email.includes('@')) {
    res.status(400).json({ detail: 'Valid email is required' });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ detail: 'Password must be at least 6 characters' });
    return;
  }

  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ detail: 'Email is already registered' });
    return;
  }

  const config = getRemoteConfig();
  const id = `usr_${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();
  const cleanName = username.trim();

  db.prepare(`
    INSERT INTO users (id, username, email, password_hash, role, faceit_elo, premier_rating, avatar_color, coins, is_banned, created_at)
    VALUES (?, ?, ?, ?, 'user', 1000, 0, '#FF6B1A', ?, 0, ?)
  `).run(id, cleanName, normalizedEmail, hashPassword(password), config.starter_coins, now);

  db.prepare(`
    INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
    VALUES (?, ?, ?, 'welcome_bonus', 'Starter welcome coins', ?)
  `).run(`tx_${crypto.randomUUID().slice(0, 8)}`, id, config.starter_coins, now);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRecord;
  const token = signToken(user.id, user.role);
  res.status(201).json({ token, user: toPublicUser(user) });
});

authRouter.post('/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ detail: 'Email and password are required' });
    return;
  }

  const db = getDb();
  const user = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email.trim().toLowerCase()) as unknown as UserRecord | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ detail: 'Invalid email or password' });
    return;
  }
  if (user.is_banned) {
    res.status(403).json({ detail: 'Account is suspended' });
    return;
  }

  const token = signToken(user.id, user.role);
  res.json({ token, user: toPublicUser(user) });
});

// --- Telegram Mini App Auto-Login (HMAC-SHA256 verified) ---
authRouter.post('/telegram-webapp', (req, res) => {
  const initData = String((req.body as { initData?: string }).initData || '').trim();
  const botToken = getIntegrationValue('TELEGRAM_BOT_TOKEN');
  if (!initData || !botToken) {
    res.status(400).json({ detail: 'Telegram WebApp initData or bot token missing' });
    return;
  }

  const params = new URLSearchParams(initData);
  const hash = params.get('hash') || '';
  params.delete('hash');

  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const hashBuf = Buffer.from(hash, 'hex');
  const compBuf = Buffer.from(computedHash, 'hex');
  if (hashBuf.length !== compBuf.length || !crypto.timingSafeEqual(hashBuf, compBuf)) {
    res.status(401).json({ detail: 'Invalid Telegram WebApp signature' });
    return;
  }

  let tgUser: { id?: number | string; username?: string; first_name?: string; photo_url?: string } = {};
  try {
    tgUser = JSON.parse(params.get('user') || '{}');
  } catch {
    res.status(400).json({ detail: 'Malformed Telegram user payload' });
    return;
  }
  if (!tgUser.id) {
    res.status(400).json({ detail: 'Missing Telegram user ID' });
    return;
  }

  const chatId = String(tgUser.id);
  const db = getDb();
  let user = db.prepare('SELECT * FROM users WHERE telegram_chat_id = ?').get(chatId) as unknown as UserRecord | undefined;

  if (!user) {
    const config = getRemoteConfig();
    const id = `usr_${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    const displayName = tgUser.username || tgUser.first_name || `tg_${chatId.slice(-5)}`;
    db.prepare(`
      INSERT INTO users (
        id, username, email, password_hash, role, faceit_elo, premier_rating,
        avatar_color, avatar_url, telegram_chat_id, telegram_username, preferred_lang, coins, is_banned, created_at
      ) VALUES (?, ?, ?, ?, 'user', 0, 0, '#60A5FA', ?, ?, ?, 'uz', ?, 0, ?)
    `).run(
      id,
      displayName,
      `${chatId}@telegram.csuzdemo.uz`,
      hashPassword(crypto.randomBytes(24).toString('hex')),
      tgUser.photo_url || null,
      chatId,
      tgUser.username || displayName,
      config.starter_coins,
      now
    );
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRecord;
    void syncUserToSupabase(user);
  }

  const token = signToken(user.id, user.role);
  res.json({ token, user: toPublicUser(user) });
});

// Separate FACEIT Nickname sign-in (works even without FACEIT OAuth Client ID/Secret)
authRouter.post('/faceit/nickname', async (req, res) => {
  const nickname = String((req.body as { nickname?: string }).nickname || '').trim();
  if (nickname.length < 2 || nickname.length > 32) {
    res.status(400).json({ detail: 'To‘g‘ri FACEIT nikneymingizni kiriting.' });
    return;
  }

  let apiKey = getIntegrationValue('FACEIT_API_KEY');
  if (!apiKey) {
    await restoreSecretsFromSupabase();
    apiKey = getIntegrationValue('FACEIT_API_KEY');
  }
  if (!apiKey) {
    res.status(503).json({ detail: 'FACEIT xizmati hozircha sozlanmoqda.' });
    return;
  }

  try {
    const pRes = await fetch(
      `https://open.faceit.com/data/v4/players?nickname=${encodeURIComponent(nickname)}`,
      { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(8000) }
    );
    if (!pRes.ok) {
      res.status(404).json({ detail: `"${nickname}" nomli FACEIT o‘yinchisi topilmadi.` });
      return;
    }
    const player = (await pRes.json()) as {
      nickname: string;
      avatar?: string;
      steam_id_64?: string;
      games?: { cs2?: { faceit_elo?: number; game_player_id?: string } };
    };

    const user = upsertOAuthUser({
      steamId: player.steam_id_64 || player.games?.cs2?.game_player_id || null,
      faceitNickname: player.nickname,
      faceitElo: player.games?.cs2?.faceit_elo || 0,
      username: player.nickname,
      avatarUrl: player.avatar || null,
    });

    void syncUserFaceitMatches(user).catch(() => undefined);
    const token = signToken(user.id, user.role);
    res.json({ token, user: toPublicUser(user) });
  } catch {
    res.status(502).json({ detail: 'FACEIT serveriga ulanib bo‘lmadi.' });
  }
});

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ detail: 'Unauthorized' });
    return;
  }
  let user = req.user;
  // Auto-refresh Steam real nickname & avatar if still using fallback name or missing avatar
  if (user.steam_id && (user.username.startsWith('Steam_') || !user.avatar_url)) {
    const fresh = await fetchSteamProfile(user.steam_id);
    if (!fresh.username.startsWith('Steam_') || fresh.avatarUrl) {
      const db = getDb();
      db.prepare('UPDATE users SET username = ?, avatar_url = COALESCE(?, avatar_url) WHERE id = ?').run(
        fresh.username,
        fresh.avatarUrl,
        user.id
      );
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as UserRecord;
    }
  }
  res.json({ user: toPublicUser(user) });
});
