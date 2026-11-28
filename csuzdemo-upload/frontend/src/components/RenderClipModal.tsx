import React, { useMemo, useState } from 'react';
import { Clapperboard, Coins, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { HighlightItem, RenderMode, RenderOptions } from '../types';

interface RenderClipModalProps {
  matchId: string;
  mapName: string;
  highlight?: HighlightItem | null;
  onClose: () => void;
  onCreated: () => void;
}

export const RenderClipModal: React.FC<RenderClipModalProps> = ({
  matchId,
  mapName,
  highlight,
  onClose,
  onCreated,
}) => {
  const { user, remoteConfig, refreshUser } = useAuth();
  const [title, setTitle] = useState(highlight ? highlight.title : `${mapName} Highlight Compilation`);
  const [options, setOptions] = useState<RenderOptions>({
    mode: highlight ? 'single_highlight' : 'compilation',
    quality: '1080p',
    fps: 120,
    aspect: 'vertical',
    hud: 'player',
    xray: false,
    voice_chat: true,
    slow_mo: true,
    include_deaths: false,
    camera_shake: false,
    keycap_overlay: false,
    remove_watermark: false,
    telegram_delivery: false,
    music_track: 'Phonk Drift',
    skybox: 'Default',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const estimatedCost = useMemo(() => {
    const c = remoteConfig?.costs || {
      single_highlight: 2,
      compilation: 3,
      montage: 2,
      full_round: 6,
      full_game_per_round: 4,
      include_deaths: 1,
      quality_2k: 2,
      fps_240: 2,
      remove_watermark: 1,
      telegram_delivery: 1,
    };
    let total = c.single_highlight;
    if (options.mode === 'compilation') total = c.compilation;
    else if (options.mode === 'montage') total = c.montage;
    else if (options.mode === 'full_round') total = c.full_round;
    else if (options.mode === 'full_game') total = c.full_game_per_round * 4;

    if (options.include_deaths) total += c.include_deaths;
    if (options.quality === '2k') total += c.quality_2k;
    if (options.fps === 240) total += c.fps_240;
    if (options.remove_watermark) total += c.remove_watermark;
    if (options.telegram_delivery) total += c.telegram_delivery;
    return total;
  }, [options, remoteConfig]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/clips/render', {
        method: 'POST',
        body: JSON.stringify({
          match_id: matchId,
          highlight_id: highlight?.id || null,
          title,
          highlight_type: highlight?.type || 'ace',
          options,
          is_public: true,
        }),
      });
      await refreshUser();
      onCreated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="fp-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Clapperboard className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="text-lg font-black">Render MP4 Highlight</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl text-xs bg-[#FF453A]/15 text-[#FF453A] border border-[#FF453A]/30">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold opacity-70 mb-1">Clip Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold opacity-70 mb-1">Recording Mode</label>
              <select
                value={options.mode}
                onChange={(e) => setOptions({ ...options, mode: e.target.value as RenderMode })}
                className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                <option value="single_highlight">Single Highlight</option>
                <option value="compilation">Match Compilation</option>
                <option value="montage">Montage + Music</option>
                <option value="full_round">Full Round</option>
                <option value="full_game">Full Game</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold opacity-70 mb-1">Aspect Ratio</label>
              <select
                value={options.aspect}
                onChange={(e) => setOptions({ ...options, aspect: e.target.value as 'horizontal' | 'vertical' })}
                className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                <option value="vertical">Vertical 9:16 (Reels / Shorts)</option>
                <option value="horizontal">Horizontal 16:9 (YouTube)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold opacity-70 mb-1">Resolution</label>
              <select
                value={options.quality}
                onChange={(e) => setOptions({ ...options, quality: e.target.value as '720p' | '1080p' | '2k' })}
                className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                <option value="720p">720p HD</option>
                <option value="1080p">1080p Full HD</option>
                <option value="2k">2K QHD (+2 coins)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold opacity-70 mb-1">Frame Rate</label>
              <select
                value={options.fps}
                onChange={(e) => setOptions({ ...options, fps: Number(e.target.value) as 60 | 120 | 240 })}
                className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                <option value={60}>60 FPS</option>
                <option value={120}>120 FPS Smooth</option>
                <option value={240}>240 FPS Pro (+2 coins)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {(
              [
                ['voice_chat', 'Include Voice Chat'],
                ['slow_mo', 'Kill Slow-Motion'],
                ['xray', 'Enable X-Ray'],
                ['include_deaths', 'Include Deaths (+1)'],
                ['remove_watermark', 'No Watermark (+1)'],
                ['telegram_delivery', 'Send to Telegram (+1)'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 p-2.5 rounded-xl cursor-pointer"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              >
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(e) => setOptions({ ...options, [key]: e.target.checked })}
                  className="accent-[#60A5FA]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div
            className="flex items-center justify-between p-4 rounded-2xl"
            style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
          >
            <div>
              <div className="text-xs opacity-60">Render Cost</div>
              <div className="text-lg font-black text-[#FFD60A] inline-flex items-center gap-1.5">
                <Coins className="w-4 h-4" /> {estimatedCost} Coins
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs opacity-60">Your Balance</div>
              <div className="text-sm font-bold">{user?.coins ?? 0} Coins</div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="fp-btn-secondary px-5 py-2.5 text-xs">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || (user?.coins ?? 0) < estimatedCost}
              className="fp-btn-primary px-6 py-2.5 text-xs disabled:opacity-45"
            >
              {busy ? 'Enqueueing...' : `Start Render (${estimatedCost} Coins)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
