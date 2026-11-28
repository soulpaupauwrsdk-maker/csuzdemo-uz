import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  CloudOff,
  ExternalLink,
  FileUp,
  Flame,
  Layers,
  Link2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type { MatchListItem } from '../types';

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
  const [matches, setMatches] = useState<MatchListItem[]>([]);
  const [unparsed, setUnparsed] = useState<DiscoveredMatch[]>([]);
  const [category, setCategory] = useState<'all' | 'uploaded' | 'unparsed'>('all');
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

  const loadMatches = () => {
    setLoading(true);
    apiFetch<{ items: MatchListItem[]; unparsed?: DiscoveredMatch[] }>('/matches')
      .then((res) => {
        setMatches(res.items || []);
        setUnparsed(res.unparsed || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>('/matches/sync', { method: 'POST' });
      setNotice({ type: 'ok', text: res.message });
      loadMatches();
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setSyncing(false);
    }
  };

  const [importingId, setImportingId] = useState<string | null>(null);

  const handleDirectImport = async (row: DiscoveredMatch) => {
    if (!row.demo_url) {
      setUploadOpen(true);
      return;
    }
    setImportingId(row.id);
    setNotice(null);
    try {
      const res = await apiFetch<{ id: string }>('/matches/import/url', {
        method: 'POST',
        body: JSON.stringify({ url: row.demo_url, discovered_id: row.id }),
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
                    {rows.map((row) =>
                      row.kind === 'parsed' ? (
                        <Link
                          key={row.id}
                          to={`/matches/${row.id}`}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-3.5">
                            <div
                              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                row.result === 'win'
                                  ? 'bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25'
                                  : 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25'
                              }`}
                            >
                              {row.score_my}:{row.score_opp}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">{row.map_name}</span>
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/10">
                                  {row.source}
                                </span>
                              </div>
                              <div className="text-[11px] opacity-55 mt-0.5">
                                {new Date(row.played_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {row.duration_min} daq
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-5">
                            <div className="grid grid-cols-4 gap-4 text-center tabular-nums text-xs">
                              <div>
                                <div className="opacity-50 text-[10px]">K/D/A</div>
                                <div className="font-semibold">{row.my_kills}/{row.my_deaths}/{row.my_assists}</div>
                              </div>
                              <div>
                                <div className="opacity-50 text-[10px]">ADR</div>
                                <div className="font-semibold">{row.my_adr}</div>
                              </div>
                              <div>
                                <div className="opacity-50 text-[10px]">HS%</div>
                                <div className="font-semibold">{row.my_hs_pct}%</div>
                              </div>
                              <div>
                                <div className="opacity-50 text-[10px]">2.1</div>
                                <div className={`font-bold ${row.my_rating >= 1.1 ? 'text-[#34D399]' : 'text-[#93C5FD]'}`}>
                                  {row.my_rating.toFixed(2)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium fp-pill">
                                <Flame className="w-3 h-3 text-[#60A5FA]" /> {row.highlights_count}
                              </span>
                              <ChevronRight className="w-4 h-4 opacity-45" />
                            </div>
                          </div>
                        </Link>
                      ) : (
                        <div
                          key={row.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3.5">
                            <div
                              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                row.result === 'win'
                                  ? 'bg-[#34D399]/15 text-[#34D399]'
                                  : 'bg-[#FB7185]/15 text-[#FB7185]'
                              }`}
                            >
                              {row.score_my}:{row.score_opp}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">{row.map_name}</span>
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/10">
                                  {row.source}
                                </span>
                              </div>
                              <div className="text-[11px] opacity-55 mt-0.5">
                                {new Date(row.played_at).toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={importingId === row.id}
                              onClick={() => handleDirectImport(row)}
                              className="fp-btn-primary px-3.5 py-1.5 text-xs disabled:opacity-50"
                            >
                              {importingId === row.id
                                ? 'Yuklanmoqda...'
                                : row.demo_url
                                ? 'Demoni import qilish'
                                : 'Demoni yuklash'}
                            </button>
                            {row.room_url && (
                              <a
                                href={row.room_url}
                                target="_blank"
                                rel="noreferrer"
                                className="fp-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1"
                              >
                                Faceit xonasi <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      )
                    )}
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
