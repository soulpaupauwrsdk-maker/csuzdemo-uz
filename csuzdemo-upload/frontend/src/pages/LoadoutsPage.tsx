import React, { useState } from 'react';
import { Check } from 'lucide-react';

const LOADOUTS = {
  CT: {
    Pistols: ['USP-S', 'P250', 'Five-SeveN', 'Desert Eagle', 'Dual Berettas'],
    MidTier: ['MP9', 'MAG-7', 'XM1014', 'MP7', 'P90'],
    Rifles: ['FAMAS', 'M4A1-S', 'M4A4', 'SSG 08', 'AWP'],
  },
  T: {
    Pistols: ['Glock-18', 'P250', 'Tec-9', 'Desert Eagle', 'Dual Berettas'],
    MidTier: ['MAC-10', 'XM1014', 'MP7', 'UMP-45', 'P90'],
    Rifles: ['Galil AR', 'AK-47', 'SG 553', 'SSG 08', 'AWP'],
  },
};

export const LoadoutsPage: React.FC = () => {
  const [side, setSide] = useState<'CT' | 'T'>('CT');
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">Qurol to&apos;plamlari</h1>
          <p className="text-xs md:text-sm opacity-60">Kliplar render qilinganda ko&apos;rinadigan CT va T qurol to&apos;plami sozlamalari.</p>
        </div>

        <div className="inline-flex p-1 rounded-full fp-glass gap-1">
          {(['CT', 'T'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSide(s)}
              className={`px-5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                side === s ? 'bg-white text-[#090B10]' : 'opacity-70'
              }`}
            >
              {s} Tomon
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {Object.entries(LOADOUTS[side]).map(([cat, weapons]) => (
          <div key={cat} className="fp-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#93C5FD]">{cat}</h2>
            <div className="space-y-2">
              {weapons.map((w) => (
                <div
                  key={w}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <span>{w}</span>
                  <Check className="w-3.5 h-3.5 text-[#34D399]" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        }}
        className="fp-btn-primary px-6 py-2.5 text-xs"
      >
        {saved ? 'Saqlandi ✓' : 'To‘plamni saqlash'}
      </button>
    </div>
  );
};
