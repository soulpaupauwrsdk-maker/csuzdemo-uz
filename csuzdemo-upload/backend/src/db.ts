import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { RemoteConfig } from './types.js';

let dbInstance: DatabaseSync | null = null;

export const DEFAULT_REMOTE_CONFIG: RemoteConfig = {
  revision: 1,
  starter_coins: 20,
  daily_free_coins: 3,
  uzs_per_coin: 18000,
  min_topup_coins: 20,
  max_topup_coins: 10000,
  costs: {
    single_highlight: 2,
    compilation: 3,
    montage: 2,
    full_round: 6,
    full_game_per_round: 4,
    include_deaths: 1,
    quality_2k: 2,
    fps_240: 2,
    remove_watermark: 1,
    telegram_delivery: 1,
  },
  features: {
    steam_auth_enabled: true,
    faceit_auth_enabled: true,
    replay_2d_enabled: true,
    public_feed_enabled: true,
    maintenance_mode: false,
  },
};

export function initDb(customDbPath?: string): DatabaseSync {
  const dbPath = customDbPath || path.resolve(process.cwd(), 'data', 'fragpulse.db');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      steam_id TEXT,
      faceit_nickname TEXT,
      faceit_elo INTEGER NOT NULL DEFAULT 1450,
      premier_rating INTEGER NOT NULL DEFAULT 14800,
      avatar_color TEXT NOT NULL DEFAULT '#FF6B1A',
      avatar_url TEXT,
      telegram_chat_id TEXT,
      telegram_username TEXT,
      preferred_lang TEXT NOT NULL DEFAULT 'uz',
      faceit_stats_json TEXT,
      coins INTEGER NOT NULL DEFAULT 20,
      is_banned INTEGER NOT NULL DEFAULT 0,
      last_daily_claim TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      map_name TEXT NOT NULL,
      source TEXT NOT NULL,
      score_my INTEGER NOT NULL,
      score_opp INTEGER NOT NULL,
      result TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      played_at TEXT NOT NULL,
      my_kills INTEGER NOT NULL,
      my_deaths INTEGER NOT NULL,
      my_assists INTEGER NOT NULL,
      my_adr INTEGER NOT NULL,
      my_hs_pct INTEGER NOT NULL,
      my_kast_pct INTEGER NOT NULL,
      my_rating REAL NOT NULL,
      demo_filename TEXT,
      demo_size_mb REAL NOT NULL DEFAULT 0,
      scoreboard_json TEXT NOT NULL,
      rounds_json TEXT NOT NULL,
      kills_json TEXT NOT NULL,
      metrics_json TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS render_jobs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      username TEXT NOT NULL,
      match_id TEXT NOT NULL,
      map_name TEXT NOT NULL,
      highlight_id TEXT,
      title TEXT NOT NULL,
      highlight_type TEXT NOT NULL,
      mode TEXT NOT NULL,
      options_json TEXT NOT NULL,
      coin_cost INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      progress INTEGER NOT NULL DEFAULT 0,
      likes INTEGER NOT NULL DEFAULT 0,
      views INTEGER NOT NULL DEFAULT 0,
      is_public INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      completed_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coin_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS remote_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      config_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS render_hosts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      region TEXT NOT NULL,
      status TEXT NOT NULL,
      gpu_model TEXT NOT NULL,
      active_jobs INTEGER NOT NULL DEFAULT 0,
      max_jobs INTEGER NOT NULL DEFAULT 4,
      last_heartbeat TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promo_codes (
      code TEXT PRIMARY KEY,
      partner_name TEXT NOT NULL,
      bonus_coins INTEGER NOT NULL,
      uses_count INTEGER NOT NULL DEFAULT 0,
      max_uses INTEGER NOT NULL DEFAULT 500,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promo_redemptions (
      user_id TEXT NOT NULL,
      code TEXT NOT NULL,
      redeemed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, code)
    );

    CREATE TABLE IF NOT EXISTS app_secrets (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS discovered_matches (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      external_id TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'FACEIT',
      map_name TEXT NOT NULL,
      score_my INTEGER NOT NULL DEFAULT 0,
      score_opp INTEGER NOT NULL DEFAULT 0,
      result TEXT NOT NULL DEFAULT 'loss',
      played_at TEXT NOT NULL,
      room_url TEXT,
      demo_url TEXT,
      my_kills INTEGER,
      my_deaths INTEGER,
      my_assists INTEGER,
      my_adr INTEGER,
      highlights_teaser_json TEXT,
      is_imported INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Safe migrations for existing local databases
  for (const colSql of [
    'ALTER TABLE users ADD COLUMN avatar_url TEXT',
    'ALTER TABLE users ADD COLUMN telegram_chat_id TEXT',
    'ALTER TABLE users ADD COLUMN telegram_username TEXT',
    "ALTER TABLE users ADD COLUMN preferred_lang TEXT NOT NULL DEFAULT 'uz'",
    'ALTER TABLE users ADD COLUMN faceit_stats_json TEXT',
    'ALTER TABLE discovered_matches ADD COLUMN my_kills INTEGER',
    'ALTER TABLE discovered_matches ADD COLUMN my_deaths INTEGER',
    'ALTER TABLE discovered_matches ADD COLUMN my_assists INTEGER',
    'ALTER TABLE discovered_matches ADD COLUMN my_adr INTEGER',
    'ALTER TABLE discovered_matches ADD COLUMN highlights_teaser_json TEXT',
  ]) {
    try {
      db.exec(colSql);
    } catch {
      // Column already exists
    }
  }

  dbInstance = db;
  return db;
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    return initDb();
  }
  return dbInstance;
}

export function getRemoteConfig(): RemoteConfig {
  const db = getDb();
  const row = db.prepare('SELECT config_json FROM remote_config WHERE id = 1').get() as
    | { config_json: string }
    | undefined;
  if (!row) {
    db.prepare('INSERT INTO remote_config (id, config_json, updated_at) VALUES (1, ?, ?)').run(
      JSON.stringify(DEFAULT_REMOTE_CONFIG),
      new Date().toISOString()
    );
    return DEFAULT_REMOTE_CONFIG;
  }
  return JSON.parse(row.config_json) as RemoteConfig;
}

export function saveRemoteConfig(next: RemoteConfig): RemoteConfig {
  const db = getDb();
  const updated: RemoteConfig = { ...next, revision: next.revision + 1 };
  db.prepare(
    'INSERT INTO remote_config (id, config_json, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at'
  ).run(JSON.stringify(updated), new Date().toISOString());
  return updated;
}
