import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Play, RotateCw } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { MatchListItem } from '../types';

export const Replay3DPage: React.FC = () => {
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [angle, setAngle] = useState(42);
  const [tilt, setTilt] = useState(54);
  const [selected, setSelected] = useState<string>('');

  useEffect(() => {
    apiFetch<{ items: MatchListItem[] }>('/matches').then((r) => {
      const list = r.items || [];
      setMatches(list);
      if (list[0]) setSelected(list[0].id);
    });
  }, []);

  const current = matches.find((m) => m.id === selected);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">3D Demo Ko&apos;rish</h1>
          <p className="text-xs md:text-sm opacity-60">O&apos;yinlaringizni 3D izometrik kamera burchagida ko&apos;zdan kechiring.</p>
        </div>

        {matches.length > 0 && (
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="px-4 py-2 rounded-full text-xs font-medium outline-none cursor-pointer"
            style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
          >
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.map_name} ({m.score_my}:{m.score_opp}) · {new Date(m.played_at).toLocaleDateString()}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="fp-card p-6 space-y-5 overflow-hidden">
        <div className="h-[340px] rounded-2xl bg-gradient-to-b from-[#0f172a]/70 to-[#05070c]/95 border border-white/10 flex items-center justify-center overflow-hidden relative">
          <div
            className="w-72 h-72 rounded-2xl border border-[#60A5FA]/40 bg-[#60A5FA]/10 relative transition-transform duration-300"
            style={{
              transform: `perspective(900px) rotateX(${tilt}deg) rotateZ(${angle}deg)`,
              boxShadow: '0 30px 70px rgba(0,0,0,0.65)',
            }}
          >
            <div className="absolute top-6 left-6 w-20 h-20 rounded-xl bg-white/10 border border-white/25 flex items-center justify-center text-xs font-semibold">
              A Site
            </div>
            <div className="absolute bottom-6 right-6 w-24 h-20 rounded-xl bg-white/10 border border-white/25 flex items-center justify-center text-xs font-semibold">
              B Site
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-xl bg-white/6 border border-white/15 flex items-center justify-center text-[10px] opacity-70">
              Mid
            </div>
            <span className="absolute top-12 left-16 w-3.5 h-3.5 rounded-full bg-[#60A5FA] shadow-[0_0_12px_#60A5FA]" />
            <span className="absolute bottom-14 right-14 w-3.5 h-3.5 rounded-full bg-[#FBBF24] shadow-[0_0_12px_#FBBF24]" />
          </div>

          <div className="absolute top-4 left-4 fp-pill px-3 py-1 text-xs inline-flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{current ? `${current.map_name} · ${current.score_my}:${current.score_opp}` : 'Demo tanlanmagan'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <div className="flex justify-between opacity-70">
              <span className="inline-flex items-center gap-1"><RotateCw className="w-3.5 h-3.5" /> Kamera burilishi</span>
              <span>{angle}°</span>
            </div>
            <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-[#60A5FA]" />
          </label>
          <label className="space-y-1">
            <div className="flex justify-between opacity-70">
              <span>Kamera qiyaligi</span>
              <span>{tilt}°</span>
            </div>
            <input type="range" min={20} max={75} value={tilt} onChange={(e) => setTilt(Number(e.target.value))} className="w-full accent-[#60A5FA]" />
          </label>
        </div>

        {current && (
          <Link to={`/matches/${current.id}`} className="fp-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs">
            <Play className="w-3.5 h-3.5" /> To&apos;liq 2D Replay &amp; Analitikaga o&apos;tish
          </Link>
        )}
      </div>
    </div>
  );
};
