import React, { useState } from 'react';
import { Activity, Clapperboard, Crosshair, Radio, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SQUAD = [
  { name: 'azizbek_uz', kd: '24 / 13', adr: 98, hs: '61%', rating: '1.41', me: true },
  { name: 'sardor_awp', kd: '20 / 14', adr: 84, hs: '43%', rating: '1.22', me: false },
  { name: 'bekzod_k', kd: '17 / 15', adr: 77, hs: '54%', rating: '1.08', me: false },
  { name: 'rustam99', kd: '14 / 17', adr: 68, hs: '48%', rating: '0.93', me: false },
];

export const HeroTacticalBoard: React.FC = () => {
  const [view, setView] = useState<'radar' | 'squad' | 'clips'>('radar');
  const navigate = useNavigate();

  return (
    <div className="fp-card overflow-hidden border-[#00E5A0]/25 bg-[#0B1220]">
      {/* Esports Broadcast Header Strip */}
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#0F1829]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[#00E5A0]/15 text-[#00E5A0] border border-[#00E5A0]/30">
            <Radio className="w-3 h-3 animate-pulse" /> TELEMETRY LIVE
          </span>
          <span className="text-xs font-mono font-bold text-white/85">DE_MIRAGE · FACEIT</span>
        </div>
        <div className="font-mono font-black text-sm">
          <span className="text-[#38BDF8]">13</span>
          <span className="mx-1.5 text-white/35">:</span>
          <span className="text-[#F59E0B]">9</span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="px-4 pt-3 flex gap-2">
        {(
          [
            ['radar', '2D Radar', Crosshair],
            ['squad', 'Top Fraggers', Activity],
            ['clips', 'Auto Clips', Clapperboard],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setView(id)}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              view === id
                ? 'bg-[#00E5A0] text-[#04130E]'
                : 'bg-[#162032] text-slate-300 hover:bg-[#1E2B42]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Main Panel */}
      <div className="p-4">
        {view === 'radar' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[#070D17] border border-white/10 p-3 relative overflow-hidden">
              <svg viewBox="0 0 320 175" className="w-full h-auto">
                <defs>
                  <pattern id="tacGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.08)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="320" height="175" fill="url(#tacGrid)" />
                <rect x="20" y="22" width="88" height="62" rx="8" fill="#111C2E" stroke="rgba(0,229,160,0.3)" />
                <rect x="128" y="48" width="64" height="74" rx="8" fill="#111C2E" stroke="rgba(148,180,220,0.2)" />
                <rect x="212" y="22" width="88" height="66" rx="8" fill="#111C2E" stroke="rgba(56,189,248,0.3)" />
                <rect x="108" y="132" width="104" height="30" rx="6" fill="#111C2E" stroke="rgba(245,158,11,0.25)" />
                <text x="44" y="56" fill="#00E5A0" fontSize="10" fontWeight="800" fontFamily="monospace">A SITE</text>
                <text x="149" y="88" fill="rgba(255,255,255,0.4)" fontSize="9" fontWeight="700" fontFamily="monospace">MID</text>
                <text x="236" y="58" fill="#38BDF8" fontSize="10" fontWeight="800" fontFamily="monospace">B SITE</text>
                <path d="M58 68 L145 78 L244 46" stroke="#00E5A0" strokeWidth="1.8" strokeDasharray="4 4" fill="none" />
                <circle cx="58" cy="68" r="5.5" fill="#38BDF8" stroke="#fff" strokeWidth="1.5" />
                <circle cx="88" cy="44" r="5.5" fill="#38BDF8" stroke="#fff" strokeWidth="1.5" />
                <circle cx="244" cy="46" r="5.5" fill="#F59E0B" stroke="#070B12" strokeWidth="1.5" />
                <circle cx="152" cy="145" r="5.5" fill="#F59E0B" stroke="#070B12" strokeWidth="1.5" />
              </svg>
            </div>

            {/* 4-Metric Telemetry Strip */}
            <div className="grid grid-cols-4 gap-2 text-center font-mono">
              {[
                { k: 'RATING', v: '1.41', c: '#00E5A0' },
                { k: 'ADR', v: '98', c: '#38BDF8' },
                { k: 'HS%', v: '61%', c: '#FACC15' },
                { k: 'TTD', v: '468ms', c: '#E2E8F0' },
              ].map((s) => (
                <div key={s.k} className="rounded-lg bg-[#121C2E] border border-white/8 py-2 px-1">
                  <div className="text-[9px] text-slate-400">{s.k}</div>
                  <div className="text-sm font-black" style={{ color: s.c }}>{s.v}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'squad' && (
          <div className="rounded-xl bg-[#070D17] border border-white/10 divide-y divide-white/8">
            {SQUAD.map((p) => (
              <div
                key={p.name}
                className={`px-3.5 py-2.5 flex items-center justify-between text-xs ${
                  p.me ? 'bg-[#00E5A0]/10' : ''
                }`}
              >
                <span className={`font-bold ${p.me ? 'text-[#00E5A0]' : 'text-white'}`}>{p.name}</span>
                <div className="flex items-center gap-4 font-mono">
                  <span className="text-slate-400">{p.kd}</span>
                  <span className="text-[#38BDF8]">{p.adr} ADR</span>
                  <span className="font-black text-[#00E5A0]">{p.rating}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {view === 'clips' && (
          <div className="space-y-2.5">
            {[
              { tag: 'ACE · R7', title: '5K A-Site Hold (M4A1-S)', meta: '1080p · 120 FPS · Reels 9:16' },
              { tag: 'CLUTCH · R14', title: '1v3 Post-Plant Retake', meta: '2K · 240 FPS · Telegram MP4' },
            ].map((c) => (
              <div
                key={c.tag}
                className="p-3 rounded-xl bg-[#121C2E] border border-white/10 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#00E5A0]">{c.tag}</span>
                  <div className="text-xs font-bold text-white">{c.title}</div>
                  <div className="text-[10px] text-slate-400">{c.meta}</div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="fp-btn-primary text-[11px] px-3 py-1.5"
                >
                  Render
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Telegram Delivery Strip */}
      <div className="px-4 py-2.5 border-t border-white/10 bg-[#0F1829] flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1.5 text-[#38BDF8] font-semibold">
          <Send className="w-3.5 h-3.5" /> @csuzdemo_bot auto-delivery
        </span>
        <span className="font-mono text-slate-400">Source 2 .dem native</span>
      </div>
    </div>
  );
};
