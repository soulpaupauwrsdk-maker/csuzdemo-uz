import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Flame, Upload } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { MatchListItem } from '../types';

export const MatchesPage: React.FC = () => {
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [mapFilter, setMapFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ items: MatchListItem[] }>(`/matches?map=${mapFilter}&source=${sourceFilter}`)
      .then((res) => setMatches(res.items))
      .finally(() => setLoading(false));
  }, [mapFilter, sourceFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black">Matches</h1>
          <p className="text-xs md:text-sm opacity-65">
            Click any match to inspect 37 metrics, sortable scoreboard, 2D replay &amp; highlights.
          </p>
        </div>

        <Link to="/import" className="fp-btn-primary px-5 py-2.5 text-xs inline-flex items-center gap-2">
          <Upload className="w-4 h-4" /> Import .dem / Match
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5">
        <select
          value={mapFilter}
          onChange={(e) => setMapFilter(e.target.value)}
          className="px-3.5 py-2 rounded-full text-xs font-semibold outline-none cursor-pointer"
          style={{ background: 'var(--c-surface-1)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
        >
          <option value="all">All Maps</option>
          {['Mirage', 'Inferno', 'Dust2', 'Ancient', 'Anubis', 'Nuke', 'Overpass'].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3.5 py-2 rounded-full text-xs font-semibold outline-none cursor-pointer"
          style={{ background: 'var(--c-surface-1)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
        >
          <option value="all">All Sources</option>
          <option value="FACEIT">FACEIT</option>
          <option value="Premier">Premier</option>
          <option value="Upload">Manual Upload</option>
        </select>
      </div>

      {loading ? (
        <div className="fp-card p-10 text-center text-sm opacity-60">Loading matches...</div>
      ) : matches.length === 0 ? (
        <div className="fp-card p-10 text-center space-y-3">
          <p className="text-sm opacity-65">No matches match your current filter.</p>
          <Link to="/import" className="fp-btn-primary inline-block px-5 py-2 text-xs">Import Demo</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => (
            <Link
              key={m.id}
              to={`/matches/${m.id}`}
              className="fp-card p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#00E5A0]/50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ${
                    m.result === 'win'
                      ? 'bg-[#30D158]/16 text-[#30D158] border border-[#30D158]/30'
                      : 'bg-[#FF453A]/16 text-[#FF453A] border border-[#FF453A]/30'
                  }`}
                >
                  {m.result === 'win' ? 'W' : 'L'}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-base">{m.map_name}</span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/8 opacity-80">
                      {m.source}
                    </span>
                    <span className="font-mono font-black text-sm">
                      {m.score_my} : {m.score_opp}
                    </span>
                  </div>
                  <div className="text-xs opacity-60 mt-0.5">
                    {new Date(m.played_at).toLocaleDateString()} · {m.duration_min} min · {m.demo_size_mb} MB
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5">
                <div className="grid grid-cols-4 gap-4 text-center font-mono text-xs">
                  <div>
                    <div className="opacity-50 text-[10px]">K/D/A</div>
                    <div className="font-bold">{m.my_kills}/{m.my_deaths}/{m.my_assists}</div>
                  </div>
                  <div>
                    <div className="opacity-50 text-[10px]">ADR</div>
                    <div className="font-bold">{m.my_adr}</div>
                  </div>
                  <div>
                    <div className="opacity-50 text-[10px]">HS%</div>
                    <div className="font-bold">{m.my_hs_pct}%</div>
                  </div>
                  <div>
                    <div className="opacity-50 text-[10px]">2.1</div>
                    <div
                      className={`font-black ${
                        m.my_rating >= 1.15 ? 'text-[#30D158]' : m.my_rating >= 1.0 ? '' : 'text-[#38BDF8]'
                      }`}
                    >
                      {m.my_rating.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#00E5A0]/15 text-[#38BDF8]">
                    <Flame className="w-3 h-3" /> {m.highlights_count}
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-45" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
