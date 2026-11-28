import React, { useEffect, useState } from 'react';
import { Clapperboard, Coins, Download, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { TelegramConnectCard } from '../components/TelegramConnectCard';
import type { RenderJobItem } from '../types';

export const ClipsPage: React.FC = () => {
  const [clips, setClips] = useState<RenderJobItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadClips = () => {
    apiFetch<{ items: RenderJobItem[] }>('/clips')
      .then((res) => setClips(res.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadClips();
    const timer = window.setInterval(loadClips, 2500);
    return () => window.clearInterval(timer);
  }, []);

  const handleDelete = async (id: string) => {
    await apiFetch(`/clips/${id}`, { method: 'DELETE' });
    loadClips();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black">My Highlight Clips</h1>
          <p className="text-xs md:text-sm opacity-65">
            Live MP4 render queue. Active jobs progress automatically via the local render worker.
          </p>
        </div>
        <button type="button" onClick={loadClips} className="fp-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <TelegramConnectCard />

      {loading ? (
        <div className="fp-card p-10 text-center text-sm opacity-60">Loading clips...</div>
      ) : clips.length === 0 ? (
        <div className="fp-card p-10 text-center text-sm opacity-65">
          No clips rendered yet. Open any match and click "Render MP4" on a highlight!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clips.map((c) => (
            <div key={c.id} className="fp-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#00E5A0]/18 text-[#38BDF8]">
                      {c.map_name} · {c.highlight_type}
                    </span>
                    <span
                      className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        c.status === 'completed'
                          ? 'bg-[#30D158]/20 text-[#30D158]'
                          : c.status === 'failed'
                          ? 'bg-[#FF453A]/20 text-[#FF453A]'
                          : 'bg-[#FFD60A]/20 text-[#FFD60A]'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm">{c.title}</h3>
                </div>
                <span className="text-xs font-bold text-[#FFD60A] inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> {c.coin_cost}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] opacity-60">
                  <span>{c.options?.quality || '1080p'} · {c.options?.fps || 120} FPS · {c.options?.aspect || 'vertical'}</span>
                  <span className="font-mono">{c.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      c.status === 'completed' ? 'bg-[#30D158]' : 'bg-[#00E5A0]'
                    }`}
                    style={{ width: `${c.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] opacity-50">{new Date(c.created_at).toLocaleString()}</span>
                <div className="flex items-center gap-2">
                  {c.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => alert(`MP4 Ready: ${c.id}.mp4 (${c.options?.quality || '1080p'} ${c.options?.fps || 120}fps)`)}
                      className="fp-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Export MP4
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="p-2 rounded-full hover:bg-[#FF453A]/20 text-[#FF453A] cursor-pointer"
                    aria-label="Delete clip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
