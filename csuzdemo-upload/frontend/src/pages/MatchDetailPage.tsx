import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clapperboard, Coins, Flame, Sparkles } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Replay2DCanvas } from '../components/Replay2DCanvas';
import { RenderClipModal } from '../components/RenderClipModal';
import type { HighlightItem, MatchDetail, ScoreboardPlayer } from '../types';

type TabId = 'scoreboard' | 'coach' | 'replay' | 'duels' | 'metrics' | 'killfeed' | 'highlights';

export const MatchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>('scoreboard');
  const [sortBy, setSortBy] = useState<'rating' | 'kills' | 'adr' | 'hs_pct' | 'kast_pct'>('rating');
  const [selectedRound, setSelectedRound] = useState(7);
  const [metricCategory, setMetricCategory] = useState('all');
  const [renderTarget, setRenderTarget] = useState<HighlightItem | null | undefined>(undefined);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<MatchDetail>(`/matches/${id}`)
      .then((res) => setMatch(res))
      .finally(() => setLoading(false));
  }, [id]);

  const sortedTeams = useMemo(() => {
    if (!match) return { ct: [] as ScoreboardPlayer[], t: [] as ScoreboardPlayer[] };
    const cmp = (a: ScoreboardPlayer, b: ScoreboardPlayer) => b[sortBy] - a[sortBy];
    return {
      ct: match.scoreboard.filter((p) => p.team === 'CT').sort(cmp),
      t: match.scoreboard.filter((p) => p.team === 'T').sort(cmp),
    };
  }, [match, sortBy]);

  if (loading) return <div className="fp-card p-10 text-center text-sm opacity-65">Loading match telemetry...</div>;
  if (!match) return <div className="fp-card p-10 text-center text-sm">Match not found.</div>;

  const filteredMetrics =
    metricCategory === 'all'
      ? match.metrics
      : match.metrics.filter((m) => m.category === metricCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/matches" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Matches
        </Link>

        <button
          type="button"
          onClick={() => setRenderTarget(null)}
          className="fp-btn-primary px-5 py-2 text-xs inline-flex items-center gap-2"
        >
          <Clapperboard className="w-4 h-4" /> Render Compilation
        </button>
      </div>

      {/* Match Banner */}
      <div className="fp-card p-6 bg-gradient-to-r from-[#60A5FA]/14 via-transparent to-[#0A84FF]/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10">
              {match.source}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                match.result === 'win' ? 'bg-[#30D158]/20 text-[#30D158]' : 'bg-[#FF453A]/20 text-[#FF453A]'
              }`}
            >
              {match.result.toUpperCase()}
            </span>
            <span className="text-xs opacity-55">{match.demo_filename}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black">
            {match.map_name}{' '}
            <span className="font-mono text-[#93C5FD]">
              {match.score_my} : {match.score_opp}
            </span>
          </h1>
        </div>

        <div className="grid grid-cols-4 gap-4 text-center font-mono">
          <div className="fp-pill px-4 py-2.5">
            <div className="text-[10px] opacity-55">RATING 2.1</div>
            <div className="text-lg font-black text-[#30D158]">{match.my_rating.toFixed(2)}</div>
          </div>
          <div className="fp-pill px-4 py-2.5">
            <div className="text-[10px] opacity-55">ADR</div>
            <div className="text-lg font-black">{match.my_adr}</div>
          </div>
          <div className="fp-pill px-4 py-2.5">
            <div className="text-[10px] opacity-55">HS%</div>
            <div className="text-lg font-black">{match.my_hs_pct}%</div>
          </div>
          <div className="fp-pill px-4 py-2.5">
            <div className="text-[10px] opacity-55">KAST</div>
            <div className="text-lg font-black">{match.my_kast_pct}%</div>
          </div>
        </div>
      </div>

      {/* Round Timeline Bar */}
      <div className="fp-card p-4 overflow-x-auto">
        <div className="text-xs font-semibold opacity-60 mb-2">Round Timeline (Click any round for 2D Replay)</div>
        <div className="flex items-center gap-1.5 min-w-max">
          {match.rounds.map((r) => (
            <button
              key={r.round}
              type="button"
              onClick={() => {
                setSelectedRound(r.round);
                setTab('replay');
              }}
              title={`Round ${r.round} · ${r.winner} (${r.reason}) · MVP: ${r.mvp}`}
              className={`w-9 h-10 rounded-xl flex flex-col items-center justify-center text-[11px] font-bold transition-transform hover:scale-105 cursor-pointer ${
                r.winner === 'CT'
                  ? 'bg-[#0A84FF]/20 text-[#64D2FF] border border-[#0A84FF]/40'
                  : 'bg-[#D4A72C]/20 text-[#FFD60A] border border-[#D4A72C]/35'
              } ${selectedRound === r.round ? 'ring-2 ring-[#60A5FA]' : ''}`}
            >
              <span>{r.round}</span>
              {r.highlight_tag && <span className="text-[8px] uppercase text-[#93C5FD]">{r.highlight_tag}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['scoreboard', 'Hisob (Scoreboard)'],
            ['coach', 'Murabbiy (Coach)'],
            ['replay', '2D Takror & Heatmap'],
            ['duels', 'Duellar (5×5)'],
            ['metrics', `37 Metrika (${match.metrics.length})`],
            ['killfeed', `O‘ldirishlar (${match.kills.length})`],
            ['highlights', `Kliplar (${match.highlights.length})`],
          ] as const
        ).map(([tid, label]) => (
          <button
            key={tid}
            type="button"
            onClick={() => setTab(tid)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              tab === tid ? 'bg-white text-[#090B10]' : 'fp-pill opacity-75 hover:opacity-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: SORTABLE SCOREBOARD */}
      {tab === 'scoreboard' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="opacity-60">Sort by:</span>
            {(['rating', 'kills', 'adr', 'hs_pct', 'kast_pct'] as const).map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setSortBy(col)}
                className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                  sortBy === col ? 'bg-[#60A5FA]/20 text-[#93C5FD]' : 'opacity-60 hover:opacity-100'
                }`}
              >
                {col.toUpperCase()}
              </button>
            ))}
          </div>

          {([
            ['CT Squad', sortedTeams.ct, '#0A84FF'],
            ['T Squad', sortedTeams.t, '#D4A72C'],
          ] as const).map(([label, players, accent]) => (
            <div key={label} className="fp-card overflow-hidden">
              <div className="px-5 py-3 text-xs font-black uppercase tracking-wider border-b" style={{ color: accent, borderColor: 'var(--c-border)' }}>
                {label}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="opacity-55 text-left border-b" style={{ borderColor: 'var(--c-border)' }}>
                      <th className="px-4 py-2.5">Player</th>
                      <th className="px-3 py-2.5 text-right">K / D / A</th>
                      <th className="px-3 py-2.5 text-right">ADR</th>
                      <th className="px-3 py-2.5 text-right">HS%</th>
                      <th className="px-3 py-2.5 text-right">KAST%</th>
                      <th className="px-3 py-2.5 text-right">Open</th>
                      <th className="px-3 py-2.5 text-right">Util</th>
                      <th className="px-4 py-2.5 text-right">Rating 2.1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {players.map((p) => (
                      <tr key={p.id} className={p.is_me ? 'bg-[#60A5FA]/10' : ''}>
                        <td className="px-4 py-3 font-semibold flex items-center gap-2.5">
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                            style={{ backgroundColor: p.avatar_color }}
                          >
                            {p.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span className={p.is_me ? 'text-[#93C5FD] font-bold' : ''}>{p.name}</span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono">{p.kills}/{p.deaths}/{p.assists}</td>
                        <td className="px-3 py-3 text-right font-mono">{p.adr}</td>
                        <td className="px-3 py-3 text-right font-mono">{p.hs_pct}%</td>
                        <td className="px-3 py-3 text-right font-mono">{p.kast_pct}%</td>
                        <td className="px-3 py-3 text-right font-mono">{p.opening_kills}:{p.opening_deaths}</td>
                        <td className="px-3 py-3 text-right font-mono">{p.utility_damage}</td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-black ${
                            p.rating >= 1.15 ? 'text-[#30D158]' : p.rating >= 1.0 ? '' : 'text-[#93C5FD]'
                          }`}
                        >
                          {p.rating.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: COACH (MURABBIY) */}
      {tab === 'coach' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="fp-card p-6 space-y-3">
            <div className="text-xs font-semibold text-[#34D399]">Kuchli tomonlaringiz</div>
            <h3 className="text-lg font-semibold">
              HLTV 2.1: {match.my_rating.toFixed(2)} · Lobby o&apos;rtachasidan yuqori
            </h3>
            <ul className="space-y-2 text-xs opacity-80 leading-relaxed">
              <li>• ADR ko&apos;rsatkichi: <strong>{match.my_adr}</strong> — raund boshiga barqaror zarar.</li>
              <li>• Headshot aniqligi: <strong>{match.my_hs_pct}%</strong> — birinchi o&apos;q nazorati yaxshi.</li>
              <li>• KAST: <strong>{match.my_kast_pct}%</strong> — jamoaviy trade va yordam yuqori.</li>
            </ul>
          </div>

          <div className="fp-card p-6 space-y-3">
            <div className="text-xs font-semibold text-[#60A5FA]">Keyingi o&apos;yin uchun tavsiyalar</div>
            <h3 className="text-lg font-semibold">O&apos;sish nuqtalari</h3>
            <ul className="space-y-2 text-xs opacity-80 leading-relaxed">
              <li>• Opening duellarda flash yordamisiz chiqishlarni kamaytiring.</li>
              <li>• Post-plant vaziyatlarda crossfire pozitsiyalarini saqlang.</li>
              <li>• 2D xaritada o&apos;lim nuqtalaringizni (Heatmap) tekshirib, eng ko&apos;p yutqazilgan burchakni o&apos;zgartiring.</li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB: DUELS (5x5 HEAD-TO-HEAD MATRIX) */}
      {tab === 'duels' && (
        <div className="fp-card p-5 overflow-x-auto space-y-3">
          <h3 className="font-semibold text-sm">5×5 Duellar matritsasi (CT vs T)</h3>
          <table className="w-full text-xs text-center">
            <thead>
              <tr className="opacity-60 border-b" style={{ borderColor: 'var(--c-separator)' }}>
                <th className="p-2.5 text-left">CT \ T</th>
                {sortedTeams.t.map((e) => (
                  <th key={e.id} className="p-2.5">{e.name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--c-separator)' }}>
              {sortedTeams.ct.map((ct) => (
                <tr key={ct.id}>
                  <td className="p-2.5 text-left font-semibold">{ct.name}</td>
                  {sortedTeams.t.map((t) => {
                    const wins = match.kills.filter((k) => k.killer === ct.name && k.victim === t.name).length;
                    const losses = match.kills.filter((k) => k.killer === t.name && k.victim === ct.name).length;
                    return (
                      <td key={t.id} className="p-2.5 font-mono">
                        <span className={wins > losses ? 'text-[#34D399] font-bold' : wins < losses ? 'text-[#FB7185]' : 'opacity-60'}>
                          {wins}:{losses}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: 2D REPLAY & HEATMAP */}
      {tab === 'replay' && (
        <Replay2DCanvas
          mapName={match.map_name}
          kills={match.kills}
          selectedRound={selectedRound}
          onSelectRound={setSelectedRound}
          totalRounds={match.rounds.length}
        />
      )}

      {/* TAB 3: 37 METRICS */}
      {tab === 'metrics' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'general', 'duels', 'shooting', 'reaction', 'multikills', 'utility', 'clutches', 'special'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMetricCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  metricCategory === cat ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70 hover:opacity-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredMetrics.map((m) => (
              <div key={m.key} className="fp-card p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-65 font-medium">{m.label}</span>
                  <span className={`font-mono font-bold ${m.positive ? 'text-[#30D158]' : 'text-[#FF453A]'}`}>
                    {m.delta}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xl font-black font-mono">{m.value}</span>
                  <span className="text-[11px] opacity-55">Avg: {m.benchmark}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#60A5FA]"
                    style={{ width: `${m.percentile}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: KILLFEED */}
      {tab === 'killfeed' && (
        <div className="fp-card divide-y divide-white/6">
          {match.kills.slice(0, 40).map((k, idx) => (
            <div key={idx} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono opacity-50 w-10">R{k.round}</span>
                <span className={k.killer_team === 'CT' ? 'text-[#64D2FF] font-bold' : 'text-[#FFD60A] font-bold'}>
                  {k.killer}
                </span>
                <span className="px-2 py-0.5 rounded bg-white/8 font-mono text-[11px]">{k.weapon}</span>
                {k.headshot && <span className="px-1.5 py-0.5 rounded bg-[#FF453A]/20 text-[#FF453A] font-bold text-[10px]">HS</span>}
                {k.through_smoke && <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px]">SMOKE</span>}
                {k.wallbang && <span className="px-1.5 py-0.5 rounded bg-[#60A5FA]/20 text-[#93C5FD] text-[10px]">WB</span>}
                <span className={k.victim_team === 'CT' ? 'text-[#64D2FF]' : 'text-[#FFD60A]'}>{k.victim}</span>
              </div>
              <span className="font-mono opacity-50">{k.distance_m}m · {k.time_sec}s</span>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: AUTO-DETECTED HIGHLIGHTS */}
      {tab === 'highlights' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {match.highlights.map((h) => (
            <div key={h.id} className="fp-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#60A5FA]/18 text-[#93C5FD]">
                    <Flame className="w-3 h-3" /> {h.type}
                  </span>
                  <span className="text-xs font-mono opacity-55">Round {h.round}</span>
                </div>
                <h3 className="font-bold text-base">{h.title}</h3>
                <div className="text-xs opacity-65">
                  {h.kills} kills · {h.weapon} · {h.duration_sec}s
                </div>
              </div>

              <button
                type="button"
                onClick={() => setRenderTarget(h)}
                className="w-full fp-btn-primary py-2.5 text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Render MP4 (<Coins className="w-3 h-3" /> {h.coin_cost})
              </button>
            </div>
          ))}
        </div>
      )}

      {renderTarget !== undefined && (
        <RenderClipModal
          matchId={match.id}
          mapName={match.map_name}
          highlight={renderTarget}
          onClose={() => setRenderTarget(undefined)}
          onCreated={() => {
            setRenderTarget(undefined);
            navigate('/clips');
          }}
        />
      )}
    </div>
  );
};
