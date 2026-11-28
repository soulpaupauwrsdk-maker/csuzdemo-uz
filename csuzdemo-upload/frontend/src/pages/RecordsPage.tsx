import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Crosshair, Flame, Shield, Trophy } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { MatchListItem } from '../types';

export const RecordsPage: React.FC = () => {
  const [matches, setMatches] = useState<MatchListItem[]>([]);

  useEffect(() => {
    apiFetch<{ items: MatchListItem[] }>('/matches').then((r) => setMatches(r.items || []));
  }, []);

  const bestRating = [...matches].sort((a, b) => b.my_rating - a.my_rating)[0];
  const bestAdr = [...matches].sort((a, b) => b.my_adr - a.my_adr)[0];
  const bestKills = [...matches].sort((a, b) => b.my_kills - a.my_kills)[0];
  const bestHs = [...matches].sort((a, b) => b.my_hs_pct - a.my_hs_pct)[0];
  const bestKast = [...matches].sort((a, b) => b.my_kast_pct - a.my_kast_pct)[0];

  const cards = [
    { label: 'Eng yuqori HLTV 2.1', icon: Trophy, val: bestRating ? bestRating.my_rating.toFixed(2) : '—', match: bestRating },
    { label: 'Eng yuqori ADR', icon: Flame, val: bestAdr ? `${bestAdr.my_adr}` : '—', match: bestAdr },
    { label: 'Bir o‘yinda eng ko‘p kill', icon: Crosshair, val: bestKills ? `${bestKills.my_kills}` : '—', match: bestKills },
    { label: 'Eng yuqori Headshot %', icon: Award, val: bestHs ? `${bestHs.my_hs_pct}%` : '—', match: bestHs },
    { label: 'Eng yuqori KAST %', icon: Shield, val: bestKast ? `${bestKast.my_kast_pct}%` : '—', match: bestKast },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Shaxsiy rekordlar</h1>
        <p className="text-xs md:text-sm opacity-60">Tahlil qilingan o&apos;yinlaringiz bo&apos;yicha eng yaxshi natijalaringiz.</p>
      </div>

      {matches.length === 0 ? (
        <div className="fp-card p-10 text-center space-y-3">
          <p className="text-sm opacity-65">Rekordlar ko&apos;rinishi uchun kamida 1 ta `.dem` o&apos;yinini yuklang.</p>
          <Link to="/matches" className="fp-btn-primary inline-block px-5 py-2 text-xs">O&apos;yinlarga o&apos;tish</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="fp-card p-5 space-y-3">
                <div className="flex items-center justify-between text-xs opacity-65">
                  <span>{c.label}</span>
                  <Icon className="w-4 h-4 text-[#60A5FA]" />
                </div>
                <div className="text-3xl font-semibold tabular-nums">{c.val}</div>
                {c.match && (
                  <Link to={`/matches/${c.match.id}`} className="text-xs text-[#93C5FD] hover:underline inline-block">
                    {c.match.map_name} ({c.match.score_my}:{c.match.score_opp}) &rarr;
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
