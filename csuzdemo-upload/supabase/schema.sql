-- =============================================================================
-- CSUZDEMO (csuzdemo.uz) — Supabase PostgreSQL + Storage Schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  steam_id TEXT UNIQUE,
  faceit_nickname TEXT,
  faceit_elo INTEGER NOT NULL DEFAULT 1000,
  premier_rating INTEGER NOT NULL DEFAULT 0,
  avatar_color TEXT NOT NULL DEFAULT '#FF6B1A',
  avatar_url TEXT,
  coins INTEGER NOT NULL DEFAULT 20,
  is_banned BOOLEAN NOT NULL DEFAULT FALSE,
  last_daily_claim TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.matches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  map_name TEXT NOT NULL,
  source TEXT NOT NULL,
  score_my INTEGER NOT NULL,
  score_opp INTEGER NOT NULL,
  result TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  my_kills INTEGER NOT NULL,
  my_deaths INTEGER NOT NULL,
  my_assists INTEGER NOT NULL,
  my_adr INTEGER NOT NULL,
  my_hs_pct INTEGER NOT NULL,
  my_kast_pct INTEGER NOT NULL,
  my_rating REAL NOT NULL,
  demo_filename TEXT,
  demo_size_mb REAL NOT NULL DEFAULT 0,
  scoreboard_json JSONB NOT NULL,
  rounds_json JSONB NOT NULL,
  kills_json JSONB NOT NULL,
  metrics_json JSONB NOT NULL,
  highlights_json JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS public.render_jobs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  match_id TEXT NOT NULL,
  map_name TEXT NOT NULL,
  highlight_id TEXT,
  title TEXT NOT NULL,
  highlight_type TEXT NOT NULL,
  mode TEXT NOT NULL,
  options_json JSONB NOT NULL,
  coin_cost INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  progress INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.coin_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.remote_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  config_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.render_hosts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  region TEXT NOT NULL,
  status TEXT NOT NULL,
  gpu_model TEXT NOT NULL,
  active_jobs INTEGER NOT NULL DEFAULT 0,
  max_jobs INTEGER NOT NULL DEFAULT 4,
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.promo_codes (
  code TEXT PRIMARY KEY,
  partner_name TEXT NOT NULL,
  bonus_coins INTEGER NOT NULL,
  uses_count INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 500,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.promo_redemptions (
  user_id TEXT NOT NULL,
  code TEXT NOT NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, code)
);

-- Storage bucket for .dem files & rendered MP4 clips
INSERT INTO storage.buckets (id, name, public)
VALUES ('demos', 'demos', false), ('clips', 'clips', true)
ON CONFLICT (id) DO NOTHING;
