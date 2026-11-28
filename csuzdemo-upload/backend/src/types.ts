export type UserRole = 'user' | 'partner' | 'admin';

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  role: UserRole;
  steam_id: string | null;
  faceit_nickname: string | null;
  faceit_elo: number;
  premier_rating: number;
  avatar_color: string;
  avatar_url: string | null;
  telegram_chat_id: string | null;
  telegram_username: string | null;
  preferred_lang: 'uz' | 'ru' | 'en';
  faceit_stats_json?: string | null;
  coins: number;
  is_banned: number;
  last_daily_claim: string | null;
  created_at: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  steam_id: string | null;
  faceit_nickname: string | null;
  faceit_elo: number;
  premier_rating: number;
  avatar_color: string;
  avatar_url: string | null;
  telegram_chat_id: string | null;
  telegram_username: string | null;
  preferred_lang: 'uz' | 'ru' | 'en';
  faceit_stats_json?: string | null;
  coins: number;
  is_banned: boolean;
  last_daily_claim: string | null;
  created_at: string;
}

export interface ScoreboardPlayer {
  id: string;
  name: string;
  team: 'CT' | 'T';
  avatar_color: string;
  kills: number;
  deaths: number;
  assists: number;
  adr: number;
  hs_pct: number;
  kast_pct: number;
  rating: number;
  impact: number;
  opening_kills: number;
  opening_deaths: number;
  clutches_won: number;
  utility_damage: number;
  is_me?: boolean;
}

export interface RoundSummary {
  round: number;
  winner: 'CT' | 'T';
  reason: 'elimination' | 'bomb_exploded' | 'bomb_defused' | 'time';
  mvp: string;
  score_ct: number;
  score_t: number;
  highlight_tag?: 'ace' | '4k' | '3k' | 'clutch' | 'ninja' | null;
}

export interface KillFeedItem {
  round: number;
  time_sec: number;
  killer: string;
  killer_team: 'CT' | 'T';
  victim: string;
  victim_team: 'CT' | 'T';
  weapon: string;
  headshot: boolean;
  wallbang: boolean;
  through_smoke: boolean;
  noscope: boolean;
  distance_m: number;
  x: number;
  y: number;
  victim_x: number;
  victim_y: number;
}

export interface MetricItem {
  key: string;
  label: string;
  category: 'general' | 'duels' | 'shooting' | 'reaction' | 'multikills' | 'utility' | 'clutches' | 'special';
  value: string;
  benchmark: string;
  percentile: number;
  delta: string;
  positive: boolean;
}

export interface HighlightItem {
  id: string;
  round: number;
  type: 'ace' | '4k' | '3k' | 'clutch' | 'ninja' | 'spray_transfer';
  title: string;
  weapon: string;
  kills: number;
  duration_sec: number;
  tick_start: number;
  tick_end: number;
  coin_cost: number;
}

export interface MatchRecord {
  id: string;
  user_id: string;
  map_name: string;
  source: 'FACEIT' | 'Premier' | 'Upload';
  score_my: number;
  score_opp: number;
  result: 'win' | 'loss' | 'draw';
  duration_min: number;
  played_at: string;
  my_kills: number;
  my_deaths: number;
  my_assists: number;
  my_adr: number;
  my_hs_pct: number;
  my_kast_pct: number;
  my_rating: number;
  demo_filename: string | null;
  demo_size_mb: number;
  scoreboard_json: string;
  rounds_json: string;
  kills_json: string;
  metrics_json: string;
  highlights_json: string;
}

export type RenderMode = 'single_highlight' | 'compilation' | 'montage' | 'full_round' | 'full_game';

export interface RenderOptions {
  mode: RenderMode;
  quality: '720p' | '1080p' | '2k';
  fps: 60 | 120 | 240;
  aspect: 'horizontal' | 'vertical';
  hud: 'player' | 'demo' | 'none';
  xray: boolean;
  voice_chat: boolean;
  slow_mo: boolean;
  include_deaths: boolean;
  camera_shake: boolean;
  keycap_overlay: boolean;
  remove_watermark: boolean;
  telegram_delivery: boolean;
  music_track: string;
  skybox: string;
}

export interface RenderJobRecord {
  id: string;
  user_id: string;
  username: string;
  match_id: string;
  map_name: string;
  highlight_id: string | null;
  title: string;
  highlight_type: string;
  mode: RenderMode;
  options_json: string;
  coin_cost: number;
  status: 'queued' | 'rendering' | 'completed' | 'failed';
  progress: number;
  likes: number;
  views: number;
  is_public: number;
  created_at: string;
  completed_at: string | null;
}

export interface RemoteConfig {
  revision: number;
  starter_coins: number;
  daily_free_coins: number;
  uzs_per_coin: number;
  min_topup_coins: number;
  max_topup_coins: number;
  costs: {
    single_highlight: number;
    compilation: number;
    montage: number;
    full_round: number;
    full_game_per_round: number;
    include_deaths: number;
    quality_2k: number;
    fps_240: number;
    remove_watermark: number;
    telegram_delivery: number;
  };
  features: {
    steam_auth_enabled: boolean;
    faceit_auth_enabled: boolean;
    replay_2d_enabled: boolean;
    public_feed_enabled: boolean;
    maintenance_mode: boolean;
  };
}

export interface RenderHostRecord {
  id: string;
  name: string;
  type: 'render_node' | 'cs2_server' | 'demo_storage' | 'faceit_bridge';
  endpoint: string;
  region: string;
  status: 'online' | 'idle' | 'offline';
  gpu_model: string;
  active_jobs: number;
  max_jobs: number;
  last_heartbeat: string;
}

export interface PromoCodeRecord {
  code: string;
  partner_name: string;
  bonus_coins: number;
  uses_count: number;
  max_uses: number;
  is_active: number;
  created_at: string;
}
