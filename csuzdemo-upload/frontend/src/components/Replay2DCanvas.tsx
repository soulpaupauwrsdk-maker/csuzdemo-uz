import React, { useEffect, useRef, useState } from 'react';
import { Flame, Pause, Play, RotateCcw } from 'lucide-react';
import type { KillFeedItem } from '../types';

interface Replay2DCanvasProps {
  mapName: string;
  kills: KillFeedItem[];
  selectedRound: number;
  onSelectRound: (r: number) => void;
  totalRounds: number;
}

export const Replay2DCanvas: React.FC<Replay2DCanvasProps> = ({
  mapName,
  kills,
  selectedRound,
  onSelectRound,
  totalRounds,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [timeSec, setTimeSec] = useState(0);
  const [heatmapMode, setHeatmapMode] = useState(false);

  const roundKills = kills.filter((k) => k.round === selectedRound);

  useEffect(() => {
    setTimeSec(0);
  }, [selectedRound]);

  useEffect(() => {
    if (!playing || heatmapMode) return;
    const id = window.setInterval(() => {
      setTimeSec((prev) => (prev >= 100 ? 0 : prev + 0.8 * speed));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, speed, heatmapMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Tactical radar dark background
    ctx.fillStyle = '#0e1319';
    ctx.fillRect(0, 0, w, h);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 40; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Stylized tactical map geometry (A site, Mid, B site lanes)
    ctx.fillStyle = '#18212b';
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    const zones = [
      [55, 50, 175, 130],   // A Site
      [255, 115, 130, 145], // Mid
      [410, 50, 175, 135],  // B Site
      [110, 220, 135, 110], // A Ramp / Palace
      [395, 220, 150, 110], // B Apps
      [230, 310, 180, 75],  // T Spawn
      [230, 18, 180, 62],   // CT Spawn
    ];
    for (const [zx, zy, zw, zh] of zones) {
      ctx.beginPath();
      ctx.roundRect(zx, zy, zw, zh, 12);
      ctx.fill();
      ctx.stroke();
    }

    // Bombsite labels
    ctx.fillStyle = 'rgba(255,107,26,0.65)';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('A SITE', 115, 120);
    ctx.fillText('B SITE', 475, 120);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillText('MID', 308, 192);
    ctx.fillText('CT SPAWN', 288, 52);
    ctx.fillText('T SPAWN', 292, 352);
    ctx.fillText(mapName.toUpperCase(), 16, 26);

    if (heatmapMode) {
      // Draw kill/death density heatmap across the whole match
      for (const k of kills) {
        const px = (k.x / 100) * w;
        const py = (k.y / 100) * h;
        const grad = ctx.createRadialGradient(px, py, 2, px, py, 32);
        grad.addColorStop(0, k.killer_team === 'CT' ? 'rgba(10,132,255,0.38)' : 'rgba(255,107,26,0.42)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Animated 5v5 player positions interpolating from spawn to action
    const progress = timeSec / 100;
    const ctPlayers = [0, 1, 2, 3, 4].map((i) => ({
      name: `CT${i + 1}`,
      x: 260 + i * 28 + Math.sin(progress * 5 + i) * (i < 2 ? -120 : 120) * Math.min(1, progress * 1.6),
      y: 48 + progress * (95 + i * 24),
    }));
    const tPlayers = [0, 1, 2, 3, 4].map((i) => ({
      name: `T${i + 1}`,
      x: 260 + i * 28 + Math.cos(progress * 4 + i) * (i % 2 === 0 ? -135 : 135) * Math.min(1, progress * 1.5),
      y: 345 - progress * (165 + (i % 3) * 28),
    }));

    // Draw kill lines that have happened up to current timeSec
    for (const k of roundKills) {
      if (k.time_sec <= timeSec + 10) {
        const kx = (k.x / 100) * w;
        const ky = (k.y / 100) * h;
        const vx = (k.victim_x / 100) * w;
        const vy = (k.victim_y / 100) * h;

        ctx.strokeStyle = k.headshot ? 'rgba(255,107,26,0.85)' : 'rgba(255,255,255,0.45)';
        ctx.lineWidth = k.headshot ? 2.2 : 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(vx, vy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Victim X marker
        ctx.strokeStyle = '#FF453A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vx - 5, vy - 5);
        ctx.lineTo(vx + 5, vy + 5);
        ctx.moveTo(vx + 5, vy - 5);
        ctx.lineTo(vx - 5, vy + 5);
        ctx.stroke();
      }
    }

    // Draw CT dots
    for (const p of ctPlayers) {
      ctx.fillStyle = '#0A84FF';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw T dots
    for (const p of tPlayers) {
      ctx.fillStyle = '#FFD60A';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }, [mapName, kills, roundKills, timeSec, heatmapMode]);

  return (
    <div className="fp-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-base">
            {heatmapMode ? `Kill/Death Heatmap · ${mapName}` : `2D Tactical Replay · Round ${selectedRound}`}
          </h3>
          <p className="text-xs opacity-60">
            {heatmapMode ? `${kills.length} combat events plotted` : `${roundKills.length} kills in Round ${selectedRound}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHeatmapMode((v) => !v)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              heatmapMode ? 'bg-[#00E5A0] text-[#04130E]' : 'fp-btn-secondary'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            {heatmapMode ? 'Heatmap Active' : 'Show Heatmap'}
          </button>

          <select
            value={selectedRound}
            onChange={(e) => onSelectRound(Number(e.target.value))}
            className="text-xs font-semibold rounded-full px-3 py-1.5 outline-none cursor-pointer"
            style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
          >
            {Array.from({ length: totalRounds }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Round {i + 1}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--c-border)' }}>
        <canvas ref={canvasRef} width={640} height={400} className="w-full h-auto block" />
      </div>

      {!heatmapMode && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="fp-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={() => setTimeSec(0)}
            className="fp-btn-secondary p-2"
            aria-label="Restart round"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(timeSec)}
            onChange={(e) => setTimeSec(Number(e.target.value))}
            className="flex-1 accent-[#00E5A0] cursor-pointer"
          />

          <div className="flex items-center gap-1">
            {([0.5, 1, 2] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  speed === s ? 'bg-[#00E5A0] text-[#04130E]' : 'fp-pill opacity-70'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
