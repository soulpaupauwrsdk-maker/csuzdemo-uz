import React, { useState } from 'react';
import { Copy, Crosshair, MapPin } from 'lucide-react';

const CALLOUTS: Record<string, string[]> = {
  Mirage: ['A Ramp', 'Palace', 'Tetris', 'Stairs', 'Jungle', 'Connector', 'Ticket', 'Window', 'Short', 'B Apartments', 'Van', 'Bench'],
  Inferno: ['Banana', 'Car', 'Coffins', 'CT Spawn', 'Apartments', 'Pit', 'Graveyard', 'Library', 'Arch', 'Mid', 'Boiler'],
  Dust2: ['Long Doors', 'Pit', 'Goose', 'Catwalk', 'Xbox', 'Mid Doors', 'B Tunnels', 'Window', 'Car', 'Back Plat'],
  Ancient: ['A Main', 'Donut', 'Temple', 'Mid', 'Red Room', 'Cave', 'Lane', 'Cheetah', 'B Ramp'],
};

export const ToolsPage: React.FC = () => {
  const [size, setSize] = useState(2.5);
  const [gap, setGap] = useState(-2);
  const [thickness, setThickness] = useState(1);
  const [color, setColor] = useState('#30D158');
  const [dot, setDot] = useState(false);
  const [map, setMap] = useState<keyof typeof CALLOUTS>('Mirage');
  const [copied, setCopied] = useState(false);

  const consoleCmd = `cl_crosshairsize ${size}; cl_crosshairgap ${gap}; cl_crosshairthickness ${thickness}; cl_crosshairdot ${dot ? 1 : 0}; cl_crosshairstyle 4;`;

  const copyCmd = () => {
    navigator.clipboard.writeText(consoleCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black">CS2 Player Tools</h1>
        <p className="text-xs md:text-sm opacity-65">Interactive Crosshair Lab and Active Duty Map Callouts.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crosshair Generator */}
        <div className="fp-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-[#00E5A0]" />
            <h2 className="font-bold text-lg">Crosshair Generator</h2>
          </div>

          <div className="h-44 rounded-2xl bg-gradient-to-br from-[#232830] to-[#111418] border border-white/10 relative flex items-center justify-center">
            <div className="relative">
              {/* Top */}
              <div
                style={{
                  position: 'absolute',
                  left: -thickness,
                  bottom: 4 + gap * 2,
                  width: thickness * 2,
                  height: size * 5,
                  backgroundColor: color,
                }}
              />
              {/* Bottom */}
              <div
                style={{
                  position: 'absolute',
                  left: -thickness,
                  top: 4 + gap * 2,
                  width: thickness * 2,
                  height: size * 5,
                  backgroundColor: color,
                }}
              />
              {/* Left */}
              <div
                style={{
                  position: 'absolute',
                  top: -thickness,
                  right: 4 + gap * 2,
                  height: thickness * 2,
                  width: size * 5,
                  backgroundColor: color,
                }}
              />
              {/* Right */}
              <div
                style={{
                  position: 'absolute',
                  top: -thickness,
                  left: 4 + gap * 2,
                  height: thickness * 2,
                  width: size * 5,
                  backgroundColor: color,
                }}
              />
              {dot && (
                <div
                  style={{
                    position: 'absolute',
                    left: -thickness,
                    top: -thickness,
                    width: thickness * 2,
                    height: thickness * 2,
                    backgroundColor: color,
                  }}
                />
              )}
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block">
              <div className="flex justify-between mb-1"><span>Size</span><span className="font-mono">{size}</span></div>
              <input type="range" min={1} max={6} step={0.5} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-[#00E5A0]" />
            </label>
            <label className="block">
              <div className="flex justify-between mb-1"><span>Gap</span><span className="font-mono">{gap}</span></div>
              <input type="range" min={-4} max={4} step={1} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full accent-[#00E5A0]" />
            </label>
            <label className="block">
              <div className="flex justify-between mb-1"><span>Thickness</span><span className="font-mono">{thickness}</span></div>
              <input type="range" min={0.5} max={3} step={0.5} value={thickness} onChange={(e) => setThickness(Number(e.target.value))} className="w-full accent-[#00E5A0]" />
            </label>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                {['#30D158', '#64D2FF', '#FFD60A', '#FF453A', '#FFFFFF'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${color === c ? 'border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={dot} onChange={(e) => setDot(e.target.checked)} className="accent-[#00E5A0]" />
                <span>Center Dot</span>
              </label>
            </div>
          </div>

          <div className="p-3 rounded-xl font-mono text-[11px] flex items-center justify-between gap-2" style={{ background: 'var(--c-surface-2)' }}>
            <code className="truncate">{consoleCmd}</code>
            <button type="button" onClick={copyCmd} className="fp-btn-primary px-3 py-1.5 text-[11px] shrink-0 inline-flex items-center gap-1">
              <Copy className="w-3 h-3" /> {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Map Callouts */}
        <div className="fp-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#00E5A0]" />
              <h2 className="font-bold text-lg">Map Callouts</h2>
            </div>
            <select
              value={map}
              onChange={(e) => setMap(e.target.value as keyof typeof CALLOUTS)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold outline-none"
              style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
            >
              {Object.keys(CALLOUTS).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {CALLOUTS[map].map((spot, idx) => (
              <div
                key={spot}
                className="p-3 rounded-xl text-xs font-semibold flex items-center gap-2"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              >
                <span className="w-5 h-5 rounded-full bg-[#00E5A0]/18 text-[#38BDF8] font-mono text-[10px] flex items-center justify-center">
                  {idx + 1}
                </span>
                <span>{spot}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
