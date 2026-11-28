import fs from 'node:fs';
import { getDb } from './db.js';
import type { UserRecord } from './types.js';

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  return { url, serviceKey, anonKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceKey } = getSupabaseConfig();
  return Boolean(url && serviceKey);
}

export async function checkSupabaseConnection(): Promise<{
  configured: boolean;
  reachable: boolean;
  buckets_ready: boolean;
  url?: string;
}> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) {
    return { configured: false, reachable: false, buckets_ready: false };
  }

  try {
    const res = await fetch(`${url}/storage/v1/bucket`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return { configured: true, reachable: true, buckets_ready: false, url };
    }
    const buckets = (await res.json()) as Array<{ id: string }>;
    const hasDemos = buckets.some((b) => b.id === 'demos');
    return { configured: true, reachable: true, buckets_ready: hasDemos, url };
  } catch {
    return { configured: true, reachable: false, buckets_ready: false, url };
  }
}

export async function ensureSupabaseBuckets(): Promise<void> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return;

  for (const bucket of [
    { id: 'demos', name: 'demos', public: false },
    { id: 'clips', name: 'clips', public: true },
  ]) {
    try {
      await fetch(`${url}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bucket),
        signal: AbortSignal.timeout(6000),
      });
    } catch {
      // Bucket may already exist
    }
  }
}

export async function uploadDemoToSupabase(filePath: string, objectName: string): Promise<string | null> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return null;

  try {
    const buffer = fs.readFileSync(filePath);
    const res = await fetch(`${url}/storage/v1/object/demos/${encodeURIComponent(objectName)}`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/octet-stream',
        'x-upsert': 'true',
      },
      body: buffer,
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return null;
    return `${url}/storage/v1/object/demos/${encodeURIComponent(objectName)}`;
  } catch {
    return null;
  }
}

export async function syncUserToSupabase(user: UserRecord): Promise<void> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return;

  try {
    await fetch(`${url}/rest/v1/users?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: user.id,
        username: user.username,
        email: user.email,
        password_hash: user.password_hash,
        role: user.role,
        steam_id: user.steam_id,
        faceit_nickname: user.faceit_nickname,
        faceit_elo: user.faceit_elo,
        premier_rating: user.premier_rating,
        avatar_color: user.avatar_color,
        avatar_url: user.avatar_url,
        telegram_chat_id: user.telegram_chat_id,
        telegram_username: user.telegram_username,
        preferred_lang: user.preferred_lang || 'uz',
        coins: user.coins,
        is_banned: Boolean(user.is_banned),
        last_daily_claim: user.last_daily_claim,
        created_at: user.created_at,
      }),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    // Non-blocking cloud backup
  }
}

export async function restoreUsersFromSupabase(): Promise<number> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return 0;

  try {
    const res = await fetch(`${url}/rest/v1/users?select=*&limit=500`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return 0;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const db = getDb();
    let count = 0;

    for (const r of rows) {
      db.prepare(`
        INSERT INTO users (
          id, username, email, password_hash, role, steam_id, faceit_nickname,
          faceit_elo, premier_rating, avatar_color, avatar_url, telegram_chat_id,
          telegram_username, preferred_lang, coins, is_banned, last_daily_claim, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          username = excluded.username,
          steam_id = COALESCE(excluded.steam_id, steam_id),
          faceit_nickname = COALESCE(excluded.faceit_nickname, faceit_nickname),
          faceit_elo = CASE WHEN excluded.faceit_elo > 0 THEN excluded.faceit_elo ELSE faceit_elo END,
          avatar_url = COALESCE(excluded.avatar_url, avatar_url),
          telegram_chat_id = COALESCE(excluded.telegram_chat_id, telegram_chat_id),
          telegram_username = COALESCE(excluded.telegram_username, telegram_username),
          preferred_lang = excluded.preferred_lang,
          coins = excluded.coins
      `).run(
        String(r.id),
        String(r.username),
        String(r.email),
        String(r.password_hash),
        String(r.role || 'user'),
        r.steam_id ? String(r.steam_id) : null,
        r.faceit_nickname ? String(r.faceit_nickname) : null,
        Number(r.faceit_elo || 0),
        Number(r.premier_rating || 0),
        String(r.avatar_color || '#60A5FA'),
        r.avatar_url ? String(r.avatar_url) : null,
        r.telegram_chat_id ? String(r.telegram_chat_id) : null,
        r.telegram_username ? String(r.telegram_username) : null,
        String(r.preferred_lang || 'uz'),
        Number(r.coins ?? 20),
        r.is_banned ? 1 : 0,
        r.last_daily_claim ? String(r.last_daily_claim) : null,
        String(r.created_at || new Date().toISOString())
      );
      count++;
    }
    return count;
  } catch {
    return 0;
  }
}

export async function syncSecretsToSupabase(secrets: Record<string, string>): Promise<void> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return;
  try {
    // Always merge with existing Supabase secrets so a partial write can NEVER wipe another key
    let existing: Record<string, string> = {};
    const getRes = await fetch(`${url}/rest/v1/remote_config?id=eq.1&select=config_json`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      signal: AbortSignal.timeout(6000),
    });
    if (getRes.ok) {
      const rows = (await getRes.json()) as Array<{ config_json?: { _secrets?: Record<string, string> } }>;
      if (rows[0]?.config_json?._secrets && typeof rows[0].config_json._secrets === 'object') {
        existing = rows[0].config_json._secrets;
      }
    }
    const merged = { ...existing, ...secrets };
    await fetch(`${url}/rest/v1/remote_config?on_conflict=id`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: 1,
        config_json: { _secrets: merged },
        updated_at: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    // Non-blocking
  }
}

export async function restoreSecretsFromSupabase(): Promise<void> {
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return;
  try {
    const res = await fetch(`${url}/rest/v1/remote_config?id=eq.1&select=config_json`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return;
    const rows = (await res.json()) as Array<{ config_json?: { _secrets?: Record<string, string> } }>;
    const secrets = rows[0]?.config_json?._secrets;
    if (!secrets) return;
    const db = getDb();
    const now = new Date().toISOString();
    for (const [k, v] of Object.entries(secrets)) {
      if (typeof v === 'string' && v.trim()) {
        db.prepare(
          'INSERT INTO app_secrets (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
        ).run(k, v.trim(), now);
      }
    }
  } catch {
    // Non-blocking
  }
}
