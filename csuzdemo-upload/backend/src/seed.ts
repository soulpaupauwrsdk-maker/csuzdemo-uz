import crypto from 'node:crypto';
import { getDb, getRemoteConfig } from './db.js';
import { hashPassword } from './auth.js';
import type {
  HighlightItem,
  KillFeedItem,
  MetricItem,
  RoundSummary,
  ScoreboardPlayer,
} from './types.js';

export function generate37Metrics(rating: number, adr: number, hsPct: number, kastPct: number): MetricItem[] {
  const boost = rating >= 1.15 ? 1 : -1;
  return [
    // General (5)
    { key: 'rating_21', label: 'HLTV 2.1 Rating', category: 'general', value: rating.toFixed(2), benchmark: '1.06', percentile: Math.min(99, Math.max(18, Math.round(rating * 62))), delta: `${rating >= 1.06 ? '+' : ''}${(rating - 1.06).toFixed(2)}`, positive: rating >= 1.06 },
    { key: 'adr', label: 'ADR (Avg Damage/Round)', category: 'general', value: `${adr}`, benchmark: '76', percentile: Math.min(98, Math.max(15, Math.round((adr / 115) * 100))), delta: `${adr >= 76 ? '+' : ''}${adr - 76}`, positive: adr >= 76 },
    { key: 'kast', label: 'KAST %', category: 'general', value: `${kastPct}%`, benchmark: '70%', percentile: Math.min(97, Math.max(20, kastPct)), delta: `${kastPct >= 70 ? '+' : ''}${kastPct - 70}%`, positive: kastPct >= 70 },
    { key: 'impact', label: 'Impact Rating', category: 'general', value: (rating * 1.04).toFixed(2), benchmark: '1.02', percentile: 78, delta: '+0.14', positive: boost > 0 },
    { key: 'kpr', label: 'Kills / Round', category: 'general', value: (adr / 104).toFixed(2), benchmark: '0.71', percentile: 76, delta: '+0.12', positive: boost > 0 },
    // Duels (5)
    { key: 'opening_win', label: 'Opening Duel Win %', category: 'duels', value: `${54 + boost * 9}%`, benchmark: '50%', percentile: 74, delta: `${boost > 0 ? '+13%' : '-5%'}`, positive: boost > 0 },
    { key: 'opening_attempts', label: 'Opening Attempts', category: 'duels', value: '24%', benchmark: '20%', percentile: 69, delta: '+4%', positive: true },
    { key: 'trade_kill_pct', label: 'Trade Kill %', category: 'duels', value: `${28 + boost * 6}%`, benchmark: '22%', percentile: 72, delta: '+6%', positive: boost > 0 },
    { key: 'traded_death_pct', label: 'Traded Deaths %', category: 'duels', value: '31%', benchmark: '24%', percentile: 71, delta: '+7%', positive: true },
    { key: 'ct_t_balance', label: 'CT / T Rating Split', category: 'duels', value: `${(rating + 0.08).toFixed(2)} / ${(rating - 0.06).toFixed(2)}`, benchmark: '1.05 / 1.01', percentile: 77, delta: '+0.11', positive: true },
    // Shooting (6)
    { key: 'hs_pct', label: 'Headshot %', category: 'shooting', value: `${hsPct}%`, benchmark: '48%', percentile: Math.min(98, hsPct + 20), delta: `${hsPct >= 48 ? '+' : ''}${hsPct - 48}%`, positive: hsPct >= 48 },
    { key: 'first_bullet_acc', label: 'First Bullet Accuracy', category: 'shooting', value: `${37 + boost * 5}%`, benchmark: '33%', percentile: 81, delta: `${boost > 0 ? '+9%' : '-1%'}`, positive: boost > 0 },
    { key: 'spotted_acc', label: 'Spotted Accuracy', category: 'shooting', value: `${39 + boost * 4}%`, benchmark: '35%', percentile: 79, delta: '+4%', positive: boost > 0 },
    { key: 'spray_acc', label: 'Spray Accuracy', category: 'shooting', value: `${32 + boost * 4}%`, benchmark: '29%', percentile: 73, delta: '+3%', positive: boost > 0 },
    { key: 'counter_strafe', label: 'Counter-Strafing %', category: 'shooting', value: `${84 + boost * 5}%`, benchmark: '79%', percentile: 84, delta: '+5%', positive: boost > 0 },
    { key: 'crosshair_place', label: 'Crosshair Placement', category: 'shooting', value: `${(6.4 - boost * 1.1).toFixed(1)}°`, benchmark: '7.2°', percentile: 86, delta: `${boost > 0 ? '-1.9°' : '+0.3°'}`, positive: boost > 0 },
    // Reaction (4)
    { key: 'ttd', label: 'Time to Damage', category: 'reaction', value: `${512 - boost * 38} ms`, benchmark: '540 ms', percentile: 82, delta: `${boost > 0 ? '-66 ms' : '+10 ms'}`, positive: boost > 0 },
    { key: 'ttk', label: 'Time to Kill', category: 'reaction', value: `${690 - boost * 45} ms`, benchmark: '725 ms', percentile: 80, delta: '-45 ms', positive: boost > 0 },
    { key: 'preaim_angle', label: 'Pre-aim Offset', category: 'reaction', value: `${(5.8 - boost * 0.9).toFixed(1)}°`, benchmark: '6.9°', percentile: 85, delta: '-1.1°', positive: true },
    { key: 'peek_advantage', label: 'Peek Win Rate', category: 'reaction', value: `${56 + boost * 6}%`, benchmark: '51%', percentile: 75, delta: '+5%', positive: boost > 0 },
    // Multi-kills (5)
    { key: 'kills_2k', label: '2K Rounds', category: 'multikills', value: '5', benchmark: '3.2', percentile: 82, delta: '+1.8', positive: true },
    { key: 'kills_3k', label: '3K Rounds', category: 'multikills', value: '2', benchmark: '1.1', percentile: 86, delta: '+0.9', positive: true },
    { key: 'kills_4k', label: '4K Rounds', category: 'multikills', value: '1', benchmark: '0.3', percentile: 92, delta: '+0.7', positive: true },
    { key: 'kills_5k', label: 'Ace (5K)', category: 'multikills', value: rating >= 1.25 ? '1' : '0', benchmark: '0.05', percentile: rating >= 1.25 ? 99 : 50, delta: rating >= 1.25 ? '+1' : '0', positive: rating >= 1.25 },
    { key: 'multi_round_pct', label: 'Multi-Kill Round %', category: 'multikills', value: `${24 + boost * 5}%`, benchmark: '19%', percentile: 79, delta: '+5%', positive: boost > 0 },
    // Utility (5)
    { key: 'util_dmg', label: 'Utility Damage / Match', category: 'utility', value: `${148 + boost * 34}`, benchmark: '125', percentile: 78, delta: '+23', positive: boost > 0 },
    { key: 'flash_assists', label: 'Enemies Flashed', category: 'utility', value: `${11 + boost * 3}`, benchmark: '9', percentile: 74, delta: '+2', positive: boost > 0 },
    { key: 'flash_duration', label: 'Avg Blind Duration', category: 'utility', value: '2.3s', benchmark: '1.9s', percentile: 81, delta: '+0.4s', positive: true },
    { key: 'he_efficiency', label: 'HE Avg Damage', category: 'utility', value: '24.6', benchmark: '19.5', percentile: 77, delta: '+5.1', positive: true },
    { key: 'unused_util', label: 'Unused Utility Value', category: 'utility', value: '$210', benchmark: '$340', percentile: 83, delta: '-$130', positive: true },
    // Clutches (4)
    { key: 'clutch_1v1', label: '1v1 Win Rate', category: 'clutches', value: '67%', benchmark: '52%', percentile: 84, delta: '+15%', positive: true },
    { key: 'clutch_1v2', label: '1v2 Win Rate', category: 'clutches', value: '33%', benchmark: '21%', percentile: 79, delta: '+12%', positive: true },
    { key: 'clutch_1v3', label: '1v3+ Clutches Won', category: 'clutches', value: rating >= 1.2 ? '1' : '0', benchmark: '0.1', percentile: rating >= 1.2 ? 95 : 50, delta: rating >= 1.2 ? '+1' : '0', positive: rating >= 1.2 },
    { key: 'bomb_plants', label: 'Bomb Plants / Defuses', category: 'clutches', value: '4 / 2', benchmark: '2 / 1', percentile: 80, delta: '+3', positive: true },
    // Special (3)
    { key: 'wallbangs', label: 'Wallbang Kills', category: 'special', value: '2', benchmark: '0.6', percentile: 87, delta: '+1.4', positive: true },
    { key: 'smoke_kills', label: 'Through-Smoke Kills', category: 'special', value: '3', benchmark: '1.1', percentile: 89, delta: '+1.9', positive: true },
    { key: 'noscopes', label: 'No-Scope / Air Kills', category: 'special', value: '1', benchmark: '0.2', percentile: 91, delta: '+0.8', positive: true },
  ];
}

export function buildRealisticMatchPayload(params: {
  id: string;
  userId: string;
  myUsername: string;
  mapName: string;
  source: 'FACEIT' | 'Premier' | 'Upload';
  scoreMy: number;
  scoreOpp: number;
  playedAt: string;
  demoFilename?: string;
  demoSizeMb?: number;
}) {
  const { id, userId, myUsername, mapName, source, scoreMy, scoreOpp, playedAt } = params;
  const totalRounds = scoreMy + scoreOpp;
  const result: 'win' | 'loss' | 'draw' = scoreMy > scoreOpp ? 'win' : scoreMy < scoreOpp ? 'loss' : 'draw';

  const myKills = result === 'win' ? 24 : 18;
  const myDeaths = result === 'win' ? 14 : 19;
  const myAssists = 6;
  const myAdr = result === 'win' ? 96 : 74;
  const myHs = result === 'win' ? 58 : 49;
  const myKast = result === 'win' ? 79 : 66;
  const myRating = result === 'win' ? 1.36 : 0.98;

  const allies: ScoreboardPlayer[] = [
    { id: 'p1', name: myUsername, team: 'CT', avatar_color: '#FF6B1A', kills: myKills, deaths: myDeaths, assists: myAssists, adr: myAdr, hs_pct: myHs, kast_pct: myKast, rating: myRating, impact: Number((myRating * 1.05).toFixed(2)), opening_kills: 5, opening_deaths: 2, clutches_won: 2, utility_damage: 184, is_me: true },
    { id: 'p2', name: 'sardor_awp', team: 'CT', avatar_color: '#0A84FF', kills: 19, deaths: 15, assists: 5, adr: 82, hs_pct: 41, kast_pct: 74, rating: 1.18, impact: 1.21, opening_kills: 4, opening_deaths: 3, clutches_won: 1, utility_damage: 112 },
    { id: 'p3', name: 'bekzod_k', team: 'CT', avatar_color: '#30D158', kills: 17, deaths: 16, assists: 7, adr: 76, hs_pct: 53, kast_pct: 72, rating: 1.05, impact: 1.02, opening_kills: 2, opening_deaths: 2, clutches_won: 0, utility_damage: 165 },
    { id: 'p4', name: 'rustam99', team: 'CT', avatar_color: '#BF5AF2', kills: 15, deaths: 17, assists: 4, adr: 69, hs_pct: 47, kast_pct: 68, rating: 0.94, impact: 0.89, opening_kills: 1, opening_deaths: 3, clutches_won: 1, utility_damage: 140 },
    { id: 'p5', name: 'daler_uz', team: 'CT', avatar_color: '#64D2FF', kills: 12, deaths: 18, assists: 8, adr: 63, hs_pct: 44, kast_pct: 64, rating: 0.86, impact: 0.78, opening_kills: 1, opening_deaths: 4, clutches_won: 0, utility_damage: 210 },
  ];

  const enemies: ScoreboardPlayer[] = [
    { id: 'e1', name: 'k1ller_kz', team: 'T', avatar_color: '#FFD60A', kills: 21, deaths: 17, assists: 4, adr: 88, hs_pct: 55, kast_pct: 73, rating: 1.22, impact: 1.25, opening_kills: 4, opening_deaths: 2, clutches_won: 1, utility_damage: 130 },
    { id: 'e2', name: 'artem_fr', team: 'T', avatar_color: '#FF453A', kills: 18, deaths: 18, assists: 5, adr: 77, hs_pct: 46, kast_pct: 69, rating: 1.01, impact: 0.99, opening_kills: 3, opening_deaths: 3, clutches_won: 1, utility_damage: 105 },
    { id: 'e3', name: 'nazar_gg', team: 'T', avatar_color: '#FF9F0A', kills: 16, deaths: 19, assists: 6, adr: 71, hs_pct: 50, kast_pct: 66, rating: 0.92, impact: 0.91, opening_kills: 2, opening_deaths: 3, clutches_won: 0, utility_damage: 120 },
    { id: 'e4', name: 'vortex77', team: 'T', avatar_color: '#5E5CE6', kills: 14, deaths: 18, assists: 3, adr: 65, hs_pct: 38, kast_pct: 61, rating: 0.84, impact: 0.81, opening_kills: 1, opening_deaths: 4, clutches_won: 0, utility_damage: 98 },
    { id: 'e5', name: 'mikhail_x', team: 'T', avatar_color: '#8E8E93', kills: 11, deaths: 20, assists: 5, adr: 57, hs_pct: 42, kast_pct: 58, rating: 0.74, impact: 0.70, opening_kills: 1, opening_deaths: 4, clutches_won: 0, utility_damage: 88 },
  ];

  const rounds: RoundSummary[] = [];
  let ctScore = 0;
  let tScore = 0;
  const reasons: RoundSummary['reason'][] = ['elimination', 'bomb_defused', 'bomb_exploded', 'elimination', 'time'];
  for (let r = 1; r <= totalRounds; r++) {
    const myWon =
      ctScore < scoreMy && (tScore >= scoreOpp || (r % 3 !== 0 && ctScore < scoreMy));
    if (myWon) ctScore++;
    else tScore++;
    let tag: RoundSummary['highlight_tag'] = null;
    if (r === 7) tag = 'ace';
    else if (r === 14) tag = 'clutch';
    else if (r === 19) tag = '4k';
    rounds.push({
      round: r,
      winner: myWon ? 'CT' : 'T',
      reason: myWon ? (r % 4 === 0 ? 'bomb_defused' : 'elimination') : reasons[r % reasons.length],
      mvp: myWon ? (r % 2 === 1 ? myUsername : 'sardor_awp') : 'k1ller_kz',
      score_ct: ctScore,
      score_t: tScore,
      highlight_tag: tag,
    });
  }

  const weapons = ['AK-47', 'M4A1-S', 'AWP', 'Desert Eagle', 'USP-S', 'MP9'];
  const kills: KillFeedItem[] = [];
  for (let r = 1; r <= Math.min(totalRounds, 24); r++) {
    const roundKillCount = r === 7 ? 5 : 4;
    for (let k = 0; k < roundKillCount; k++) {
      const killerIsCT = r === 7 ? true : (r + k) % 2 === 0;
      const killer = killerIsCT ? (r === 7 ? myUsername : allies[k % allies.length].name) : enemies[k % enemies.length].name;
      const victim = killerIsCT ? enemies[k % enemies.length].name : allies[k % allies.length].name;
      kills.push({
        round: r,
        time_sec: 18 + k * 14,
        killer,
        killer_team: killerIsCT ? 'CT' : 'T',
        victim,
        victim_team: killerIsCT ? 'T' : 'CT',
        weapon: weapons[(r + k) % weapons.length],
        headshot: (r + k) % 2 === 0,
        wallbang: k === 2 && r % 5 === 0,
        through_smoke: k === 1 && r % 4 === 0,
        noscope: k === 3 && r % 7 === 0,
        distance_m: 11 + ((r * 7 + k * 5) % 28),
        x: 20 + ((r * 13 + k * 17) % 60),
        y: 22 + ((r * 19 + k * 11) % 56),
        victim_x: 24 + ((r * 17 + k * 19) % 54),
        victim_y: 20 + ((r * 11 + k * 23) % 58),
      });
    }
  }

  const highlights: HighlightItem[] = [
    {
      id: `${id}-hl-1`,
      round: 7,
      type: 'ace',
      title: `Ace on ${mapName} (5K M4A1-S)`,
      weapon: 'M4A1-S',
      kills: 5,
      duration_sec: 24,
      tick_start: 42100,
      tick_end: 45172,
      coin_cost: 2,
    },
    {
      id: `${id}-hl-2`,
      round: 14,
      type: 'clutch',
      title: `1v3 Post-Plant Clutch on ${mapName}`,
      weapon: 'AK-47',
      kills: 3,
      duration_sec: 31,
      tick_start: 88400,
      tick_end: 92368,
      coin_cost: 2,
    },
    {
      id: `${id}-hl-3`,
      round: 19,
      type: '4k',
      title: `4K Site Hold Spray Transfer`,
      weapon: 'AK-47',
      kills: 4,
      duration_sec: 19,
      tick_start: 119200,
      tick_end: 121632,
      coin_cost: 2,
    },
  ];

  const metrics = generate37Metrics(myRating, myAdr, myHs, myKast);

  return {
    id,
    user_id: userId,
    map_name: mapName,
    source,
    score_my: scoreMy,
    score_opp: scoreOpp,
    result,
    duration_min: 34 + (totalRounds % 15),
    played_at: playedAt,
    my_kills: myKills,
    my_deaths: myDeaths,
    my_assists: myAssists,
    my_adr: myAdr,
    my_hs_pct: myHs,
    my_kast_pct: myKast,
    my_rating: myRating,
    demo_filename: params.demoFilename || `${mapName.toLowerCase()}_${id}.dem`,
    demo_size_mb: params.demoSizeMb || 142.4,
    scoreboard_json: JSON.stringify([...allies, ...enemies]),
    rounds_json: JSON.stringify(rounds),
    kills_json: JSON.stringify(kills),
    metrics_json: JSON.stringify(metrics),
    highlights_json: JSON.stringify(highlights),
  };
}

export function seedDatabase(): void {
  const db = getDb();
  getRemoteConfig();

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (existing.cnt > 0) return;

  const now = new Date().toISOString();
  const adminId = 'usr_admin_01';
  const playerId = 'usr_player_01';
  const partnerId = 'usr_partner_01';

  const insertUser = db.prepare(`
    INSERT INTO users (id, username, email, password_hash, role, steam_id, faceit_nickname, faceit_elo, premier_rating, avatar_color, coins, is_banned, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);

  insertUser.run(adminId, 'azizbek_admin', 'admin@fragpulse.uz', hashPassword('Admin123!'), 'admin', '76561198812345001', 'azizbek_fp', 2380, 21450, '#FF6B1A', 500, now);
  insertUser.run(playerId, 'xasan_cs2', 'player@fragpulse.uz', hashPassword('Player123!'), 'user', '76561198812345002', 'xasan_uz', 1840, 17200, '#0A84FF', 35, now);
  insertUser.run(partnerId, 'sh4kh_media', 'partner@fragpulse.uz', hashPassword('Partner123!'), 'partner', '76561198812345003', 'sh4kh', 2110, 19600, '#30D158', 120, now);

  const sampleMatches = [
    { id: 'm_mirage_01', map: 'Mirage', src: 'FACEIT' as const, s1: 13, s2: 9, daysAgo: 0 },
    { id: 'm_inferno_02', map: 'Inferno', src: 'Premier' as const, s1: 13, s2: 7, daysAgo: 1 },
    { id: 'm_dust2_03', map: 'Dust2', src: 'FACEIT' as const, s1: 10, s2: 13, daysAgo: 2 },
    { id: 'm_ancient_04', map: 'Ancient', src: 'Premier' as const, s1: 13, s2: 11, daysAgo: 3 },
    { id: 'm_anubis_05', map: 'Anubis', src: 'Upload' as const, s1: 16, s2: 14, daysAgo: 5 },
    { id: 'm_nuke_06', map: 'Nuke', src: 'FACEIT' as const, s1: 8, s2: 13, daysAgo: 6 },
  ];

  const insertMatch = db.prepare(`
    INSERT INTO matches (
      id, user_id, map_name, source, score_my, score_opp, result, duration_min, played_at,
      my_kills, my_deaths, my_assists, my_adr, my_hs_pct, my_kast_pct, my_rating,
      demo_filename, demo_size_mb, scoreboard_json, rounds_json, kills_json, metrics_json, highlights_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const m of sampleMatches) {
    const dt = new Date(Date.now() - m.daysAgo * 86400_000).toISOString();
    for (const [uid, uname] of [
      [adminId, 'azizbek_admin'],
      [playerId, 'xasan_cs2'],
    ] as const) {
      const payload = buildRealisticMatchPayload({
        id: `${m.id}_${uid === adminId ? 'a' : 'p'}`,
        userId: uid,
        myUsername: uname,
        mapName: m.map,
        source: m.src,
        scoreMy: m.s1,
        scoreOpp: m.s2,
        playedAt: dt,
      });
      insertMatch.run(
        payload.id, payload.user_id, payload.map_name, payload.source, payload.score_my, payload.score_opp,
        payload.result, payload.duration_min, payload.played_at, payload.my_kills, payload.my_deaths,
        payload.my_assists, payload.my_adr, payload.my_hs_pct, payload.my_kast_pct, payload.my_rating,
        payload.demo_filename, payload.demo_size_mb, payload.scoreboard_json, payload.rounds_json,
        payload.kills_json, payload.metrics_json, payload.highlights_json
      );
    }
  }

  const insertJob = db.prepare(`
    INSERT INTO render_jobs (
      id, user_id, username, match_id, map_name, highlight_id, title, highlight_type,
      mode, options_json, coin_cost, status, progress, likes, views, is_public, created_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const defaultOpts = JSON.stringify({
    mode: 'single_highlight',
    quality: '1080p',
    fps: 120,
    aspect: 'vertical',
    hud: 'player',
    xray: false,
    voice_chat: true,
    slow_mo: true,
    include_deaths: false,
    camera_shake: false,
    keycap_overlay: false,
    remove_watermark: false,
    telegram_delivery: true,
    music_track: 'Phonk Drift',
    skybox: 'Default',
  });

  insertJob.run('job_seed_01', playerId, 'xasan_cs2', 'm_mirage_01_p', 'Mirage', 'm_mirage_01_p-hl-1', 'Ace on Mirage A-Site Hold (M4A1-S)', 'ace', 'single_highlight', defaultOpts, 2, 'completed', 100, 142, 1890, now, now);
  insertJob.run('job_seed_02', adminId, 'azizbek_admin', 'm_inferno_02_a', 'Inferno', 'm_inferno_02_a-hl-2', '1v3 Banana Clutch AK-47', 'clutch', 'single_highlight', defaultOpts, 2, 'completed', 100, 98, 1240, now, now);
  insertJob.run('job_seed_03', partnerId, 'sh4kh_media', 'm_ancient_04_p', 'Ancient', 'm_ancient_04_p-hl-3', '4K Mid Spray Transfer Montage', '4k', 'montage', defaultOpts, 3, 'completed', 100, 215, 3120, now, now);

  const insertHost = db.prepare(`
    INSERT INTO render_hosts (id, name, type, endpoint, region, status, gpu_model, active_jobs, max_jobs, last_heartbeat)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertHost.run('host_local_01', 'Local Simulation Worker', 'render_node', 'http://127.0.0.1:4000/internal/worker', 'Tashkent (Local)', 'online', 'Virtual HLAE + FFmpeg', 0, 4, now);
  insertHost.run('host_cs2_01', 'CS2 Match Server #1 (Ready)', 'cs2_server', 'steam://connect/127.0.0.1:27015', 'Tashkent UZ', 'idle', 'CS2 Dedicated + GOTV', 0, 10, now);
  insertHost.run('host_r2_01', 'Local Disk / S3 Demo Origin', 'demo_storage', 'local://backend/uploads', 'Local / R2 Ready', 'online', 'NVMe / S3 Bridge', 0, 100, now);

  const insertPromo = db.prepare(`
    INSERT INTO promo_codes (code, partner_name, bonus_coins, uses_count, max_uses, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  insertPromo.run('FRAG2026', 'CSUZDEMO Launch', 15, 12, 1000, now);
  insertPromo.run('UZCS2', 'Uzbek CS2 Community', 10, 44, 500, now);
  insertPromo.run('SH4KH', 'sh4kh_media', 20, 19, 300, now);

  const insertTx = db.prepare(`
    INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertTx.run(`tx_${crypto.randomUUID().slice(0, 8)}`, playerId, 20, 'welcome_bonus', 'Welcome starter coins', now);
  insertTx.run(`tx_${crypto.randomUUID().slice(0, 8)}`, playerId, 15, 'promo', 'Promo code FRAG2026', now);
  insertTx.run(`tx_${crypto.randomUUID().slice(0, 8)}`, adminId, 500, 'admin_grant', 'Admin account initial balance', now);
}

export const FAQ_DATA: Record<'uz' | 'ru' | 'en', Array<{ id: string; q: string; a: string }>> = {
  uz: [
    { id: '1', q: 'CSUZDEMO nima va qanday ishlaydi?', a: 'CSUZDEMO — CS2 (.dem) demolaringizni avtomatik tahlil qiladigan, 37 ta chuqur ko‘rsatkich, 2D taktik replay va avtomatik MP4 highlight kliplar yaratadigan platforma.' },
    { id: '2', q: 'FACEIT va Steam Premier o‘yinlarini qanday ulayman?', a: 'Import bo‘limida .dem faylni to‘g‘ridan-to‘g‘ri yuklashingiz yoki Steam Match Share Code / FACEIT Match ID orqali sinxronlashishingiz mumkin. Serverga ulanganda avtomatik yuklash ham ishlaydi.' },
    { id: '3', q: 'Tangalar (Coins) qanday ishlaydi?', a: 'Ro‘yxatdan o‘tganda 20 ta bepul tanga beriladi. Har kuni ilova ichida bepul kunlik tanga olish mumkin. Bitta highlight klip 2 tangadan boshlanadi.' },
    { id: '4', q: 'Keyinchalik haqiqiy CS2 serverlarga ulasa bo‘ladimi?', a: 'Ha! Admin paneldagi "Serverlar & Render Hosts" bo‘limi va .env sozlamalari orqali Steam API, FACEIT API, CS2 GOTV serverlari, Cloudflare R2 va HLAE+FFmpeg render nodelarini to‘g‘ridan-to‘g‘ri ulash mumkin.' },
    { id: '5', q: 'Qaysi video formatlari va sifatlar qo‘llab-quvvatlanadi?', a: '720p, 1080p va 2K sifatda, 60 / 120 / 240 FPS, gorizontal (YouTube) va vertikal (Reels/Shorts/TikTok) formatlarda render qilish sozlamalari mavjud.' },
    { id: '6', q: 'Admin panelga qanday kiriladi?', a: 'Lokal test uchun Login sahifasidagi "Demo Admin" tugmasi yoki admin@fragpulse.uz / Admin123! orqali kirib barcha boshqaruv modullarini tekshirishingiz mumkin.' },
  ],
  ru: [
    { id: '1', q: 'Что такое CSUZDEMO и как он работает?', a: 'CSUZDEMO — платформа аналитики матчей CS2: 37 метрик уровня про-сцены, интерактивный 2D-реплей, хитмапы и автоматическая нарезка хайлайтов в MP4.' },
    { id: '2', q: 'Как загрузить матчи FACEIT и Steam Premier?', a: 'Вы можете загрузить .dem файл вручную в разделе Импорт либо ввести Match Share Code / FACEIT Match ID. При подключении API-ключей в .env импорт работает автоматически.' },
    { id: '3', q: 'Как работает система монет?', a: 'При регистрации начисляется 20 бесплатных монет плюс ежедневный бонус. Запись одного хайлайта стоит от 2 монет, полная нарезка — от 3 монет.' },
    { id: '4', q: 'Можно ли позже подключить реальные CS2 серверы и рендер-ноды?', a: 'Да. Архитектура сразу готова к продакшену: в админ-панели есть управление хостами (CS2 GOTV, S3/R2, HLAE+FFmpeg воркеры) и готовые хуки в .env.example.' },
    { id: '5', q: 'Какие форматы и настройки клипов доступны?', a: '5 режимов записи (один хайлайт, нарезка, монтаж, полный раунд, весь матч), 720p/1080p/2K, 60/120/240 FPS, горизонтальный и вертикальный формат для Reels/Shorts.' },
    { id: '6', q: 'Как протестировать Админ-панель локально?', a: 'Войдите на странице /login через кнопку «Demo Admin» или учётку admin@fragpulse.uz / Admin123!.' },
  ],
  en: [
    { id: '1', q: 'What is CSUZDEMO and how does it work?', a: 'CSUZDEMO is a CS2 demo analytics and automated MP4 highlight studio featuring 37 deep performance metrics, interactive 2D tactical replay, heatmaps, and 1-click clip rendering.' },
    { id: '2', q: 'How do I import FACEIT and Steam Premier demos?', a: 'Upload any .dem file directly in the Import section or submit a Steam Match Share Code / FACEIT Match ID. Production API hooks are pre-configured in .env.example.' },
    { id: '3', q: 'How does the Coins economy work?', a: 'New accounts receive 20 free starter coins plus daily free coins. Single highlight clips start at 2 coins and full compilations at 3 coins.' },
    { id: '4', q: 'Can this local setup connect to live CS2 servers later?', a: 'Yes! Use the Admin Panel Hosts & Connectors module and .env settings to plug in Steam Web API, FACEIT OAuth, CS2 GOTV servers, R2/S3 storage, and HLAE/FFmpeg render workers.' },
    { id: '5', q: 'What rendering options are supported?', a: '5 modes (Single Highlight, Compilation, Montage, Full Round, Full Game), 720p/1080p/2K, 60/120/240 FPS, horizontal & vertical Reels/Shorts, HUD/X-Ray/Voice/Slow-Mo toggles.' },
    { id: '6', q: 'How do I access the Admin Panel locally?', a: 'Use the "Demo Admin" quick-login button on /login or sign in with admin@fragpulse.uz / Admin123!.' },
  ],
};
