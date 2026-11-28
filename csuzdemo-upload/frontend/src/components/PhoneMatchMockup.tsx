import React, { useState } from 'react';
import { Flame, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MOCK_PLAYERS = [
  { init: 'A', color: '#00E5A0', name: 'azizbek', kd: '24/14', rating: '1.38', hi: true },
  { init: 'S', color: '#0A84FF', name: 'sardor_awp', kd: '19/15', rating: '1.18', hi: false },
  { init: 'B', color: '#30D158', name: 'bekzod_k', kd: '17/16', rating: '1.05', hi: false },
  { init: 'R', color: '#BF5AF2', name: 'rustam99', kd: '15/17', rating: '0.94', hi: false },
  { init: 'D', color: '#64D2FF', name: 'daler_uz', kd: '12/18', rating: '0.86', hi: false },
];

export const PhoneMatchMockup: React.FC = () => {
  const [tab, setTab] = useState<'scoreboard' | 'rounds' | 'replay'>('scoreboard');
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-[330px] rounded-[42px] p-3 bg-[#121214] border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
      <div className="rounded-[34px] bg-[#0B0B0D] border border-white/8 overflow-hidden px-4 pt-3 pb-4">
        {/* Status bar + Dynamic island */}
        <div className="flex items-center justify-between text-[11px] font-semibold text-white/80 mb-3">
          <span>21:47</span>
          <div className="w-20 h-5 rounded-full bg-black border border-white/10" />
          <span className="text-[10px] text-white/60">5G</span>
        </div>

        <div className="text-xs font-medium text-[#38BDF8] mb-2">&lsaquo; Matches</div>

        {/* Map Score Banner */}
        <div className="relative rounded-2xl overflow-hidden p-4 mb-3 bg-gradient-to-br from-[#3a2818] via-[#221b14] to-[#141416] border border-white/10">
          <div className="flex justify-between items-start mb-2">
            <span className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-full bg-black/50 text-white/80">
              FACEIT
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#30D158]/20 text-[#30D158] border border-[#30D158]/30">
              Victory
            </span>
          </div>
          <div className="text-center my-1">
            <span className="text-3xl font-black tracking-tight text-white">13</span>
            <span className="text-xl font-bold text-white/40 mx-1.5">:</span>
            <span className="text-3xl font-black tracking-tight text-white/75">9</span>
          </div>
          <div className="text-[11px] font-bold tracking-widest uppercase text-white/85">MIRAGE</div>
        </div>

        {/* Segmented Control */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#1C1C1E] mb-3 text-[11px] font-semibold">
          {(['scoreboard', 'rounds', 'replay'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`py-1.5 rounded-full transition-colors cursor-pointer ${
                tab === item ? 'bg-[#3A3A3C] text-white' : 'text-white/55 hover:text-white/85'
              }`}
            >
              {item === 'scoreboard' ? 'Score' : item === 'rounds' ? 'Rounds' : '2D Replay'}
            </button>
          ))}
        </div>

        {/* Dynamic Tab Content */}
        {tab === 'scoreboard' && (
          <div className="rounded-2xl bg-[#161618] border border-white/6 divide-y divide-white/6 mb-3">
            {MOCK_PLAYERS.map((p) => (
              <div
                key={p.name}
                className={`flex items-center justify-between px-3 py-2 text-xs ${
                  p.hi ? 'bg-[#00E5A0]/12' : ''
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.init}
                  </span>
                  <span className="font-medium text-white/95">{p.name}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px]">
                  <span className="text-white/55">{p.kd}</span>
                  <span
                    className={`font-bold ${
                      Number(p.rating) >= 1.15
                        ? 'text-[#30D158]'
                        : Number(p.rating) >= 1.0
                        ? 'text-white/90'
                        : 'text-[#38BDF8]'
                    }`}
                  >
                    {p.rating}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'rounds' && (
          <div className="rounded-2xl bg-[#161618] border border-white/6 p-3 mb-3">
            <div className="text-[11px] text-white/55 mb-2">22 Rounds Timeline (CT vs T)</div>
            <div className="grid grid-cols-11 gap-1">
              {Array.from({ length: 22 }, (_, i) => {
                const win = i % 3 !== 1;
                return (
                  <div
                    key={i}
                    className={`h-6 rounded flex items-center justify-center text-[10px] font-bold ${
                      win ? 'bg-[#0A84FF]/25 text-[#64D2FF] border border-[#0A84FF]/40' : 'bg-[#D4A72C]/20 text-[#FFD60A] border border-[#D4A72C]/35'
                    }`}
                  >
                    {i + 1}
                  </div>
                );
              })}
            </div>
            <div className="mt-2.5 text-[11px] text-white/60 flex justify-between">
              <span>R7: Ace (5K)</span>
              <span className="text-[#30D158]">R14: 1v3 Clutch</span>
            </div>
          </div>
        )}

        {tab === 'replay' && (
          <div className="rounded-2xl bg-[#11151a] border border-white/8 p-3 mb-3 relative h-[168px] overflow-hidden">
            <svg viewBox="0 0 200 120" className="w-full h-full">
              <rect x="8" y="8" width="184" height="104" rx="10" fill="#171d24" stroke="rgba(255,255,255,0.08)" />
              <path d="M35 90 L75 55 L125 60 L165 30" stroke="#0A84FF" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
              <circle cx="75" cy="55" r="5" fill="#0A84FF" />
              <circle cx="125" cy="60" r="5" fill="#0A84FF" />
              <circle cx="152" cy="38" r="5" fill="#FFD60A" />
              <circle cx="144" cy="78" r="5" fill="#FFD60A" />
              <text x="20" y="25" fill="rgba(255,255,255,0.45)" fontSize="9" fontWeight="700">A SITE</text>
              <text x="148" y="102" fill="rgba(255,255,255,0.45)" fontSize="9" fontWeight="700">B SITE</text>
            </svg>
            <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] text-white/75">
              <span className="inline-flex items-center gap-1"><Play className="w-3 h-3 text-[#00E5A0]" /> Round 7 · 0:42</span>
              <span>1.0x</span>
            </div>
          </div>
        )}

        {/* Highlight CTA */}
        <div className="flex items-center justify-between rounded-2xl bg-[#1C1C1E] border border-white/8 p-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#00E5A0]/18 flex items-center justify-center text-[#00E5A0]">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Ace · Round 7</div>
              <div className="text-[10px] text-white/50">5 kills · M4A1-S</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="fp-btn-primary text-xs px-3.5 py-1.5"
          >
            Clip
          </button>
        </div>
      </div>
    </div>
  );
};
