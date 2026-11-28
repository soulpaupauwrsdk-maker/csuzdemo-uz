import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Eye,
  Play,
  RefreshCw,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { TelegramConnectCard } from '../components/TelegramConnectCard';
import { getMapImage } from '../utils/cs2Maps';
import type { RenderJobItem } from '../types';

const TYPE_FILTERS = [
  { id: 'all', label: 'Hammasi' },
  { id: 'ace', label: 'Ace' },
  { id: '4k', label: '4K' },
  { id: '3k', label: '3K' },
  { id: 'clutch', label: 'Klatch' },
  { id: 'ninja', label: 'Ninja-defuse' },
  { id: 'compilation', label: 'Kompilyatsiya' },
];

const MAP_GRADIENTS: Record<string, string> = {
  Mirage: 'from-[#473422]/85 via-[#1c1a1c]/80 to-[#0d111a]/95',
  Dust2: 'from-[#4a3b24]/85 via-[#1e1b18]/80 to-[#0d111a]/95',
  Inferno: 'from-[#422520]/85 via-[#1b171c]/80 to-[#0d111a]/95',
  Ancient: 'from-[#1f3b32]/85 via-[#151e22]/80 to-[#0d111a]/95',
  Anubis: 'from-[#28364a]/85 via-[#161b26]/80 to-[#0d111a]/95',
  Nuke: 'from-[#1f3147]/85 via-[#141a24]/80 to-[#0d111a]/95',
};

export const ClipsPage: React.FC = () => {
  const [clips, setClips] = useState<RenderJobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'rendering' | 'completed'>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'private'>('all');
  const [mapFilter, setMapFilter] = useState('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [previewClip, setPreviewClip] = useState<RenderJobItem | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('csuzdemo_fav_clips') || '[]');
    } catch {
      return [];
    }
  });

  const loadClips = () => {
    apiFetch<{ items: RenderJobItem[] }>('/clips')
      .then((res) => setClips(res.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadClips();
    const timer = window.setInterval(loadClips, 3000);
    return () => window.clearInterval(timer);
  }, []);

  const toggleFav = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('csuzdemo_fav_clips', JSON.stringify(next));
      return next;
    });
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/clips/${id}`, { method: 'DELETE' });
    loadClips();
  };

  const filtered = useMemo(() => {
    return clips.filter((c) => {
      if (onlyFavorites && !favorites.includes(c.id)) return false;
      if (typeFilter !== 'all' && c.highlight_type !== typeFilter && c.mode !== typeFilter) return false;
      if (statusFilter === 'completed' && c.status !== 'completed') return false;
      if (statusFilter === 'rendering' && c.status === 'completed') return false;
      if (visibilityFilter === 'public' && !c.is_public) return false;
      if (visibilityFilter === 'private' && c.is_public) return false;
      if (mapFilter !== 'all' && c.map_name !== mapFilter) return false;
      return true;
    });
  }, [clips, onlyFavorites, favorites, typeFilter, statusFilter, visibilityFilter, mapFilter]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl md:text-3xl font-semibold">Kliplar</h1>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              onlyFavorites ? 'bg-white text-[#090B10]' : 'fp-pill opacity-80 hover:opacity-100'
            }`}
          >
            <Star className="w-3.5 h-3.5" /> Sevimlilar
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs opacity-70">
          <span>Jami: {filtered.length} ta klip</span>
          <button type="button" onClick={loadClips} className="fp-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Yangilash
          </button>
        </div>
      </div>

      {/* Type Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTypeFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all ${
              typeFilter === f.id
                ? 'bg-white text-[#090B10]'
                : 'fp-pill opacity-75 hover:opacity-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Status + Visibility + Map Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="opacity-55">Holat:</span>
          {(
            [
              ['all', 'Hammasi'],
              ['rendering', 'Jarayonda'],
              ['completed', 'Tayyor'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`px-3 py-1 rounded-full font-medium cursor-pointer ${
                statusFilter === id ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70'
              }`}
            >
              {label}
            </button>
          ))}

          <span className="opacity-30 mx-1">|</span>
          <span className="opacity-55">Ko&apos;rinish:</span>
          {(
            [
              ['all', 'Hammasi'],
              ['public', 'Umumiy'],
              ['private', 'Shaxsiy'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setVisibilityFilter(id)}
              className={`px-3 py-1 rounded-full font-medium cursor-pointer ${
                visibilityFilter === id ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={mapFilter}
          onChange={(e) => setMapFilter(e.target.value)}
          className="px-3.5 py-1.5 rounded-full text-xs font-medium outline-none cursor-pointer"
          style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
        >
          <option value="all">Barcha xaritalar</option>
          {['Mirage', 'Dust2', 'Inferno', 'Ancient', 'Anubis', 'Nuke'].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {/* Clips Grid */}
      {loading ? (
        <div className="fp-card p-10 text-center text-sm opacity-60">Yuklanmoqda...</div>
      ) : filtered.length === 0 ? (
        <div className="fp-card p-10 text-center space-y-3">
          <p className="text-sm opacity-65">Hozircha bu filtr bo&apos;yicha klip yo&apos;q. O&apos;yinlaringizdan biriga kirib klip yarating!</p>
          <Link to="/matches" className="fp-btn-primary inline-block px-5 py-2 text-xs">
            O&apos;yinlarga o&apos;tish
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((c) => {
            const isFav = favorites.includes(c.id);
            const grad = MAP_GRADIENTS[c.map_name] || MAP_GRADIENTS.Mirage;
            return (
              <div key={c.id} className="fp-card overflow-hidden flex flex-col">
                {/* Visual Preview Area */}
                <div className={`relative h-52 p-3.5 bg-gradient-to-br ${grad} flex flex-col justify-between overflow-hidden`}>
                  <img
                    src={getMapImage(c.map_name)}
                    alt={c.map_name}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover opacity-45"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090c12]/90 via-black/35 to-black/45" />
                  {/* Top Overlay Controls */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white text-[#090B10]">
                        + Reels
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-medium fp-glass inline-flex items-center gap-1">
                        <Send className="w-3 h-3 text-[#60A5FA]" /> {c.coin_cost}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/matches/${c.match_id}`}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold fp-glass hover:bg-white/20"
                        title="2D Replay"
                      >
                        2D
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleFav(c.id)}
                        className={`p-1.5 rounded-full fp-glass cursor-pointer ${isFav ? 'text-[#FACC15]' : 'opacity-75'}`}
                        aria-label="Favorite"
                      >
                        <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {/* Center Play / Progress */}
                  <div className="relative z-10 flex flex-col items-center justify-center gap-2">
                    {c.status === 'completed' ? (
                      <button
                        type="button"
                        onClick={() => setPreviewClip(c)}
                        className="w-12 h-12 rounded-full fp-glass flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                      >
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </button>
                    ) : (
                      <div className="w-44 space-y-1.5 text-center">
                        <span className="text-xs font-medium">Render: {c.progress}%</span>
                        <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div className="h-full bg-[#60A5FA] transition-all" style={{ width: `${c.progress}%` }} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom Overlay Controls */}
                  <div className="relative z-10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="p-1.5 rounded-xl bg-black/45 hover:bg-[#FB7185]/30 text-[#FB7185] cursor-pointer"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-2">
                      {c.status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => setPreviewClip(c)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-medium fp-glass inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> MP4
                        </button>
                      )}
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-mono bg-black/60">
                        {c.options?.fps || 120}fps
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Metadata Footer */}
                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm leading-snug">{c.title}</h3>
                    <span className="text-[11px] opacity-55 shrink-0 inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> {c.views}
                    </span>
                  </div>

                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#60A5FA]/15 text-[#93C5FD]">
                      {c.highlight_type}
                    </span>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between text-xs" style={{ borderColor: 'var(--c-separator)' }}>
                    <span className="font-semibold text-[#34D399]">{c.status === 'completed' ? 'Tayyor' : 'Jarayonda'}</span>
                    <span className="font-medium opacity-85">{c.map_name}</span>
                    <span className="opacity-55">{new Date(c.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Telegram Connect Glass Banner */}
      <TelegramConnectCard />

      {/* Liquid Glass Clip Preview Modal */}
      {previewClip && (
        <div
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewClip(null)}
        >
          <div
            className="fp-card max-w-xl w-full overflow-hidden shadow-2xl"
            style={{ background: 'rgba(13, 17, 26, 0.96)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-72 bg-black overflow-hidden">
              <video
                key={previewClip.id}
                src={`/api/clips/${previewClip.id}/download`}
                poster={getMapImage(previewClip.map_name)}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPreviewClip(null)}
                className="absolute top-3 right-3 p-2 rounded-full fp-glass cursor-pointer z-10"
                aria-label="Yopish"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-4 flex items-center justify-between gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#60A5FA]/20 text-[#93C5FD]">
                  {previewClip.highlight_type} · {previewClip.map_name}
                </span>
                <h3 className="text-base font-bold mt-1">{previewClip.title}</h3>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-white/8">
                {previewClip.options?.quality || '1080p'} · {previewClip.options?.fps || 120} FPS
              </span>
            </div>

            <div className="p-5 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={`/matches/${previewClip.match_id}`}
                className="fp-btn-secondary px-4 py-2 text-xs"
              >
                2D o&apos;yin tahliliga o&apos;tish
              </Link>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/clips/${previewClip.id}/download?dl=1`}
                  download
                  className="fp-btn-amber px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> MP4 yuklab olish
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewClip(null)}
                  className="fp-btn-secondary px-4 py-2 text-xs"
                >
                  Yopish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
