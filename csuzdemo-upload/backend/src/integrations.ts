import { getDb } from './db.js';
import { syncSecretsToSupabase } from './supabase.js';

export type IntegrationKey =
  | 'STEAM_API_KEY'
  | 'FACEIT_CLIENT_ID'
  | 'FACEIT_CLIENT_SECRET'
  | 'FACEIT_API_KEY'
  | 'TELEGRAM_BOT_TOKEN'
  | 'TELEGRAM_BOT_USERNAME'
  | 'APP_PUBLIC_URL'
  | 'FRONTEND_URL';

export function getIntegrationValue(key: IntegrationKey): string {
  const fromEnv = (process.env[key] || '').trim();
  if (fromEnv) return fromEnv;
  try {
    const db = getDb();
    const row = db.prepare('SELECT value FROM app_secrets WHERE key = ?').get(key) as
      | { value: string }
      | undefined;
    return (row?.value || '').trim();
  } catch {
    return '';
  }
}

export function setIntegrationValue(key: IntegrationKey, value: string): void {
  const db = getDb();
  const clean = value.trim();
  if (!clean) {
    db.prepare('DELETE FROM app_secrets WHERE key = ?').run(key);
    return;
  }
  db.prepare(
    'INSERT INTO app_secrets (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
  ).run(key, clean, new Date().toISOString());

  // Mirror all saved secrets to Supabase so Render redeploys never lose FACEIT_API_KEY
  const allRows = db.prepare('SELECT key, value FROM app_secrets').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const r of allRows) map[r.key] = r.value;
  void syncSecretsToSupabase(map);
}

export function getPublicBaseUrl(): string {
  return (getIntegrationValue('APP_PUBLIC_URL') || 'http://localhost:5173').replace(/\/+$/, '');
}

export function getFrontendUrl(): string {
  return (getIntegrationValue('FRONTEND_URL') || 'http://localhost:5173').replace(/\/+$/, '');
}

export function getIntegrationsStatus() {
  const publicUrl = getPublicBaseUrl();
  const faceitClientId = getIntegrationValue('FACEIT_CLIENT_ID');
  const faceitClientSecret = getIntegrationValue('FACEIT_CLIENT_SECRET');
  const faceitApiKey = getIntegrationValue('FACEIT_API_KEY');
  const steamApiKey = getIntegrationValue('STEAM_API_KEY');
  const telegramToken = getIntegrationValue('TELEGRAM_BOT_TOKEN');
  const telegramUsername = getIntegrationValue('TELEGRAM_BOT_USERNAME');

  return {
    steam: {
      enabled: true,
      mode: 'live_openid' as const,
      api_key_configured: Boolean(steamApiKey),
      callback_url: `${publicUrl}/api/auth/steam/callback`,
    },
    faceit: {
      enabled: true,
      mode: faceitClientId && faceitClientSecret ? ('live_oauth' as const) : ('needs_credentials' as const),
      oauth_configured: Boolean(faceitClientId && faceitClientSecret),
      api_key_configured: Boolean(faceitApiKey),
      callback_url: `${publicUrl}/api/auth/faceit/callback`,
    },
    telegram: {
      enabled: Boolean(telegramToken),
      bot_configured: Boolean(telegramToken),
      bot_username: telegramUsername || '',
    },
  };
}
