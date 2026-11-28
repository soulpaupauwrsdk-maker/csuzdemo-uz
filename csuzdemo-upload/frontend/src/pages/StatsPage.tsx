import React, { useEffect, useState } from 'react';
import { Award, BarChart3, Flame, Trophy } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { MatchListItem } from '../types';

function getFaceitLevel(elo: number): { level: number; nextElo: number; pct: number } {
  const thresholds = [0, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001];
  let level = 1;
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (elo >= thresholds[i]) {
      level = i + 1;
      break;
    }
  }
  const curMin = thresholds[level - 1] ?? 0;
  const nextElo = thresholds[level] ?? 2500;
  const pct = Math.min(100, Math.max(5, Math.round(((elo - curMin) / Math.max(1, nextElo - curMin)) * 100)));
  return { level, nextElo, pct };
}

export const StatsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [trendMetric, setTrendMetric] = useState<'my_rating' | 'my_adr' | 'my_hs_pct'>('my_rating');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    apiFetch<{ items: MatchListItem[] }>('/matches').then((res) => setMatches(res.items || []));
  }, []);

  const faceitStats = (() => {
    try {
      return user?.faceit_stats_json
        ? (JSON.parse(user.faceit_stats_json) as {
            matches: number;
            wins: number;
            win_rate: number;
            kd_ratio: string;
            hs_pct: number;
            longest_streak: number;
          })
        : null;
    } catch {
      return null;
    }
  })();

  const handleSyncStats = async () => {
    setSyncing(true);
    try {
      await apiFetch('/matches/sync', { method: 'POST' });
      await refreshUser();
      const res = await apiFetch<{ items: MatchListItem[] }>('/matches');
      setMatches(res.items || []);
    } finally {
      setSyncing(false);
    }
  };

  const total = faceitStats?.matches || matches.length;
  const wins = faceitStats?.wins || matches.filter((m) => m.result === 'win').length;
  const winrate = faceitStats?.win_rate || (matches.length ? Math.round((wins / matches.length) * 100) : 0);
  const avgRating = matches.length
    ? (matches.reduce((s, m) => s + m.my_rating, 0) / matches.length).toFixed(2)
    : faceitStats?.kd_ratio || '—';
  const avgAdr = matches.length ? Math.round(matches.reduce((s, m) => s + m.my_adr, 0) / matches.length) : 0;
  const avgHs = faceitStats?.hs_pct || (matches.length ? Math.round(matches.reduce((s, m) => s + m.my_hs_pct, 0) / matches.length) : 0);

  const elo = user?.faceit_elo || 0;
  const faceit = getFaceitLevel(elo || 1000);

  const trendItems = [...matches].reverse().slice(-10);
  const maxTrend = Math.max(
    1,
    ...trendItems.map((m) => Number(m[trendMetric]))
  );

  return (
    <div className="space-y-6">
      {/* Profile & FACEIT ELO Liquid Glass Banner */}
      <div className="fp-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.username} className="w-14 h-14 rounded-2xl object-cover border border-white/20" />
          ) : (
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-white"
              style={{ backgroundColor: user?.avatar_color || '#60A5FA' }}
            >
              {(user?.username || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl md:text-2xl font-semibold">{user?.username || 'Player'}</h1>
            <div className="text-xs opacity-65 mt-0.5">
              {total} ta o&apos;yin · <span className="text-[#34D399] font-semibold">{winrate}% g&apos;alaba</span>
            </div>
          </div>
        </div>

        <div className="w-full md:w-80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">
              {elo > 0 ? `FACEIT F${faceit.level} · ${elo} ELO` : 'FACEIT ulanmagan'}
            </span>
            <button
              type="button"
              disabled={syncing}
              onClick={handleSyncStats}
              className="fp-btn-secondary px-3 py-1 text-[11px]"
            >
              {syncing ? 'Yuklanmoqda...' : 'Sinxronlash'}
            </button>
          </div>
          {elo > 0 && (
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-[#60A5FA]" style={{ width: `${faceit.pct}%` }} />
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'G‘alaba %', val: `${winrate}%`, sub: `${wins}G / ${total - wins}M`, icon: Trophy, color: '#34D399' },
          { label: 'O‘rtacha HLTV 2.1', val: avgRating, sub: 'Reyting 2.1', icon: BarChart3, color: '#60A5FA' },
          { label: 'O‘rtacha ADR', val: `${avgAdr}`, sub: 'Raund boshiga zarar', icon: Flame, color: '#FACC15' },
          { label: 'Headshot %', val: `${avgHs}%`, sub: 'Boshga tegish', icon: Award, color: '#93C5FD' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="fp-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs opacity-65">
                <span>{kpi.label}</span>
                <Icon className="w-4 h-4" style={{ color: kpi.color }} />
              </div>
              <div className="text-2xl md:text-3xl font-semibold tabular-nums" style={{ color: kpi.color }}>
                {kpi.val}
              </div>
              <div className="text-[11px] opacity-55">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Match-by-Match Trend Chart */}
      <div className="fp-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-base">O&apos;yinlar bo&apos;yicha trend</h2>
          <div className="flex gap-1.5">
            {(
              [
                ['my_rating', 'HLTV 2.1'],
                ['my_adr', 'ADR'],
                ['my_hs_pct', 'HS%'],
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
        </div>

        {trendItems.length === 0 ? (
          <div className="text-xs opacity-55 py-8 text-center">Trend grafigi uchun kamida 1 ta tahlil qilingan o&apos;yin kerak.</div>
        ) : (
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 items-end h-44 pt-4">
            {trendItems.map((m) => {
              const val = Number(m[trendMetric]);
              const hPct = Math.max(14, Math.round((val / maxTrend) * 100));
              return (
                <div key={m.id} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono opacity-75">
                    {trendMetric === 'my_rating' ? val.toFixed(2) : val}
                  </span>
                  <div
                    className={`w-full max-w-[34px] rounded-t-xl transition-all ${
                      m.result === 'win' ? 'bg-[#34D399]/75' : 'bg-[#60A5FA]/60'
                    }`}
                    style={{ height: `${hPct}%` }}
                  />
                  <span className="text-[10px] opacity-55 truncate max-w-full">{m.map_name.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
