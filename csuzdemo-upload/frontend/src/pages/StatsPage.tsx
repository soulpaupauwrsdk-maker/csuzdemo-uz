import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Crosshair,
  Flame,
  Map as MapIcon,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { FaceitLevelBadge } from '../components/FaceitLevelBadge';
import { useAuth } from '../context/AuthContext';
import { getMapImage } from '../utils/cs2Maps';
import type { MatchListItem } from '../types';

interface FaceitMapStat {
  label: string;
  matches: number;
  wins: number;
  win_rate: number;
  kd_ratio: string;
  hs_pct: number;
  adr: number;
}

interface FaceitStatsData {
  matches?: number;
  wins?: number;
  win_rate?: number;
  kd_ratio?: string;
  hs_pct?: number;
  adr?: number;
  skill_level?: number;
  current_streak?: number;
  longest_streak?: number;
  entry_success_rate?: number;
  clutch_1v1_rate?: number;
  clutch_1v2_rate?: number;
  utility_dmg_per_round?: number;
  flashes_per_round?: number;
  sniper_kill_rate?: number;
  recent_results?: string[];
  maps?: FaceitMapStat[];
}

interface DiscoveredBrief {
  id: string;
  map_name: string;
  score_my: number;
  score_opp: number;
  result: 'win' | 'loss' | 'draw';
  played_at: string;
}

const ELO_THRESHOLDS = [100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001, 3000];

function getFaceitLevelInfo(elo: number, explicitLvl?: number) {
  let lvl = explicitLvl || 1;
  if (!explicitLvl) {
    for (let i = 0; i < ELO_THRESHOLDS.length - 1; i++) {
      if (elo >= ELO_THRESHOLDS[i]) lvl = i + 1;
    }
  }
  const min = ELO_THRESHOLDS[Math.max(0, Math.min(9, lvl - 1))];
  const next = ELO_THRESHOLDS[Math.min(10, lvl)];
  const pct = next > min ? Math.max(4, Math.min(100, Math.round(((elo - min) / (next - min)) * 100))) : 100;
  const toNext = Math.max(0, next - elo);
  const color =
    lvl >= 10
      ? '#EF4444'
      : lvl >= 8
      ? '#F97316'
      : lvl >= 4
      ? '#FACC15'
      : lvl >= 2
      ? '#34D399'
      : '#94A3B8';
  return { lvl, next, toNext, pct, color };
}

export const StatsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [discovered, setDiscovered] = useState<DiscoveredBrief[]>([]);
  const [trendMetric, setTrendMetric] = useState<'rating' | 'adr' | 'hs'>('rating');
  const [syncing, setSyncing] = useState(false);
  const [autoSynced, setAutoSynced] = useState(false);

  useEffect(() => {
    apiFetch<{ items: MatchListItem[]; unparsed?: DiscoveredBrief[] }>('/matches')
      .then((res) => {
        setMatches(res.items || []);
        setDiscovered(res.unparsed || []);
      })
      .catch(() => undefined);
  }, []);

  const fStats: FaceitStatsData | null = useMemo(() => {
    if (!user?.faceit_stats_json) return null;
    try {
      return JSON.parse(user.faceit_stats_json) as FaceitStatsData;
    } catch {
      return null;
    }
  }, [user?.faceit_stats_json]);

  useEffect(() => {
    if (!autoSynced && user && !fStats && (user.steam_id || user.faceit_nickname)) {
      setAutoSynced(true);
      setSyncing(true);
      apiFetch('/matches/sync', { method: 'POST' })
        .then(() => refreshUser())
        .then(() => apiFetch<{ items: MatchListItem[]; unparsed?: DiscoveredBrief[] }>('/matches'))
        .then((res) => {
          setMatches(res.items || []);
          setDiscovered(res.unparsed || []);
        })
        .catch(() => undefined)
        .finally(() => setSyncing(false));
    }
  }, [autoSynced, user, fStats, refreshUser]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await apiFetch('/matches/sync', { method: 'POST' });
      await refreshUser();
      const res = await apiFetch<{ items: MatchListItem[]; unparsed?: DiscoveredBrief[] }>('/matches');
      setMatches(res.items || []);
      setDiscovered(res.unparsed || []);
    } finally {
      setSyncing(false);
    }
  };

  const elo = user?.faceit_elo || 0;
  const lvlInfo = getFaceitLevelInfo(elo, fStats?.skill_level);

  const totalMatches = fStats?.matches || matches.length;
  const wins = fStats?.wins ?? matches.filter((m) => m.result === 'win').length;
  const losses = Math.max(0, totalMatches - wins);
  const winRate = fStats?.win_rate ?? (totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0);

  const avgRatingOrKd = matches.length
    ? (matches.reduce((s, m) => s + m.my_rating, 0) / matches.length).toFixed(2)
    : fStats?.kd_ratio || '0.00';

  const avgAdr = matches.length
    ? Math.round(matches.reduce((s, m) => s + m.my_adr, 0) / matches.length)
    : fStats?.adr || 0;

  const avgHs = matches.length
    ? Math.round(matches.reduce((s, m) => s + m.my_hs_pct, 0) / matches.length)
    : fStats?.hs_pct || 0;

  const recentForm = (fStats?.recent_results || []).slice(0, 5);
  const mapStats = fStats?.maps || [];
  const momentumRows = useMemo(() => discovered.slice(0, 14).reverse(), [discovered]);

  return (
    <div className="space-y-6">
      {/* Hero Player Command Card */}
      <div className="fp-card p-6 md:p-7 overflow-hidden relative">
        <div
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: `radial-gradient(circle, ${lvlInfo.color}, transparent 70%)` }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.username}
                  className="w-16 h-16 md:w-20 md:h-20 rounded-2xl object-cover border border-white/25 shadow-xl"
                />
              ) : (
                <div
                  className="w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center text-2xl font-bold text-white"
                  style={{ backgroundColor: user?.avatar_color || '#60A5FA' }}
                >
                  {(user?.username || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 drop-shadow-lg">
                <FaceitLevelBadge elo={elo} level={fStats?.skill_level} size="md" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{user?.username || 'O‘yinchi'}</h1>
                {user?.faceit_nickname && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 opacity-80">
                    {user.faceit_nickname}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs opacity-70">
                <span><strong>{totalMatches}</strong> ta o&apos;yin</span>
                <span>·</span>
                <span className="text-[#34D399] font-semibold">{winRate}% g&apos;alaba</span>
                {fStats?.longest_streak ? (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-[#FACC15]">
                      <Flame className="w-3.5 h-3.5" /> Maks seriya: {fStats.longest_streak}
                    </span>
                  </>
                ) : null}
              </div>

              {recentForm.length > 0 && (
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[11px] opacity-50 mr-1">Oxirgi 5:</span>
                  {recentForm.map((r, i) => {
                    const isWin = r === '1';
                    return (
                      <span
                        key={i}
                        className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center ${
                          isWin
                            ? 'bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/35'
                            : 'bg-[#FB7185]/20 text-[#FB7185] border border-[#FB7185]/35'
                        }`}
                      >
                        {isWin ? 'G' : 'M'}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ELO Progress Widget */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 min-w-[260px]">
            <div className="w-full space-y-2">
              <div className="flex items-center justify-between text-xs">
                <FaceitLevelBadge elo={elo} level={fStats?.skill_level} size="sm" showElo />
                {elo > 0 && lvlInfo.lvl < 10 && (
                  <span className="opacity-60 font-mono text-[11px]">
                    LVL {lvlInfo.lvl + 1} gacha {lvlInfo.toNext} ELO
                  </span>
                )}
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${elo > 0 ? lvlInfo.pct : 0}%`,
                    background: `linear-gradient(90deg, #60A5FA, ${lvlInfo.color})`,
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={syncing}
              onClick={handleSync}
              className="fp-btn-secondary px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Yangilanmoqda...' : 'Statistikani yangilash'}
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Section Anchor Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          ['#umumiy', 'Umumiy'],
          ['#xaritalar', 'Xaritalar'],
          ['#duellar', 'Duellar va Klatch'],
          ['#trend', 'Trend grafigi'],
        ].map(([href, label]) => (
          <a key={href} href={href} className="fp-pill px-4 py-1.5 text-xs font-medium opacity-80 hover:opacity-100">
            {label}
          </a>
        ))}
      </div>

      {/* 6 Core Stat KPI Cards */}
      <section id="umumiy" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="fp-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>G&apos;alaba %</span>
            <Trophy className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-[#34D399]">{winRate}%</span>
            <span className="text-xs font-mono opacity-60">{wins}G / {losses}M</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#34D399]" style={{ width: `${Math.min(100, winRate)}%` }} />
          </div>
        </div>

        <div className="fp-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>{matches.length ? "O'rtacha HLTV 2.1" : "O'rtacha K/D"}</span>
            <BarChart3 className="w-4 h-4 text-[#60A5FA]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-[#93C5FD]">{avgRatingOrKd}</span>
            <span className="text-xs opacity-60">{matches.length ? 'Reyting 2.1' : 'FACEIT K/D'}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#60A5FA]"
              style={{ width: `${Math.min(100, Math.round((Number(avgRatingOrKd) / 1.6) * 100))}%` }}
            />
          </div>
        </div>

        <div className="fp-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>O&apos;rtacha ADR</span>
            <Flame className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-[#FBBF24]">{avgAdr}</span>
            <span className="text-xs opacity-60">Raund boshiga zarar</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F59E0B]"
              style={{ width: `${Math.min(100, Math.round((Number(avgAdr) / 110) * 100))}%` }}
            />
          </div>
        </div>

        <div className="fp-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>Headshot %</span>
            <Award className="w-4 h-4 text-[#A78BFA]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-[#C4B5FD]">{avgHs}%</span>
            <span className="text-xs opacity-60">Boshga tegish</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-[#A78BFA]" style={{ width: `${Math.min(100, avgHs)}%` }} />
          </div>
        </div>

        <div className="fp-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>Entry Muvaffaqiyati</span>
            <Swords className="w-4 h-4 text-[#38BDF8]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-[#7DD3FC]">
              {fStats?.entry_success_rate ?? 0}%
            </span>
            <span className="text-xs opacity-60">Birinchi duel</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#38BDF8]"
              style={{ width: `${Math.min(100, fStats?.entry_success_rate ?? 0)}%` }}
            />
          </div>
        </div>

        <div className="fp-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs opacity-65">
            <span>1v1 Klatch G&apos;alaba</span>
            <Shield className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-[#6EE7B7]">
              {fStats?.clutch_1v1_rate ?? 0}%
            </span>
            <span className="text-xs opacity-60">1v2: {fStats?.clutch_1v2_rate ?? 0}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#34D399]"
              style={{ width: `${Math.min(100, fStats?.clutch_1v1_rate ?? 0)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Real Map-by-Map Performance Grid */}
      <section id="xaritalar" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-base font-semibold inline-flex items-center gap-2">
            <MapIcon className="w-4 h-4 text-[#60A5FA]" /> Xaritalar bo&apos;yicha statistika
          </h2>
          <span className="text-xs opacity-55">{mapStats.length} ta xarita</span>
        </div>

        {mapStats.length === 0 ? (
          <div className="fp-card p-6 text-center text-xs opacity-65">
            Xaritalar statistikasini ko&apos;rish uchun yuqoridagi <strong>Statistikani yangilash</strong> tugmasini bosing.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {mapStats.map((ms) => (
              <div key={ms.label} className="fp-card overflow-hidden flex flex-col">
                <div className="relative h-24 w-full overflow-hidden">
                  <img
                    src={getMapImage(ms.label)}
                    alt={ms.label}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-black/35 to-transparent" />
                  <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-baseline justify-between">
                    <span className="font-bold text-sm text-white drop-shadow">{ms.label}</span>
                    <span className="text-[11px] font-mono text-white/80 bg-black/45 px-2 py-0.5 rounded-full backdrop-blur-md">
                      {ms.matches} o&apos;yin
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="opacity-60">G&apos;alaba</span>
                      <span className={`font-mono font-bold ${ms.win_rate >= 50 ? 'text-[#34D399]' : 'text-[#FB7185]'}`}>
                        {ms.win_rate}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${ms.win_rate >= 50 ? 'bg-[#34D399]' : 'bg-[#FB7185]'}`}
                        style={{ width: `${Math.min(100, ms.win_rate)}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1.5 border-t text-center font-mono text-xs" style={{ borderColor: 'var(--c-separator)' }}>
                    <div>
                      <div className="text-[10px] opacity-50">K/D</div>
                      <div className="font-semibold">{ms.kd_ratio}</div>
                    </div>
                    <div>
                      <div className="text-[10px] opacity-50">ADR</div>
                      <div className="font-semibold">{ms.adr}</div>
                    </div>
                    <div>
                      <div className="text-[10px] opacity-50">HS%</div>
                      <div className="font-semibold">{ms.hs_pct}%</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Duels, Clutches & Utility Extended Breakdown */}
      <section id="duellar" className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="fp-card p-4 space-y-1">
          <div className="text-[11px] opacity-55 inline-flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-[#FACC15]" /> Utility zarar / raund
          </div>
          <div className="text-2xl font-bold font-mono">{fStats?.utility_dmg_per_round ?? 0}</div>
        </div>
        <div className="fp-card p-4 space-y-1">
          <div className="text-[11px] opacity-55 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#60A5FA]" /> Flash / raund
          </div>
          <div className="text-2xl font-bold font-mono">{fStats?.flashes_per_round ?? 0}</div>
        </div>
        <div className="fp-card p-4 space-y-1">
          <div className="text-[11px] opacity-55 inline-flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5 text-[#C084FC]" /> AWP / Snayper %
          </div>
          <div className="text-2xl font-bold font-mono">{fStats?.sniper_kill_rate ?? 0}%</div>
        </div>
        <div className="fp-card p-4 space-y-1">
          <div className="text-[11px] opacity-55 inline-flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-[#34D399]" /> 1v2 Klatch %
          </div>
          <div className="text-2xl font-bold font-mono">{fStats?.clutch_1v2_rate ?? 0}%</div>
        </div>
      </section>

      {/* Interactive Trend & Recent Momentum Chart */}
      <section id="trend" className="fp-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-base">O&apos;yinlar bo&apos;yicha trend</h2>
            <p className="text-xs opacity-55">
              {matches.length > 0
                ? `${matches.length} ta tahlil qilingan o'yin dinamikasi`
                : `Oxirgi ${momentumRows.length} ta FACEIT o'yini natijalari`}
            </p>
          </div>
          {matches.length > 0 && (
            <div className="flex gap-1.5">
              {(
                [
                  ['rating', 'HLTV 2.1'],
                  ['adr', 'ADR'],
                  ['hs', 'HS%'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTrendMetric(k)}
                  className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                    trendMetric === k ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {matches.length > 0 ? (
          <div className="h-44 flex items-end gap-2 pt-4">
            {[...matches]
              .slice(0, 14)
              .reverse()
              .map((m) => {
                const rawVal = trendMetric === 'rating' ? m.my_rating : trendMetric === 'adr' ? m.my_adr : m.my_hs_pct;
                const maxVal = trendMetric === 'rating' ? 2.0 : trendMetric === 'adr' ? 130 : 100;
                const pct = Math.max(12, Math.min(100, Math.round((rawVal / maxVal) * 100)));
                return (
                  <Link
                    key={m.id}
                    to={`/matches/${m.id}`}
                    className="flex-1 flex flex-col items-center gap-1.5 group"
                  >
                    <span className="text-[10px] font-mono opacity-65 group-hover:opacity-100">
                      {trendMetric === 'rating' ? m.my_rating.toFixed(2) : rawVal}
                    </span>
                    <div className="w-full h-32 rounded-xl bg-white/5 flex items-end overflow-hidden p-1">
                      <div
                        className={`w-full rounded-lg transition-all ${
                          m.result === 'win'
                            ? 'bg-gradient-to-t from-[#34D399]/60 to-[#34D399]'
                            : 'bg-gradient-to-t from-[#60A5FA]/50 to-[#60A5FA]'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] opacity-55 truncate max-w-full">{m.map_name.slice(0, 3)}</span>
                  </Link>
                );
              })}
          </div>
        ) : momentumRows.length > 0 ? (
          <div className="h-44 flex items-end gap-2 pt-4">
            {momentumRows.map((m) => {
              const total = Math.max(1, m.score_my + m.score_opp);
              const pct = Math.max(18, Math.min(100, Math.round((m.score_my / total) * 145)));
              return (
                <div key={m.id} className="flex-1 flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-mono opacity-70">
                    {m.score_my}:{m.score_opp}
                  </span>
                  <div className="w-full h-32 rounded-xl bg-white/5 flex items-end overflow-hidden p-1">
                    <div
                      className={`w-full rounded-lg ${
                        m.result === 'win'
                          ? 'bg-gradient-to-t from-[#10B981]/50 to-[#34D399]'
                          : 'bg-gradient-to-t from-[#E11D48]/40 to-[#FB7185]'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] opacity-55 truncate max-w-full">{m.map_name.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-xs opacity-60">
            Trend grafigi uchun kamida 1 ta o&apos;yin sinxronlang.
          </div>
        )}
      </section>
    </div>
  );
};
