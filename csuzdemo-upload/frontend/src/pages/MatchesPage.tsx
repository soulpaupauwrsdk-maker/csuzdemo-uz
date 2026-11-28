import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  Clapperboard,
  Cloud,
  CloudOff,
  Coins,
  ExternalLink,
  FileUp,
  Layers,
  Link2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { getMapImage } from '../utils/cs2Maps';
import type { MatchListItem } from '../types';

const MAP_EMBLEMS: Record<string, { abbr: string; grad: string; glow: string; border: string; rowBg: string; glyph: string }> = {
  Mirage: {
    abbr: 'MRG',
    grad: 'from-[#ef4444]/35 via-[#f97316]/25 to-[#7f1d1d]/40',
    glow: 'shadow-[0_0_18px_rgba(239,68,68,0.28)]',
    border: 'border-[#f87171]/40 text-[#fecaca]',
    rowBg: 'from-[#ef4444]/10',
    glyph: 'M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z',
  },
  Dust2: {
    abbr: 'D2',
    grad: 'from-[#f59e0b]/35 via-[#d97706]/25 to-[#78350f]/40',
    glow: 'shadow-[0_0_18px_rgba(245,158,11,0.28)]',
    border: 'border-[#fbbf24]/40 text-[#fef3c7]',
    rowBg: 'from-[#f59e0b]/10',
    glyph: 'M12 2l2.6 6.2L21 9l-4.8 4.2 1.4 6.5L12 16.4 6.4 19.7l1.4-6.5L3 9l6.4-.8L12 2z',
  },
  Ancient: {
    abbr: 'ANC',
    grad: 'from-[#10b981]/35 via-[#059669]/25 to-[#064e3b]/40',
    glow: 'shadow-[0_0_18px_rgba(16,185,129,0.28)]',
    border: 'border-[#34d399]/40 text-[#d1fae5]',
    rowBg: 'from-[#10b981]/10',
    glyph: 'M12 3l9 16H3L12 3zm0 5.5L7.5 16h9L12 8.5z',
  },
  Inferno: {
    abbr: 'INF',
    grad: 'from-[#f97316]/35 via-[#ea580c]/25 to-[#7c2d12]/40',
    glow: 'shadow-[0_0_18px_rgba(249,115,22,0.28)]',
    border: 'border-[#fb923c]/40 text-[#ffedd5]',
    rowBg: 'from-[#f97316]/10',
    glyph: 'M12 2c2 4 6 5.5 6 10a6 6 0 11-12 0c0-2.5 1.2-4.8 3-6.5.2 2 1.2 3 2.2 3.2C10.5 6 11 4 12 2z',
  },
  Anubis: {
    abbr: 'ANB',
    grad: 'from-[#38bdf8]/35 via-[#0284c7]/25 to-[#0c4a6e]/40',
    glow: 'shadow-[0_0_18px_rgba(56,189,248,0.28)]',
    border: 'border-[#38bdf8]/40 text-[#e0f2fe]',
    rowBg: 'from-[#38bdf8]/10',
    glyph: 'M12 3l8 6-3 12H7L4 9l8-6z',
  },
  Nuke: {
    abbr: 'NUK',
    grad: 'from-[#6366f1]/35 via-[#4f46e5]/25 to-[#312e81]/40',
    glow: 'shadow-[0_0_18px_rgba(99,102,241,0.28)]',
    border: 'border-[#818cf8]/40 text-[#e0e7ff]',
    rowBg: 'from-[#6366f1]/10',
    glyph: 'M12 12m-3 0a3 3 0 106 0 3 3 0 10-6 0M12 2v5M12 17v5M4.2 6.5l4.3 2.5M15.5 15l4.3 2.5M19.8 6.5L15.5 9M8.5 15l-4.3 2.5',
  },
  Overpass: {
    abbr: 'OVP',
    grad: 'from-[#a855f7]/35 via-[#7e22ce]/25 to-[#581c87]/40',
    glow: 'shadow-[0_0_18px_rgba(168,85,247,0.28)]',
    border: 'border-[#c084fc]/40 text-[#f3e8ff]',
    rowBg: 'from-[#a855f7]/10',
    glyph: 'M3 15c3-6 15-6 18 0M6 15v5M18 15v5M12 12v8',
  },
};

const MapCrest: React.FC<{ mapName: string }> = ({ mapName }) => {
  return (
    <div className="w-[74px] h-[46px] rounded-xl border border-white/15 shrink-0 relative overflow-hidden bg-black/60 shadow-md">
      <img
        src={getMapImage(mapName)}
        alt={mapName}
        loading="lazy"
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
    </div>
  );
};

interface HighlightTeaser {
  type: string;
  label: string;
}

interface DiscoveredMatch {
  id: string;
  external_id: string;
  source: string;
  map_name: string;
  score_my: number;
  score_opp: number;
  result: 'win' | 'loss' | 'draw';
  played_at: string;
  room_url: string | null;
  demo_url: string | null;
  my_kills?: number | null;
  my_deaths?: number | null;
  my_assists?: number | null;
  my_adr?: number | null;
  highlights_teaser_json?: string | null;
}

function parseTeasers(raw?: string | null): HighlightTeaser[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HighlightTeaser[]) : [];
  } catch {
    return [];
  }
}

function getDateGroupLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400_000);
  if (diffDays <= 0) return 'Bugun';
  if (diffDays === 1) return 'Kecha';
  return d.toLocaleDateString('ru-RU');
}

export const MatchesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category');
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [unparsed, setUnparsed] = useState<DiscoveredMatch[]>([]);
  const [category, setCategoryState] = useState<'all' | 'uploaded' | 'unparsed'>(
    initialCat === 'uploaded' || initialCat === 'unparsed' ? initialCat : 'all'
  );
  const setCategory = (next: 'all' | 'uploaded' | 'unparsed') => {
    setCategoryState(next);
    setSearchParams({ category: next }, { replace: true });
  };
  const [sourceFilter, setSourceFilter] = useState('all');
  const [mapFilter, setMapFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'rating'>('newest');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({});

  // Built-in Demo Upload Modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [demoUrl, setDemoUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const [autoSynced, setAutoSynced] = useState(false);

  const loadMatches = async (allowAutoSync = false) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ items: MatchListItem[]; unparsed?: DiscoveredMatch[] }>('/matches');
      const items = res.items || [];
      const disc = res.unparsed || [];
      setMatches(items);
      setUnparsed(disc);

      if (allowAutoSync && !autoSynced && items.length === 0 && disc.length === 0) {
        setAutoSynced(true);
        setSyncing(true);
        try {
          await apiFetch<{ message: string }>('/matches/sync', { method: 'POST' });
          const refreshed = await apiFetch<{ items: MatchListItem[]; unparsed?: DiscoveredMatch[] }>('/matches');
          setMatches(refreshed.items || []);
          setUnparsed(refreshed.unparsed || []);
        } catch {
          // Silent on background auto-sync; user can still click Sinxronlash manually
        } finally {
          setSyncing(false);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMatches(true);
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>('/matches/sync', { method: 'POST' });
      setNotice({ type: 'ok', text: res.message });
      await loadMatches(false);
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setSyncing(false);
    }
  };

  const [importingId, setImportingId] = useState<string | null>(null);

  const handleDirectImport = async (row: DiscoveredMatch) => {
    setImportingId(row.id);
    setNotice(null);
    try {
      const res = await apiFetch<{ id: string }>(`/matches/import/discovered/${encodeURIComponent(row.id)}`, {
        method: 'POST',
      });
      navigate(`/matches/${res.id}`);
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setImportingId(null);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setNotice(null);
    try {
      if (uploadFile) {
        const form = new FormData();
        form.append('demo', uploadFile);
        const res = await apiFetch<{ id: string; message: string }>('/matches/import/upload', {
          method: 'POST',
          body: form,
        });
        setUploadOpen(false);
        setUploadFile(null);
        navigate(`/matches/${res.id}`);
      } else if (demoUrl.trim()) {
        const res = await apiFetch<{ id: string; message: string }>('/matches/import/url', {
          method: 'POST',
          body: JSON.stringify({ url: demoUrl.trim() }),
        });
        setUploadOpen(false);
        setDemoUrl('');
        navigate(`/matches/${res.id}`);
      }
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const counts = useMemo(() => {
    const all = [...matches, ...unparsed];
    return {
      total: all.length,
      uploaded: matches.length,
      unparsed: unparsed.length,
      faceit: all.filter((x) => x.source.toLowerCase() === 'faceit').length,
      premier: all.filter((x) => x.source.toLowerCase() === 'premier').length,
      upload: all.filter((x) => x.source.toLowerCase() === 'upload').length,
    };
  }, [matches, unparsed]);

  type CombinedRow =
    | ({ kind: 'parsed' } & MatchListItem)
    | ({ kind: 'unparsed' } & DiscoveredMatch);

  const grouped = useMemo(() => {
    let rows: CombinedRow[] = [];
    if (category === 'all' || category === 'uploaded') {
      rows = rows.concat(matches.map((m) => ({ ...m, kind: 'parsed' as const })));
    }
    if (category === 'all' || category === 'unparsed') {
      rows = rows.concat(unparsed.map((u) => ({ ...u, kind: 'unparsed' as const })));
    }

    rows = rows.filter((r) => {
      if (sourceFilter !== 'all' && r.source.toLowerCase() !== sourceFilter.toLowerCase()) return false;
      if (mapFilter !== 'all' && r.map_name !== mapFilter) return false;
      return true;
    });

    rows.sort((a, b) => {
      if (sortBy === 'rating') {
        const ra = a.kind === 'parsed' ? a.my_rating : 0;
        const rb = b.kind === 'parsed' ? b.my_rating : 0;
        return rb - ra;
      }
      return new Date(b.played_at).getTime() - new Date(a.played_at).getTime();
    });

    const map = new Map<string, CombinedRow[]>();
    for (const r of rows) {
      const label = getDateGroupLabel(r.played_at);
      const list = map.get(label) || [];
      list.push(r);
      map.set(label, list);
    }
    return Array.from(map.entries());
  }, [matches, unparsed, category, sourceFilter, mapFilter, sortBy]);

  return (
    <div className="space-y-5">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">O&apos;yinlar</h1>
          <p className="text-xs md:text-sm opacity-60">
            {matches.length} ta o&apos;yin tahlil qilingan {unparsed.length > 0 ? `· ${unparsed.length} ta yuklanmagan` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="fp-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Sinxronlanmoqda...' : 'Sinxronlash'}
          </button>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="fp-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" /> Demo yuklash
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-medium border ${
            notice.type === 'ok'
              ? 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30'
              : 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/30'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* 3 Segmented Category Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full fp-glass">
        {(
          [
            ['all', 'Hammasi', counts.total, Layers],
            ['uploaded', 'Yuklangan', counts.uploaded, Cloud],
            ['unparsed', 'Yuklanmagan', counts.unparsed, CloudOff],
          ] as const
        ).map(([id, label, cnt, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setCategory(id)}
            className={`py-2 px-3 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              category === id ? 'bg-white text-[#090B10] shadow-sm' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
            <span className="opacity-65 tabular-nums">{cnt}</span>
          </button>
        ))}
      </div>

      {/* Source Filter Pills + Map & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'Hammasi', counts.total],
              ['FACEIT', 'Faceit', counts.faceit],
              ['Premier', 'Premier', counts.premier],
              ['Upload', 'Yuklangan .dem', counts.upload],
            ] as const
          ).map(([id, label, cnt]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSourceFilter(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                sourceFilter === id ? 'bg-white text-[#090B10]' : 'fp-pill opacity-75 hover:opacity-100'
              }`}
            >
              {label} <span className="opacity-60 ml-1">{cnt}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={mapFilter}
            onChange={(e) => setMapFilter(e.target.value)}
            className="px-3.5 py-1.5 rounded-full text-xs font-medium outline-none cursor-pointer"
            style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
          >
            <option value="all">Barcha xaritalar</option>
            {['Mirage', 'Dust2', 'Inferno', 'Ancient', 'Anubis', 'Nuke', 'Overpass'].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'rating')}
            className="px-3.5 py-1.5 rounded-full text-xs font-medium outline-none cursor-pointer"
            style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
          >
            <option value="newest">Eng yangi</option>
            <option value="rating">Eng yaxshi reyting</option>
          </select>
        </div>
      </div>

      {/* Date-Grouped Match List */}
      {loading ? (
        <div className="fp-card p-10 text-center text-sm opacity-60">O&apos;yinlar yuklanmoqda...</div>
      ) : grouped.length === 0 ? (
        <div className="fp-card p-10 text-center space-y-3">
          <p className="text-sm opacity-65">Hozircha o&apos;yinlar yo&apos;q. `.dem` fayl yuklang yoki FACEIT bilan sinxronlang.</p>
          <button type="button" onClick={() => setUploadOpen(true)} className="fp-btn-primary px-5 py-2 text-xs">
            Demo yuklash
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([dateLabel, rows]) => {
            const isCollapsed = Boolean(collapsedDates[dateLabel]);
            return (
              <div key={dateLabel} className="fp-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCollapsedDates((prev) => ({ ...prev, [dateLabel]: !isCollapsed }))}
                  className="w-full px-5 py-3 flex items-center justify-between text-xs font-semibold opacity-75 hover:opacity-100 border-b cursor-pointer"
                  style={{ borderColor: 'var(--c-separator)' }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isCollapsed ? '-rotate-90' : ''}`} />
                    {dateLabel} · {rows.length} ta o&apos;yin
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="divide-y" style={{ borderColor: 'var(--c-separator)' }}>
                    {rows.map((row) => {
                      const emblem = MAP_EMBLEMS[row.map_name] || MAP_EMBLEMS.Mirage;
                      if (row.kind === 'parsed') {
                        const ratingPct = Math.min(100, Math.max(12, Math.round((row.my_rating / 1.8) * 100)));
                        const ratingColor =
                          row.my_rating >= 1.35
                            ? '#c084fc'
                            : row.my_rating >= 1.05
                            ? '#34D399'
                            : '#FACC15';
                        return (
                          <Link
                            key={row.id}
                            to={`/matches/${row.id}`}
                            className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r ${emblem.rowBg} via-transparent to-transparent hover:bg-white/5 transition-colors`}
                          >
                            <div className="flex items-center gap-3.5">
                              <MapCrest mapName={row.map_name} />
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-sm">{row.map_name}</span>
                                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/10">
                                    {row.source}
                                  </span>
                                  <span className="text-[11px] opacity-55">
                                    {new Date(row.played_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2.5 mt-1 text-xs">
                                  <span
                                    className={`px-2 py-0.5 rounded-md font-mono font-bold text-[11px] ${
                                      row.result === 'win'
                                        ? 'bg-[#34D399]/18 text-[#34D399]'
                                        : 'bg-[#FB7185]/18 text-[#FB7185]'
                                    }`}
                                  >
                                    {row.score_my} : {row.score_opp}
                                  </span>
                                  <span className="font-mono opacity-80">
                                    <strong>{row.my_kills}</strong> / {row.my_deaths} / {row.my_assists}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-5">
                              <div className="flex items-center gap-3">
                                <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{ width: `${ratingPct}%`, backgroundColor: ratingColor }}
                                  />
                                </div>
                                <span className="font-mono font-bold text-sm w-10 text-right" style={{ color: ratingColor }}>
                                  {row.my_rating.toFixed(2)}
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs opacity-75 font-mono">
                                {row.highlights_count} <Clapperboard className="w-3.5 h-3.5 text-[#34D399]" />
                              </span>
                            </div>
                          </Link>
                        );
                      }

                      const teasers = parseTeasers(row.highlights_teaser_json);
                      return (
                        <div
                          key={row.id}
                          className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 hover:bg-white/[0.03] transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <MapCrest mapName={row.map_name} />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[15px] tracking-tight">{row.map_name}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-lg font-mono font-bold text-xs ${
                                    row.result === 'win'
                                      ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25'
                                      : 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25'
                                  }`}
                                >
                                  {row.score_my} : {row.score_opp}
                                </span>
                                {typeof row.my_kills === 'number' && typeof row.my_deaths === 'number' && (
                                  <span className="text-xs font-mono opacity-80">
                                    <strong>{row.my_kills}</strong>/{row.my_deaths}/{row.my_assists ?? 0}
                                    {row.my_adr ? <span className="opacity-55 ml-2">ADR {row.my_adr}</span> : null}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className="px-2 py-0.5 rounded-md bg-white/8 font-semibold text-[10px] opacity-75">
                                  {row.source}
                                </span>
                                <span className="opacity-50">
                                  {new Date(row.played_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                                {teasers.map((t, i) => (
                                  <span
                                    key={i}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      t.type === 'ace'
                                        ? 'bg-[#EF4444]/25 text-[#FCA5A5] border border-[#EF4444]/40'
                                        : t.type === '4k'
                                        ? 'bg-[#A855F7]/25 text-[#E9D5FF] border border-[#A855F7]/40'
                                        : t.type === 'clutch'
                                        ? 'bg-[#F59E0B]/25 text-[#FDE68A] border border-[#F59E0B]/40'
                                        : 'bg-[#34D399]/20 text-[#6EE7B7] border border-[#34D399]/35'
                                    }`}
                                  >
                                    {t.type === 'ace' ? '🔥 ' : t.type === '4k' ? '⚡ ' : t.type === 'clutch' ? '🏆 ' : '🎯 '}
                                    {t.label}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={importingId === row.id}
                              onClick={() => handleDirectImport(row)}
                              className="fp-btn-amber px-4 py-2 text-xs inline-flex items-center gap-1.5"
                            >
                              <span>
                                {importingId === row.id
                                  ? 'Tahlil qilinmoqda...'
                                  : teasers.length > 0
                                  ? 'Klipni ochish'
                                  : 'Demoni import qilish'}
                              </span>
                              <Coins className="w-3.5 h-3.5 text-[#FACC15]" /> 1
                            </button>
                            {row.room_url ? (
                              <a
                                href={row.room_url}
                                target="_blank"
                                rel="noreferrer"
                                className="fp-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1"
                                title="FACEIT xonasini ochish"
                              >
                                FACEIT <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setUploadOpen(true)}
                                className="fp-btn-secondary px-3 py-2 text-xs"
                              >
                                .dem yuklash
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Built-In Liquid Glass Demo Upload Modal (.dem / .dem.gz OR FACEIT CDN URL) */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="fp-card w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Demo yuklash (.dem / .dem.gz)</h2>
              <button type="button" onClick={() => setUploadOpen(false)} className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <label
                className="block border border-dashed rounded-2xl p-6 text-center cursor-pointer hover:border-[#60A5FA]/60 transition-colors"
                style={{ borderColor: 'var(--c-border)' }}
              >
                <input
                  type="file"
                  accept=".dem,.gz"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <FileUp className="w-6 h-6 mx-auto mb-2 text-[#60A5FA]" />
                <div className="text-sm font-medium">
                  {uploadFile ? uploadFile.name : 'Faylni tanlang (.dem yoki .dem.gz)'}
                </div>
                <div className="text-[11px] opacity-55 mt-1">
                  Haqiqiy Source 2 CS2 demo fayl to&apos;g&apos;ridan-to&apos;g&apos;ri tahlil qilinadi
                </div>
              </label>

              <div className="flex items-center gap-3 text-[11px] opacity-50">
                <div className="h-px flex-1 bg-white/10" />
                <span>yoki FACEIT CDN havolasi</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="relative">
                <Link2 className="w-4 h-4 opacity-50 absolute left-3.5 top-3" />
                <input
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://...faceit-cdn.net/...dem.gz"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setUploadOpen(false)} className="fp-btn-secondary px-4 py-2 text-xs">
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={uploading || (!uploadFile && !demoUrl.trim())}
                  className="fp-btn-primary px-5 py-2 text-xs disabled:opacity-45"
                >
                  {uploading ? 'Tahlil qilinmoqda...' : 'Tahlil qilish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
