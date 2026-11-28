import React, { useState } from 'react';
import { Check, Plus, Shield, Sparkles, Swords, X } from 'lucide-react';

interface WeaponSlot {
  id: string;
  name: string;
  category: 'Special' | 'Rifles' | 'Pistols' | 'SMG';
  skins: Array<{ name: string; rarity: 'covert' | 'classified' | 'restricted' | 'contraband'; accent: string }>;
  svgPath: string;
}

const RARITY_STYLES: Record<string, { border: string; glow: string; badge: string }> = {
  contraband: { border: 'border-[#F59E0B]/50', glow: 'from-[#F59E0B]/20', badge: 'text-[#FCD34D] bg-[#F59E0B]/20' },
  covert: { border: 'border-[#EF4444]/45', glow: 'from-[#EF4444]/18', badge: 'text-[#FCA5A5] bg-[#EF4444]/20' },
  classified: { border: 'border-[#D946EF]/45', glow: 'from-[#D946EF]/18', badge: 'text-[#F0ABFC] bg-[#D946EF]/20' },
  restricted: { border: 'border-[#6366F1]/45', glow: 'from-[#6366F1]/18', badge: 'text-[#A5B4FC] bg-[#6366F1]/20' },
};

const WEAPON_SLOTS: WeaponSlot[] = [
  {
    id: 'gloves',
    name: 'Gloves',
    category: 'Special',
    skins: [
      { name: 'Sport Gloves | Vice', rarity: 'covert', accent: '#EC4899' },
      { name: 'Sport Gloves | Pandora’s Box', rarity: 'covert', accent: '#8B5CF6' },
      { name: 'Specialist Gloves | Crimson Kimono', rarity: 'covert', accent: '#EF4444' },
    ],
    svgPath: 'M18 14v28c0 6 4 10 10 10h24c6 0 10-4 10-10V22c0-3-2-5-5-5s-5 2-5 5v8h-4V12c0-3-2-5-5-5s-5 2-5 5v14h-4V10c0-3-2-5-5-5s-5 2-5 5v16h-4V14c0-3-2-5-5-5s-5 2-5 5z',
  },
  {
    id: 'knife',
    name: 'Knife',
    category: 'Special',
    skins: [
      { name: 'Karambit | Doppler Sapphire', rarity: 'covert', accent: '#3B82F6' },
      { name: 'Butterfly Knife | Fade', rarity: 'covert', accent: '#F59E0B' },
      { name: 'M9 Bayonet | Lore', rarity: 'covert', accent: '#EAB308' },
    ],
    svgPath: 'M14 44c8-2 16-8 26-18 10-10 18-16 28-14-4 8-12 18-24 28-10 8-18 12-26 12l-4-8z M14 44l-8 8 6 4 8-8',
  },
  {
    id: 'ak47',
    name: 'AK-47',
    category: 'Rifles',
    skins: [
      { name: 'Wild Lotus', rarity: 'covert', accent: '#10B981' },
      { name: 'Fire Serpent', rarity: 'covert', accent: '#34D399' },
      { name: 'Redline', rarity: 'classified', accent: '#EF4444' },
      { name: 'Vulcan', rarity: 'covert', accent: '#38BDF8' },
    ],
    svgPath: 'M6 34l16-4h28l18-2h18v5H72l-4 3H52l-3 14h-7l2-14H30l-5 10h-7l4-10-16 4v-6z',
  },
  {
    id: 'm4a1s',
    name: 'M4A1-S',
    category: 'Rifles',
    skins: [
      { name: 'Printstream', rarity: 'covert', accent: '#E2E8F0' },
      { name: 'Blue Phosphor', rarity: 'classified', accent: '#3B82F6' },
      { name: 'Hyper Beast', rarity: 'covert', accent: '#EC4899' },
    ],
    svgPath: 'M6 32h14l4-4h32v3h30v4H56l-2 3H44l-2 12h-6l1-12H24l-4 9h-6l3-9H6v-6z',
  },
  {
    id: 'm4a4',
    name: 'M4A4',
    category: 'Rifles',
    skins: [
      { name: 'Howl', rarity: 'contraband', accent: '#F59E0B' },
      { name: 'Asiimov', rarity: 'covert', accent: '#F97316' },
      { name: 'Neo-Noir', rarity: 'covert', accent: '#A855F7' },
    ],
    svgPath: 'M8 31h14l4-4h30v3h22v5H56l-2 3H45l-2 12h-6l1-12H25l-4 9h-6l3-9H8v-7z',
  },
  {
    id: 'awp',
    name: 'AWP',
    category: 'Rifles',
    skins: [
      { name: 'Dragon Lore', rarity: 'covert', accent: '#F59E0B' },
      { name: 'Gungnir', rarity: 'covert', accent: '#38BDF8' },
      { name: 'Asiimov', rarity: 'covert', accent: '#F97316' },
      { name: 'Fade', rarity: 'covert', accent: '#EC4899' },
    ],
    svgPath: 'M4 34h18l4-5h22v-5h12v5h30v4H52l-3 5H38l-2 9h-6l1-9H18l-14 3v-7z',
  },
  {
    id: 'ssg08',
    name: 'SSG 08',
    category: 'Rifles',
    skins: [
      { name: 'Blood in the Water', rarity: 'covert', accent: '#EF4444' },
      { name: 'Dragonfire', rarity: 'covert', accent: '#F97316' },
    ],
    svgPath: 'M6 34h18l5-4h20v-4h10v4h28v3H50l-2 4H36l-3 8h-5l2-8H6v-3z',
  },
  {
    id: 'deagle',
    name: 'Desert Eagle',
    category: 'Pistols',
    skins: [
      { name: 'Blaze', rarity: 'restricted', accent: '#F97316' },
      { name: 'Printstream', rarity: 'covert', accent: '#E2E8F0' },
      { name: 'Emerald Jörmungandr', rarity: 'restricted', accent: '#10B981' },
    ],
    svgPath: 'M22 24h46v10H46l-6 18h-12l5-18H22V24z',
  },
  {
    id: 'usps',
    name: 'USP-S',
    category: 'Pistols',
    skins: [
      { name: 'Kill Confirmed', rarity: 'covert', accent: '#EF4444' },
      { name: 'Printstream', rarity: 'covert', accent: '#E2E8F0' },
      { name: 'Neo-Noir', rarity: 'covert', accent: '#A855F7' },
    ],
    svgPath: 'M16 26h28v-2h34v7H44l-5 17h-11l4-15H16v-7z',
  },
  {
    id: 'glock',
    name: 'Glock-18',
    category: 'Pistols',
    skins: [
      { name: 'Fade', rarity: 'restricted', accent: '#EC4899' },
      { name: 'Gamma Doppler Emerald', rarity: 'covert', accent: '#10B981' },
      { name: 'Neo-Noir', rarity: 'covert', accent: '#A855F7' },
    ],
    svgPath: 'M24 25h42v9H46l-5 16h-11l4-16H24v-9z',
  },
];

export const LoadoutsPage: React.FC = () => {
  const [selectedSkins, setSelectedSkins] = useState<Record<string, number>>({
    gloves: 0,
    knife: 0,
    ak47: 0,
    m4a1s: 0,
    awp: 0,
    deagle: 0,
  });
  const [pickerSlot, setPickerSlot] = useState<WeaponSlot | null>(null);
  const [ctAgent, setCtAgent] = useState('Asl agentni saqlash');
  const [tAgent, setTAgent] = useState('Asl agentni saqlash');
  const [savedPresets, setSavedPresets] = useState<Array<{ name: string; count: number }>>([]);
  const [presetName, setPresetName] = useState('Pro Tournament Loadout');
  const [savedToast, setSavedToast] = useState(false);

  const handleSavePreset = () => {
    const count = Object.keys(selectedSkins).length;
    setSavedPresets((prev) => [{ name: presetName || 'Mening to‘plamim', count }, ...prev.filter((p) => p.name !== presetName)]);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Qurol to&apos;plamlari</h1>
          <p className="text-xs md:text-sm opacity-60">
            Klip yozish uchun CS2 agentlari va qurol skinlarini tanlang va saqlang.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="To'plam nomi"
            className="fp-pill px-4 py-2 text-xs bg-transparent outline-none w-48"
          />
          <button
            type="button"
            onClick={handleSavePreset}
            className="fp-btn-amber px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            {savedToast ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {savedToast ? 'Saqlandi' : 'To‘plamni saqlash'}
          </button>
        </div>
      </div>

      {/* Saved Presets Strip */}
      {savedPresets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {savedPresets.map((p) => (
            <span key={p.name} className="fp-pill px-3.5 py-1.5 text-xs inline-flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
              <strong>{p.name}</strong>
              <span className="opacity-55">({p.count} skin)</span>
            </span>
          ))}
        </div>
      )}

      {/* CT & T Agent Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="fp-card p-5 flex items-center justify-between gap-4 bg-gradient-to-r from-[#3B82F6]/12 via-transparent to-transparent">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#3B82F6]/20 border border-[#60A5FA]/35 flex items-center justify-center text-[#93C5FD]">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#93C5FD] font-semibold">CT agenti</div>
              <div className="text-sm font-semibold">{ctAgent}</div>
            </div>
          </div>
          <select
            value={ctAgent}
            onChange={(e) => setCtAgent(e.target.value)}
            className="fp-pill px-3 py-1.5 text-xs bg-transparent cursor-pointer"
          >
            <option value="Asl agentni saqlash" className="bg-[#111520]">Asl agentni saqlash</option>
            <option value="Cmdr. Davida 'Goggles' Fernandez" className="bg-[#111520]">Cmdr. Davida Fernandez</option>
            <option value="Special Agent Ava | FBI" className="bg-[#111520]">Special Agent Ava | FBI</option>
            <option value="Lt. Commander Ricksaw | NSWC" className="bg-[#111520]">Lt. Commander Ricksaw</option>
          </select>
        </div>

        <div className="fp-card p-5 flex items-center justify-between gap-4 bg-gradient-to-r from-[#F59E0B]/12 via-transparent to-transparent">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/20 border border-[#FBBF24]/35 flex items-center justify-center text-[#FDE68A]">
              <Swords className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#FDE68A] font-semibold">T agenti</div>
              <div className="text-sm font-semibold">{tAgent}</div>
            </div>
          </div>
          <select
            value={tAgent}
            onChange={(e) => setTAgent(e.target.value)}
            className="fp-pill px-3 py-1.5 text-xs bg-transparent cursor-pointer"
          >
            <option value="Asl agentni saqlash" className="bg-[#111520]">Asl agentni saqlash</option>
            <option value="Sir Bloody Miami Darryl" className="bg-[#111520]">Sir Bloody Miami Darryl</option>
            <option value="Number K | The Professionals" className="bg-[#111520]">Number K | Professionals</option>
            <option value="Elite Mr. Muhlik | Elite Crew" className="bg-[#111520]">Elite Mr. Muhlik</option>
          </select>
        </div>
      </div>

      {/* 10 Weapon Visual Skin Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {WEAPON_SLOTS.map((slot) => {
          const skinIdx = selectedSkins[slot.id];
          const skin = skinIdx !== undefined ? slot.skins[skinIdx] : null;
          const style = skin ? RARITY_STYLES[skin.rarity] : null;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => setPickerSlot(slot)}
              className={`fp-card p-4 text-left flex flex-col justify-between gap-3 cursor-pointer overflow-hidden relative bg-gradient-to-b ${
                style ? `${style.glow} via-transparent to-transparent ${style.border}` : 'from-white/[0.03] to-transparent'
              }`}
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold opacity-90">{slot.name}</span>
                {skin ? (
                  <span className={`px-2 py-0.5 rounded-full text-[9px] uppercase font-bold ${style?.badge}`}>
                    {skin.rarity}
                  </span>
                ) : (
                  <span className="opacity-45">Tanlanmagan</span>
                )}
              </div>

              {/* Precision CS2 Weapon Silhouette with Ambient Glow */}
              <div className="h-20 flex items-center justify-center relative">
                {skin && (
                  <div
                    className="absolute inset-4 rounded-full blur-2xl opacity-30"
                    style={{ backgroundColor: skin.accent }}
                  />
                )}
                <svg
                  viewBox="0 0 96 64"
                  className="w-full h-16 relative z-10 transition-transform duration-300 hover:scale-105"
                  fill="none"
                >
                  <path
                    d={slot.svgPath}
                    fill={skin ? skin.accent : 'rgba(255,255,255,0.22)'}
                    fillOpacity={skin ? 0.85 : 0.45}
                    stroke="rgba(255,255,255,0.65)"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>

              <div className="text-xs truncate font-medium opacity-85">
                {skin ? skin.name : '+ Skin tanlash'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Skin Picker Modal */}
      {pickerSlot && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="fp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">{pickerSlot.name} skinini tanlang</h3>
              <button type="button" onClick={() => setPickerSlot(null)} className="fp-pill p-1.5 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              {pickerSlot.skins.map((s, idx) => {
                const active = selectedSkins[pickerSlot.id] === idx;
                const st = RARITY_STYLES[s.rarity];
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => {
                      setSelectedSkins((prev) => ({ ...prev, [pickerSlot.id]: idx }));
                      setPickerSlot(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between cursor-pointer transition-all bg-gradient-to-r ${st.glow} to-transparent ${
                      active ? 'border-white/60 ring-1 ring-white/40' : st.border
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.accent }} />
                      <div>
                        <div className="text-sm font-semibold">{s.name}</div>
                        <div className="text-[10px] uppercase opacity-60">{s.rarity}</div>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#34D399]" />}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setSelectedSkins((prev) => {
                    const copy = { ...prev };
                    delete copy[pickerSlot.id];
                    return copy;
                  });
                  setPickerSlot(null);
                }}
                className="w-full py-2.5 rounded-2xl fp-btn-secondary text-xs"
              >
                Asl skinni saqlash (Olib tashlash)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
