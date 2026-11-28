import React, { useEffect, useState } from 'react';
import { Award, BarChart3, Flame, Trophy } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { MatchListItem } from '../types';

export const StatsPage: React.FC = () => {
  const [matches, setMatches] = useState<MatchListItem[]>([]);

  useEffect(() => {
    apiFetch<{ items: MatchListItem[] }>('/matches').then((res) => setMatches(res.items));
  }, []);

  const total = matches.length;
  const wins = matches.filter((m) => m.result === 'win').length;
  const winrate = total ? Math.round((wins / total) * 100) : 0;
  const avgRating = total ? (matches.reduce((s, m) => s + m.my_rating, 0) / total).toFixed(2) : '0.00';
  const avgAdr = total ? Math.round(matches.reduce((s, m) => s + m.my_adr, 0) / total) : 0;
  const avgHs = total ? Math.round(matches.reduce((s, m) => s + m.my_hs_pct, 0) / total) : 0;

  const byMap = matches.reduce<Record<string, { games: number; wins: number; ratingSum: number }>>((acc, m) => {
    const cur = acc[m.map_name] || { games: 0, wins: 0, ratingSum: 0 };
    acc[m.map_name] = {
      games: cur.games + 1,
      wins: cur.wins + (m.result === 'win' ? 1 : 0),
      ratingSum: cur.ratingSum + m.my_rating,
    };
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black">Career Stats &amp; Personal Records</h1>
        <p className="text-xs md:text-sm opacity-65">Aggregated performance across all your parsed CS2 matches.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Win Rate', val: `${winrate}%`, sub: `${wins}W / ${total - wins}L`, icon: Trophy, color: '#30D158' },
          { label: 'Avg Rating 2.1', val: avgRating, sub: 'HLTV 2.1 scale', icon: BarChart3, color: '#60A5FA' },
          { label: 'Average ADR', val: `${avgAdr}`, sub: 'Damage per round', icon: Flame, color: '#FFD60A' },
          { label: 'Headshot %', val: `${avgHs}%`, sub: 'Precision index', icon: Award, color: '#0A84FF' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="fp-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs opacity-65">
                <span>{kpi.label}</span>
                <Icon className="w-4 h-4" style={{ color: kpi.color }} />
              </div>
              <div className="text-2xl md:text-3xl font-black font-mono" style={{ color: kpi.color }}>
                {kpi.val}
              </div>
              <div className="text-[11px] opacity-55">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="fp-card p-6 space-y-4">
        <h2 className="font-bold text-base">Map Pool Breakdown</h2>
        <div className="space-y-3">
          {Object.entries(byMap).map(([mapName, stat]) => {
            const wr = Math.round((stat.wins / stat.games) * 100);
            const avgR = (stat.ratingSum / stat.games).toFixed(2);
            return (
              <div key={mapName} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">{mapName}</span>
                  <span className="font-mono opacity-75">
                    {stat.games} games · {wr}% WR · {avgR} Rating
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#60A5FA]" style={{ width: `${wr}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
