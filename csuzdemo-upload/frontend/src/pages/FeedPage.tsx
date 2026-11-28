import React, { useEffect, useState } from 'react';
import { Eye, Flame, Heart } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { RenderJobItem } from '../types';

export const FeedPage: React.FC = () => {
  const [items, setItems] = useState<RenderJobItem[]>([]);
  const [mapFilter, setMapFilter] = useState('all');

  const load = () => {
    apiFetch<{ items: RenderJobItem[] }>(`/feed?map=${mapFilter}`).then((res) => setItems(res.items));
  };

  useEffect(() => {
    load();
  }, [mapFilter]);

  const handleLike = async (id: string) => {
    const res = await apiFetch<{ id: string; likes: number }>(`/clips/${id}/like`, { method: 'POST' });
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, likes: res.likes, views: it.views + 1 } : it)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-black">Community Reels Feed</h1>
          <p className="text-xs md:text-sm opacity-65">Top CS2 highlights rendered by the CSUZDEMO community.</p>
        </div>

        <select
          value={mapFilter}
          onChange={(e) => setMapFilter(e.target.value)}
          className="px-3.5 py-2 rounded-full text-xs font-semibold outline-none cursor-pointer"
          style={{ background: 'var(--c-surface-1)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
        >
          <option value="all">All Maps</option>
          {['Mirage', 'Inferno', 'Dust2', 'Ancient', 'Anubis', 'Nuke'].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div key={item.id} className="fp-card overflow-hidden flex flex-col justify-between">
            <div className="h-44 bg-gradient-to-br from-[#00E5A0]/25 via-[#1C1C1E] to-[#0A84FF]/15 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-black/55 text-white">
                  {item.map_name}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#00E5A0] text-[#04130E]">
                  {item.highlight_type}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-white/85 font-semibold">
                <Flame className="w-4 h-4 text-[#00E5A0]" />
                <span>@{item.username}</span>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <h3 className="font-bold text-sm leading-snug">{item.title}</h3>
              <div className="flex items-center justify-between text-xs opacity-75">
                <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {item.views}</span>
                <button
                  type="button"
                  onClick={() => handleLike(item.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF453A]/15 text-[#FF453A] font-bold hover:bg-[#FF453A]/25 cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5" /> {item.likes}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
