import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Crosshair,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type { MatchListItem } from '../types';

export const RecordsPage: React.FC = () => {
  const [matches, setMatches] = useState<MatchListItem[]>([]);

  useEffect(() => {
    apiFetch<{ items: MatchListItem[] }>('/matches').then((r) => setMatches(r.items || []));
  }, []);

  const pickBest = (scoreFn: (m: MatchListItem) => number) =>
    [...matches].sort((a, b) => scoreFn(b) - scoreFn(a))[0];

  const bestKills = pickBest((m) => m.my_kills);
  const bestHeadshots = pickBest((m) => Math.round((m.my_kills * m.my_hs_pct) / 100));
  const bestHs = pickBest((m) => m.my_hs_pct);
  const bestKd = pickBest((m) => (m.my_deaths > 0 ? m.my_kills / m.my_deaths : m.my_kills));
  const bestAdr = pickBest((m) => m.my_adr);
  const bestRating = pickBest((m) => m.my_rating);
  const bestAssists = pickBest((m) => m.my_assists);
  const bestKast = pickBest((m) => m.my_kast_pct);
  const bestHighlights = pickBest((m) => m.highlights_count);
  const bestScoreDiff = pickBest((m) => m.score_my - m.score_opp);
  const longestMatch = pickBest((m) => m.duration_min);
  const fastestWin = pickBest((m) => (m.result === 'win' ? 1000 - m.duration_min : 0));

  const cards = [
    { label: "Eng ko'p o'ldirishlar", icon: Crosshair, val: bestKills ? `${bestKills.my_kills}` : '—', match: bestKills },
    {
      label: "Eng ko'p hedshotlar",
      icon: Target,
      val: bestHeadshots ? `${Math.round((bestHeadshots.my_kills * bestHeadshots.my_hs_pct) / 100)}` : '—',
      match: bestHeadshots,
    },
    { label: 'Eng yuqori HS%', icon: Award, val: bestHs ? `${bestHs.my_hs_pct}%` : '—', match: bestHs },
    {
      label: 'Eng yaxshi K/D',
      icon: Swords,
      val: bestKd ? (bestKd.my_deaths > 0 ? (bestKd.my_kills / bestKd.my_deaths).toFixed(2) : bestKd.my_kills.toFixed(2)) : '—',
      match: bestKd,
    },
    { label: 'Eng yuqori ADR', icon: Flame, val: bestAdr ? `${bestAdr.my_adr}` : '—', match: bestAdr },
    { label: 'Eng yuqori reyting', icon: Trophy, val: bestRating ? bestRating.my_rating.toFixed(2) : '—', match: bestRating },
    { label: "Eng ko'p assistlar", icon: Sparkles, val: bestAssists ? `${bestAssists.my_assists}` : '—', match: bestAssists },
    { label: 'Eng yuqori KAST%', icon: Shield, val: bestKast ? `${bestKast.my_kast_pct}%` : '—', match: bestKast },
    { label: "Eng ko'p kliplar", icon: Zap, val: bestHighlights ? `${bestHighlights.highlights_count}` : '—', match: bestHighlights },
    {
      label: 'Eng yirik g‘alaba farqi',
      icon: Trophy,
      val: bestScoreDiff ? `${bestScoreDiff.score_my}:${bestScoreDiff.score_opp}` : '—',
      match: bestScoreDiff,
    },
    { label: 'Eng uzun o‘yin', icon: Flame, val: longestMatch ? `${longestMatch.duration_min} daq` : '—', match: longestMatch },
    {
      label: 'Eng tezkor g‘alaba',
      icon: Zap,
      val: fastestWin && fastestWin.result === 'win' ? `${fastestWin.duration_min} daq` : '—',
      match: fastestWin && fastestWin.result === 'win' ? fastestWin : undefined,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Rekordlar</h1>
        <p className="text-xs md:text-sm opacity-60">
          Tahlil qilingan barcha o&apos;yinlardan eng yaxshi natijalaringiz. Matchni ochish uchun kartani bosing. · {matches.length} ta matchdan
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="fp-card p-10 text-center space-y-3">
          <p className="text-sm opacity-65">Rekordlar ko&apos;rinishi uchun kamida 1 ta `.dem` o&apos;yinini yuklang yoki FACEIT&apos;dan import qiling.</p>
          <Link to="/matches" className="fp-btn-primary inline-block px-5 py-2 text-xs">O&apos;yinlarga o&apos;tish</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            const inner = (
              <div className="fp-card p-5 space-y-3 hover:border-white/25 transition-colors h-full">
                <div className="flex items-center justify-between text-xs opacity-65">
                  <span>{c.label}</span>
                  <Icon className="w-4 h-4 text-[#60A5FA]" />
                </div>
                <div className="text-3xl font-semibold tabular-nums">{c.val}</div>
                {c.match && (
                  <div className="text-xs text-[#93C5FD]">
                    {c.match.map_name} ({c.match.score_my}:{c.match.score_opp}) &rarr;
                  </div>
                )}
              </div>
            );
            return c.match ? (
              <Link key={c.label} to={`/matches/${c.match.id}`} className="block">
                {inner}
              </Link>
            ) : (
              <div key={c.label}>{inner}</div>
            );
          })}
        </div>
      )}
    </div>
  );
};
