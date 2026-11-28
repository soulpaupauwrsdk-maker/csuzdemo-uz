import React, { useState } from 'react';
import { ArrowUpRight, Play, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PLAYERS = [
  { name: 'azizbek_uz', kd: '24 / 13', adr: 98, hs: '61%', rating: '1.41', me: true },
  { name: 'sardor_awp', kd: '20 / 14', adr: 84, hs: '43%', rating: '1.22', me: false },
  { name: 'bekzod_k', kd: '17 / 15', adr: 77, hs: '54%', rating: '1.08', me: false },
  { name: 'rustam99', kd: '14 / 17', adr: 68, hs: '48%', rating: '0.93', me: false },
];

export const HeroTacticalBoard: React.FC = () => {
  const [view, setView] = useState<'overview' | 'scoreboard' | 'clips'>('overview');
  const navigate = useNavigate();

  return (
    <div className="fp-card overflow-hidden">
      {/* Subtle macOS-style Glass Window Header */}
      <div
        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b"
        style={{ borderColor: 'var(--c-separator)' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
          </div>
          <span className="text-xs font-medium opacity-75">Mirage · FACEIT</span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#34D399]/15 text-[#34D399]">
            13 : 9
          </span>
        </div>

        {/* Liquid Glass Segmented Control */}
        <div
          className="inline-flex p-1 rounded-full gap-1"
          style={{
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {(
            [
              ['overview', '2D Xarita'],
              ['scoreboard', 'Jadval'],
              ['clips', 'Kliplar'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                view === id
                  ? 'bg-white text-[#090B10] shadow-sm'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Window Body */}
      <div className="p-5 md:p-6">
        {view === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div
              className="md:col-span-7 rounded-2xl p-4 relative overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, rgba(255,255,255,0.05), rgba(0,0,0,0.28))',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <svg viewBox="0 0 320 170" className="w-full h-auto">
                <rect x="20" y="20" width="88" height="62" rx="14" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" />
                <rect x="128" y="44" width="64" height="74" rx="14" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" />
                <rect x="212" y="20" width="88" height="66" rx="14" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" />
                <rect x="108" y="128" width="104" height="28" rx="10" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)" />
                <text x="48" y="55" fill="rgba(255,255,255,0.55)" fontSize="10" fontWeight="600">A Site</text>
                <text x="150" y="84" fill="rgba(255,255,255,0.35)" fontSize="9" fontWeight="600">Mid</text>
                <text x="242" y="56" fill="rgba(255,255,255,0.55)" fontSize="10" fontWeight="600">B Site</text>
                <path d="M58 64 Q 140 82 244 46" stroke="rgba(96,165,250,0.65)" strokeWidth="1.8" strokeDasharray="4 4" fill="none" />
                <circle cx="58" cy="64" r="5" fill="#60A5FA" stroke="#fff" strokeWidth="1.5" />
                <circle cx="88" cy="42" r="5" fill="#60A5FA" stroke="#fff" strokeWidth="1.5" />
                <circle cx="244" cy="46" r="5" fill="#FBBF24" stroke="#090B10" strokeWidth="1.5" />
                <circle cx="152" cy="142" r="5" fill="#FBBF24" stroke="#090B10" strokeWidth="1.5" />
              </svg>
            </div>

            <div className="md:col-span-5 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Rating 2.1', val: '1.41' },
                  { label: 'ADR', val: '98' },
                  { label: 'Headshot', val: '61%' },
                  { label: 'KAST', val: '82%' },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-2xl p-3.5"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <div className="text-[11px] opacity-55 mb-0.5">{m.label}</div>
                    <div className="text-lg font-semibold tabular-nums">{m.val}</div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full fp-btn-secondary py-2.5 px-4 text-xs inline-flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <Play className="w-3.5 h-3.5 text-[#60A5FA]" /> Ace · 7-raund (M4A1-S)
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </button>
            </div>
          </div>
        )}

        {view === 'scoreboard' && (
          <div className="divide-y" style={{ borderColor: 'var(--c-separator)' }}>
            {PLAYERS.map((p) => (
              <div
                key={p.name}
                className={`py-3 px-3 rounded-xl flex items-center justify-between text-xs ${
                  p.me ? 'bg-white/8' : ''
                }`}
              >
                <span className="font-medium">{p.name}</span>
                <div className="flex items-center gap-5 tabular-nums">
                  <span className="opacity-65">{p.kd}</span>
                  <span className="opacity-75">{p.adr} ADR</span>
                  <span className="font-semibold text-[#60A5FA]">{p.rating}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {view === 'clips' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { tag: 'Ace · 7-raund', title: '5K A-Site Hold (M4A1-S)', meta: '1080p · 120 FPS · Vertikal' },
              { tag: 'Clutch · 14-raund', title: '1v3 Post-Plant Retake', meta: '2K · 240 FPS · Telegram MP4' },
            ].map((c) => (
              <div
                key={c.tag}
                className="p-4 rounded-2xl flex items-center justify-between gap-3"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div>
                  <div className="text-[11px] text-[#60A5FA] font-medium mb-0.5">{c.tag}</div>
                  <div className="text-xs font-semibold">{c.title}</div>
                  <div className="text-[11px] opacity-55 mt-0.5">{c.meta}</div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="fp-btn-primary text-xs px-3.5 py-1.5"
                >
                  Klip
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subtle Footer Bar */}
      <div
        className="px-5 py-3 border-t flex items-center justify-between text-xs opacity-65"
        style={{ borderColor: 'var(--c-separator)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5 text-[#60A5FA]" /> @csuzdemo_bot orqali tayyor MP4
        </span>
        <span>Source 2 .dem</span>
      </div>
    </div>
  );
};
