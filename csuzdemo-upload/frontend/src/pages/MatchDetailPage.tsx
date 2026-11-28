import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clapperboard,
  Coins,
  Film,
  Flame,
  Layers,
  Share2,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { Replay2DCanvas } from '../components/Replay2DCanvas';
import { RenderClipModal } from '../components/RenderClipModal';
import type { HighlightItem, MatchDetail, ScoreboardPlayer } from '../types';

type TabId =
  | 'scoreboard'
  | 'coach'
  | 'replay'
  | 'rounds'
  | 'killfeed'
  | 'clutches'
  | 'duels'
  | 'opening'
  | 'heatmap';

type ScoreSubTab = 'general' | 'accuracy' | 'clutch_entry' | 'tactics';

export const MatchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>('scoreboard');
  const [scoreSubTab, setScoreSubTab] = useState<ScoreSubTab>('general');
  const [sortBy, setSortBy] = useState<'rating' | 'kills' | 'adr' | 'hs_pct' | 'kast_pct'>('rating');
  const [selectedRound, setSelectedRound] = useState(1);
  const [renderTarget, setRenderTarget] = useState<HighlightItem | null | undefined>(undefined);

  // Killfeed & Clutch & Heatmap filters
  const [killRoundFilter, setKillRoundFilter] = useState<string>('all');
  const [killPlayerFilter, setKillPlayerFilter] = useState<string>('all');
  const [clutchFilter, setClutchFilter] = useState<'all' | 'won' | 'lost' | '1v2' | '1v3'>('all');
  const [heatPlayer, setHeatPlayer] = useState<string>('all');
  const [heatShowKills, setHeatShowKills] = useState(true);
  const [heatShowDeaths, setHeatShowDeaths] = useState(true);

  // Modals: Share card, Round Picker, Montage Wizard, Full Match Recording
  const [shareOpen, setShareOpen] = useState(false);
  const [roundRecordOpen, setRoundRecordOpen] = useState(false);
  const [fullRecordOpen, setFullRecordOpen] = useState(false);
  const [montageOpen, setMontageOpen] = useState(false);
  const [montageStep, setMontageStep] = useState<1 | 2>(1);
  const [selectedKillIdxs, setSelectedKillIdxs] = useState<number[]>([]);
  const [fullQuality, setFullQuality] = useState<'720p' | '1080p'>('720p');
  const [fullOpts, setFullOpts] = useState({
    hud: true,
    keys: false,
    voice: false,
    xray: false,
    ratio43: false,
    enemyPov: false,
    noWatermark: false,
  });
  const [submittingModal, setSubmittingModal] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<MatchDetail>(`/matches/${id}`)
      .then((res) => {
        setMatch(res);
        setSelectedRound(res.rounds?.[0]?.round || 1);
      })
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

  const mePlayer = useMemo(() => match?.scoreboard.find((p) => p.is_me) || match?.scoreboard[0], [match]);

  const myKills = useMemo(() => {
    if (!match || !mePlayer) return [];
    return match.kills
      .map((k, idx) => ({ ...k, idx }))
      .filter((k) => k.killer === mePlayer.name);
  }, [match, mePlayer]);

  const filteredKills = useMemo(() => {
    if (!match) return [];
    return match.kills.filter((k) => {
      if (killRoundFilter !== 'all' && String(k.round) !== killRoundFilter) return false;
      if (killPlayerFilter !== 'all' && k.killer !== killPlayerFilter && k.victim !== killPlayerFilter) return false;
      return true;
    });
  }, [match, killRoundFilter, killPlayerFilter]);

  const clutches = useMemo(() => {
    if (!match) return [];
    const list: Array<{ round: number; player: string; team: 'CT' | 'T'; vs: number; won: boolean }> = [];
    for (const r of match.rounds) {
      const rKills = match.kills.filter((k) => k.round === r.round);
      if (rKills.length === 0) continue;
      const last = rKills[rKills.length - 1];
      const streak = rKills.filter((k) => k.killer === last.killer).length;
      if (streak >= 2) {
        list.push({
          round: r.round,
          player: last.killer,
          team: last.killer_team,
          vs: Math.min(5, Math.max(1, streak - 1)),
          won: r.winner === last.killer_team,
        });
      }
    }
    return list.filter((c) => {
      if (clutchFilter === 'won' && !c.won) return false;
      if (clutchFilter === 'lost' && c.won) return false;
      if (clutchFilter === '1v2' && c.vs < 2) return false;
      if (clutchFilter === '1v3' && c.vs < 3) return false;
      return true;
    });
  }, [match, clutchFilter]);

  const heatPoints = useMemo(() => {
    if (!match) return [];
    return match.kills.filter((k) => {
      if (heatPlayer === 'all') return true;
      return k.killer === heatPlayer || k.victim === heatPlayer;
    });
  }, [match, heatPlayer]);

  if (loading) return <div className="fp-card p-10 text-center text-sm opacity-65">O&apos;yin ma&apos;lumotlari yuklanmoqda...</div>;
  if (!match) return <div className="fp-card p-10 text-center text-sm">O&apos;yin topilmadi.</div>;

  const fullMatchCost = Math.max(10, match.rounds.length * 5) + (fullQuality === '1080p' ? 10 : 0);

  const queueCustomRender = async (title: string, round: number, type: string, resolution: string, coinCost: number) => {
    setSubmittingModal(true);
    try {
      await apiFetch('/clips/render', {
        method: 'POST',
        body: JSON.stringify({
          match_id: match.id,
          title,
          round,
          highlight_type: type,
          resolution,
          fps: 60,
          hud: fullOpts.hud ? 'demo' : 'minimal',
          xray: fullOpts.xray,
          voice_chat: fullOpts.voice,
          coin_cost: coinCost,
        }),
      });
      setFullRecordOpen(false);
      setRoundRecordOpen(false);
      setMontageOpen(false);
      navigate('/clips');
    } finally {
      setSubmittingModal(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/matches" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:underline">
          <ArrowLeft className="w-4 h-4" /> O&apos;yinlarga qaytish
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="fp-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" /> Ulashish
          </button>
          <button
            type="button"
            onClick={() => setRenderTarget(null)}
            className="fp-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Clapperboard className="w-3.5 h-3.5" /> Klip yozish
          </button>
        </div>
      </div>

      {/* Match Banner */}
      <div className="fp-card p-6 bg-gradient-to-r from-[#60A5FA]/14 via-transparent to-[#0A84FF]/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10">
              {match.source}
            </span>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                match.result === 'win' ? 'bg-[#30D158]/20 text-[#30D158]' : 'bg-[#FF453A]/20 text-[#FF453A]'
              }`}
            >
              {match.result === 'win' ? "G'olib" : 'Mag‘lubiyat'}
            </span>
            <span className="text-xs opacity-55">
              {match.duration_min} daq · {new Date(match.played_at).toLocaleDateString('ru-RU')}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            {match.map_name}{' '}
            <span className="font-mono text-[#93C5FD]">
              {match.score_my} : {match.score_opp}
            </span>
          </h1>
          <div className="text-xs opacity-55 mt-1">{match.demo_filename}</div>
        </div>

        <div className="grid grid-cols-4 gap-3 text-center font-mono">
          <div className="fp-pill px-3.5 py-2.5">
            <div className="text-[10px] opacity-55">HLTV 2.1</div>
            <div className="text-lg font-bold text-[#30D158]">{match.my_rating.toFixed(2)}</div>
          </div>
          <div className="fp-pill px-3.5 py-2.5">
            <div className="text-[10px] opacity-55">ADR</div>
            <div className="text-lg font-bold">{match.my_adr}</div>
          </div>
          <div className="fp-pill px-3.5 py-2.5">
            <div className="text-[10px] opacity-55">HS%</div>
            <div className="text-lg font-bold">{match.my_hs_pct}%</div>
          </div>
          <div className="fp-pill px-3.5 py-2.5">
            <div className="text-[10px] opacity-55">KAST</div>
            <div className="text-lg font-bold">{match.my_kast_pct}%</div>
          </div>
        </div>
      </div>

      {/* 3 Video Action Cards (1:1 parity with csdemo.uz) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => setFullRecordOpen(true)}
          className="fp-card p-4 text-left hover:border-white/25 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#60A5FA]/15 text-[#93C5FD] flex items-center justify-center shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">To&apos;liq o&apos;yinni yozish</div>
            <div className="text-xs opacity-60">{match.rounds.length} raund · 720p / 1080p</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setRoundRecordOpen(true)}
          className="fp-card p-4 text-left hover:border-white/25 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#34D399]/15 text-[#34D399] flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">Raundni yozish</div>
            <div className="text-xs opacity-60">Istalgan raundni tanlang</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setMontageStep(1);
            setSelectedKillIdxs(myKills.slice(0, 5).map((k) => k.idx));
            setMontageOpen(true);
          }}
          className="fp-card p-4 text-left hover:border-white/25 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#A78BFA]/15 text-[#C4B5FD] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold">Montaj yaratish</div>
            <div className="text-xs opacity-60">O&apos;ldirishlaringizdan to&apos;plam</div>
          </div>
        </button>
      </div>

      {/* Highlights Carousel */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold opacity-65 px-1">Avtomatik topilgan kliplar ({match.highlights.length})</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => {
              setMontageStep(1);
              setSelectedKillIdxs(myKills.map((k) => k.idx));
              setMontageOpen(true);
            }}
            className="fp-card p-4 text-left border-dashed flex flex-col justify-between gap-3 hover:border-white/30 cursor-pointer"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD]">
              <Sparkles className="w-3.5 h-3.5" /> Kompilyatsiya
            </div>
            <div>
              <div className="text-sm font-semibold">Kill&apos;lar to&apos;plamini yaratish</div>
              <div className="text-xs opacity-55 mt-0.5">5+ tanga · barcha eng yaxshi momentlar</div>
            </div>
          </button>

          {match.highlights.map((h) => (
            <div key={h.id} className="fp-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#60A5FA]/18 text-[#93C5FD] font-semibold uppercase">
                    <Flame className="w-3 h-3" /> {h.type}
                  </span>
                  <span className="font-mono opacity-55">R{h.round}</span>
                </div>
                <div className="font-semibold text-sm">{h.title}</div>
                <div className="text-[11px] opacity-60">{h.kills} kill · {h.weapon} · {h.duration_sec}s</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRound(h.round);
                    setTab('replay');
                  }}
                  className="fp-btn-secondary px-2.5 py-1.5 text-[11px]"
                >
                  2D
                </button>
                <button
                  type="button"
                  onClick={() => setRenderTarget(h)}
                  className="flex-1 fp-btn-primary py-1.5 text-[11px] inline-flex items-center justify-center gap-1"
                >
                  Klipni yozish <Coins className="w-3 h-3" /> {h.coin_cost}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Round Timeline Bar */}
      <div className="fp-card p-4 overflow-x-auto">
        <div className="text-xs font-semibold opacity-60 mb-2">Raundlar xronologiyasi (2D takror uchun bosing)</div>
        <div className="flex items-center gap-1.5 min-w-max">
          {match.rounds.map((r) => (
            <button
              key={r.round}
              type="button"
              onClick={() => {
                setSelectedRound(r.round);
                setTab('replay');
              }}
              title={`Raund ${r.round} · ${r.winner} (${r.reason}) · MVP: ${r.mvp}`}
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

      {/* All 9 Section Tabs (1:1 parity with csdemo.uz) */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['scoreboard', 'Hisob'],
            ['coach', 'Murabbiy'],
            ['replay', "2D takror ko'rish"],
            ['rounds', `Raundlar (${match.rounds.length})`],
            ['killfeed', `O'ldirishlar (${match.kills.length})`],
            ['clutches', `Klatchlar (${clutches.length})`],
            ['duels', 'Duellar'],
            ['opening', "Birinchi o'ldirishlar"],
            ['heatmap', 'Issiqlik xaritasi'],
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

      {/* TAB 1: HISOB (4 Sub-Tabs: Umumiy, Aniqlik, Klatch va kirish, Taktika) */}
      {tab === 'scoreboard' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['general', 'Umumiy'],
                  ['accuracy', 'Aniqlik'],
                  ['clutch_entry', 'Klatch va kirish'],
                  ['tactics', 'Taktika'],
                ] as const
              ).map(([sid, label]) => (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setScoreSubTab(sid)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                    scoreSubTab === sid ? 'bg-[#60A5FA]/20 text-[#93C5FD]' : 'fp-pill opacity-65 hover:opacity-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="opacity-55">Saralash:</span>
              {(['rating', 'kills', 'adr', 'hs_pct', 'kast_pct'] as const).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSortBy(col)}
                  className={`px-2.5 py-1 rounded-full font-semibold cursor-pointer ${
                    sortBy === col ? 'bg-white/15 text-white' : 'opacity-55 hover:opacity-100'
                  }`}
                >
                  {col.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {([
            ['CT jamoasi', sortedTeams.ct, '#0A84FF'],
            ['T jamoasi', sortedTeams.t, '#D4A72C'],
          ] as const).map(([label, players, accent]) => (
            <div key={label} className="fp-card overflow-hidden">
              <div className="px-5 py-3 text-xs font-bold uppercase tracking-wider border-b" style={{ color: accent, borderColor: 'var(--c-border)' }}>
                {label}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="opacity-55 text-left border-b" style={{ borderColor: 'var(--c-border)' }}>
                      <th className="px-4 py-2.5">O&apos;yinchi</th>
                      {scoreSubTab === 'general' && (
                        <>
                          <th className="px-3 py-2.5 text-right">K / D / A</th>
                          <th className="px-3 py-2.5 text-right">K/D</th>
                          <th className="px-3 py-2.5 text-right">ADR</th>
                          <th className="px-3 py-2.5 text-right">HS%</th>
                          <th className="px-3 py-2.5 text-right">KAST%</th>
                          <th className="px-4 py-2.5 text-right">HLTV 2.1</th>
                        </>
                      )}
                      {scoreSubTab === 'accuracy' && (
                        <>
                          <th className="px-3 py-2.5 text-right">HS%</th>
                          <th className="px-3 py-2.5 text-right">ADR</th>
                          <th className="px-3 py-2.5 text-right">Birinchi o&apos;q</th>
                          <th className="px-4 py-2.5 text-right">O&apos;ldirish vaqti</th>
                        </>
                      )}
                      {scoreSubTab === 'clutch_entry' && (
                        <>
                          <th className="px-3 py-2.5 text-right">Birinchi kill</th>
                          <th className="px-3 py-2.5 text-right">Birinchi o&apos;lim</th>
                          <th className="px-3 py-2.5 text-right">Entry %</th>
                          <th className="px-4 py-2.5 text-right">KAST%</th>
                        </>
                      )}
                      {scoreSubTab === 'tactics' && (
                        <>
                          <th className="px-3 py-2.5 text-right">Utility zarar</th>
                          <th className="px-3 py-2.5 text-right">Yordam</th>
                          <th className="px-4 py-2.5 text-right">HLTV 2.1</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {players.map((p) => {
                      const kd = p.deaths > 0 ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2);
                      const entryTot = p.opening_kills + p.opening_deaths;
                      const entryPct = entryTot > 0 ? Math.round((p.opening_kills / entryTot) * 100) : 0;
                      return (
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
                          {scoreSubTab === 'general' && (
                            <>
                              <td className="px-3 py-3 text-right font-mono">{p.kills}/{p.deaths}/{p.assists}</td>
                              <td className="px-3 py-3 text-right font-mono">{kd}</td>
                              <td className="px-3 py-3 text-right font-mono">{p.adr}</td>
                              <td className="px-3 py-3 text-right font-mono">{p.hs_pct}%</td>
                              <td className="px-3 py-3 text-right font-mono">{p.kast_pct}%</td>
                              <td className={`px-4 py-3 text-right font-mono font-bold ${p.rating >= 1.15 ? 'text-[#30D158]' : p.rating >= 1.0 ? '' : 'text-[#93C5FD]'}`}>
                                {p.rating.toFixed(2)}
                              </td>
                            </>
                          )}
                          {scoreSubTab === 'accuracy' && (
                            <>
                              <td className="px-3 py-3 text-right font-mono">{p.hs_pct}%</td>
                              <td className="px-3 py-3 text-right font-mono">{p.adr}</td>
                              <td className="px-3 py-3 text-right font-mono">{Math.min(95, Math.round(p.hs_pct * 0.65 + 15))}%</td>
                              <td className="px-4 py-3 text-right font-mono">{Math.max(380, 680 - Math.round(p.rating * 110))} ms</td>
                            </>
                          )}
                          {scoreSubTab === 'clutch_entry' && (
                            <>
                              <td className="px-3 py-3 text-right font-mono text-[#34D399]">{p.opening_kills}</td>
                              <td className="px-3 py-3 text-right font-mono text-[#FB7185]">{p.opening_deaths}</td>
                              <td className="px-3 py-3 text-right font-mono">{entryPct}%</td>
                              <td className="px-4 py-3 text-right font-mono">{p.kast_pct}%</td>
                            </>
                          )}
                          {scoreSubTab === 'tactics' && (
                            <>
                              <td className="px-3 py-3 text-right font-mono">{p.utility_damage}</td>
                              <td className="px-3 py-3 text-right font-mono">{p.assists}</td>
                              <td className="px-4 py-3 text-right font-mono font-bold">{p.rating.toFixed(2)}</td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: MURABBIY (COACH) */}
      {tab === 'coach' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="fp-card p-6 space-y-3">
            <div className="text-xs font-semibold text-[#34D399]">Kuchli tomonlaringiz</div>
            <h3 className="text-lg font-semibold">
              HLTV 2.1: {match.my_rating.toFixed(2)} · O&apos;yindagi tahlil
            </h3>
            <ul className="space-y-2 text-xs opacity-80 leading-relaxed">
              <li>• ADR ko&apos;rsatkichi: <strong>{match.my_adr}</strong> — raund boshiga barqaror zarar.</li>
              <li>• Headshot aniqligi: <strong>{match.my_hs_pct}%</strong> — birinchi o&apos;q nazorati yaxshi.</li>
              <li>• KAST: <strong>{match.my_kast_pct}%</strong> — jamoaviy trade va yordam yuqori.</li>
            </ul>
          </div>

          <div className="fp-card p-6 space-y-3">
            <div className="text-xs font-semibold text-[#60A5FA]">Keyingi o&apos;yin uchun</div>
            <h3 className="text-lg font-semibold">O&apos;sish nuqtalari</h3>
            <ul className="space-y-2 text-xs opacity-80 leading-relaxed">
              <li>• Opening duellarda flash yordamisiz chiqishlarni kamaytiring.</li>
              <li>• Post-plant vaziyatlarda crossfire pozitsiyalarini saqlang.</li>
              <li>• Issiqlik xaritasida eng ko&apos;p yutqazilgan burchaklarni tekshiring.</li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: 2D TAKROR KO'RISH */}
      {tab === 'replay' && (
        <Replay2DCanvas
          mapName={match.map_name}
          kills={match.kills}
          selectedRound={selectedRound}
          onSelectRound={setSelectedRound}
          totalRounds={match.rounds.length}
          focusPlayerName={mePlayer?.name}
          moments={[
            ...match.highlights.map((h) => ({ round: h.round, label: h.title, type: h.type })),
            ...clutches.map((c) => ({ round: c.round, label: `1v${c.vs} Klatch`, type: 'clutch' })),
          ]}
        />
      )}

      {/* TAB 4: RAUNDLAR */}
      {tab === 'rounds' && (
        <div className="fp-card divide-y" style={{ borderColor: 'var(--c-separator)' }}>
          {match.rounds.map((r) => {
            const myRoundKills = mePlayer
              ? match.kills.filter((k) => k.round === r.round && k.killer === mePlayer.name).length
              : 0;
            return (
              <div key={r.round} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold w-8">#{r.round}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      r.winner === 'CT' ? 'bg-[#0A84FF]/20 text-[#64D2FF]' : 'bg-[#D4A72C]/20 text-[#FFD60A]'
                    }`}
                  >
                    {r.winner}
                  </span>
                  <span className="opacity-70">{r.reason}</span>
                  <span className="opacity-50">MVP: {r.mvp}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono opacity-75">
                    {myRoundKills > 0 ? `${myRoundKills} kill` : "Frag yo'q"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRound(r.round);
                      setTab('replay');
                    }}
                    className="fp-btn-secondary px-3 py-1 text-[11px]"
                  >
                    2D
                  </button>
                  <button
                    type="button"
                    onClick={() => queueCustomRender(`${match.map_name} · ${r.round}-raund`, r.round, 'round', '1080p', 2)}
                    className="fp-btn-primary px-3 py-1 text-[11px]"
                  >
                    Yozish
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: O'LDIRISHLAR */}
      {tab === 'killfeed' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 text-xs">
            <select
              value={killRoundFilter}
              onChange={(e) => setKillRoundFilter(e.target.value)}
              className="fp-pill px-3.5 py-2 bg-transparent cursor-pointer"
            >
              <option value="all" className="bg-[#111520]">Barcha raundlar</option>
              {match.rounds.map((r) => (
                <option key={r.round} value={String(r.round)} className="bg-[#111520]">
                  {r.round}-raund
                </option>
              ))}
            </select>
            <select
              value={killPlayerFilter}
              onChange={(e) => setKillPlayerFilter(e.target.value)}
              className="fp-pill px-3.5 py-2 bg-transparent cursor-pointer"
            >
              <option value="all" className="bg-[#111520]">Barcha o&apos;yinchilar</option>
              {match.scoreboard.map((p) => (
                <option key={p.id} value={p.name} className="bg-[#111520]">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="fp-card divide-y divide-white/6">
            {filteredKills.slice(0, 80).map((k, idx) => (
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
        </div>
      )}

      {/* TAB 6: KLATCHLAR */}
      {tab === 'clutches' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'Hammasi'],
                ['won', 'Yutilgan'],
                ['lost', 'Yutqazilgan'],
                ['1v2', '1v2+'],
                ['1v3', '1v3+'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setClutchFilter(k)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                  clutchFilter === k ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70 hover:opacity-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {clutches.length === 0 ? (
            <div className="fp-card p-8 text-center text-xs opacity-60">Tanlangan filtr bo&apos;yicha klatchlar topilmadi.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {clutches.map((c, idx) => (
                <div key={idx} className="fp-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-mono opacity-55">R{c.round} · {c.team}</div>
                      <div className="font-semibold text-sm">{c.player}</div>
                    </div>
                    <div className="text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#60A5FA]/20 text-[#93C5FD]">
                        1v{c.vs}
                      </span>
                      <div className={`text-[11px] mt-1 font-semibold ${c.won ? 'text-[#34D399]' : 'text-[#FB7185]'}`}>
                        {c.won ? 'Yutilgan' : 'Yutqazilgan'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRound(c.round);
                        setTab('replay');
                      }}
                      className="flex-1 fp-btn-secondary py-1.5 text-[11px]"
                    >
                      2D da ko&apos;rish
                    </button>
                    <button
                      type="button"
                      onClick={() => queueCustomRender(`${match.map_name} · 1v${c.vs} Klatch (R${c.round})`, c.round, 'clutch', '1080p', 2)}
                      className="flex-1 fp-btn-amber py-1.5 text-[11px]"
                    >
                      MP4 yozish (🪙 2)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: DUELLAR (5x5 HEAD-TO-HEAD MATRIX) */}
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

      {/* TAB 8: BIRINCHI O'LDIRISHLAR (OPENING DUELS) */}
      {tab === 'opening' && (
        <div className="fp-card p-5 space-y-4">
          <h3 className="font-semibold text-sm">Birinchi o&apos;ldirishlar (Opening Duels)</h3>
          <div className="space-y-3">
            {match.scoreboard.map((p) => {
              const total = p.opening_kills + p.opening_deaths;
              const winPct = total > 0 ? Math.round((p.opening_kills / total) * 100) : 50;
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={p.is_me ? 'font-bold text-[#93C5FD]' : 'font-medium'}>{p.name}</span>
                    <span className="font-mono">
                      <span className="text-[#34D399]">{p.opening_kills} Yutgan</span> ·{' '}
                      <span className="text-[#FB7185]">{p.opening_deaths} Yutqazgan</span> ({winPct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#FB7185]/35 overflow-hidden">
                    <div className="h-full bg-[#34D399]" style={{ width: `${winPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 9: ISSIQLIK XARITASI (HEATMAP) */}
      {tab === 'heatmap' && (
        <div className="fp-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setHeatPlayer('all')}
                className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                  heatPlayer === 'all' ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70'
                }`}
              >
                Barcha o&apos;yinchilar
              </button>
              {match.scoreboard.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setHeatPlayer(p.name)}
                  className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                    heatPlayer === p.name ? 'bg-white text-[#090B10]' : 'fp-pill opacity-70'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setHeatShowKills((v) => !v)}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  heatShowKills ? 'bg-[#34D399]/20 text-[#34D399]' : 'fp-pill opacity-50'
                }`}
              >
                O&apos;ldirishlar
              </button>
              <button
                type="button"
                onClick={() => setHeatShowDeaths((v) => !v)}
                className={`px-3 py-1 rounded-full cursor-pointer ${
                  heatShowDeaths ? 'bg-[#FB7185]/20 text-[#FB7185]' : 'fp-pill opacity-50'
                }`}
              >
                O&apos;limlar
              </button>
            </div>
          </div>

          <div className="relative w-full aspect-video max-h-[420px] rounded-2xl bg-black/45 border border-white/10 overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center text-xs uppercase tracking-[0.25em] opacity-20 pointer-events-none">
              {match.map_name} RADAR HEATMAP
            </div>
            {heatPoints.map((pt, i) => (
              <React.Fragment key={i}>
                {heatShowKills && (heatPlayer === 'all' || pt.killer === heatPlayer) && (
                  <span
                    title={`Kill: ${pt.killer} (${pt.weapon})`}
                    className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 rounded-full bg-[#34D399]/60 blur-[2px]"
                    style={{ left: `${Math.max(4, Math.min(96, pt.x))}%`, top: `${Math.max(4, Math.min(96, pt.y))}%` }}
                  />
                )}
                {heatShowDeaths && (heatPlayer === 'all' || pt.victim === heatPlayer) && (
                  <span
                    title={`Death: ${pt.victim}`}
                    className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 rounded-full bg-[#FB7185]/60 blur-[2px]"
                    style={{
                      left: `${Math.max(4, Math.min(96, (pt.x + 6) % 94))}%`,
                      top: `${Math.max(4, Math.min(96, (pt.y + 5) % 94))}%`,
                    }}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: ULASHISH (O'YIN KARTASI) */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="fp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">O&apos;yin kartasi</h3>
              <button type="button" onClick={() => setShareOpen(false)} className="fp-pill p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1d2842] to-[#0b0f18] border border-white/15 space-y-3">
              <div className="flex items-center justify-between text-xs opacity-70">
                <span>csuzdemo.uz</span>
                <span>{match.source}</span>
              </div>
              <div className="text-2xl font-bold">
                {match.map_name} · {match.score_my}:{match.score_opp}
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
                <div className="p-2 rounded-xl bg-white/8">
                  <div className="opacity-55 text-[10px]">K/D/A</div>
                  <div className="font-bold">{match.my_kills}/{match.my_deaths}/{match.my_assists}</div>
                </div>
                <div className="p-2 rounded-xl bg-white/8">
                  <div className="opacity-55 text-[10px]">ADR</div>
                  <div className="font-bold">{match.my_adr}</div>
                </div>
                <div className="p-2 rounded-xl bg-white/8">
                  <div className="opacity-55 text-[10px]">HS%</div>
                  <div className="font-bold">{match.my_hs_pct}%</div>
                </div>
                <div className="p-2 rounded-xl bg-white/8">
                  <div className="opacity-55 text-[10px]">HLTV</div>
                  <div className="font-bold text-[#34D399]">{match.my_rating.toFixed(2)}</div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 1800);
                }}
                className="fp-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                {copiedShare ? 'Havola nusxalandi' : 'Havolani nusxalash'}
              </button>
              <button type="button" onClick={() => setShareOpen(false)} className="fp-btn-secondary px-4 py-2 text-xs">
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TO'LIQ O'YINNI YOZISH */}
      {fullRecordOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="fp-card max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">To&apos;liq o&apos;yinni yozish</h3>
              <button type="button" onClick={() => setFullRecordOpen(false)} className="fp-pill p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 text-xs flex items-center justify-between">
              <span>{match.rounds.length} raund × 5 tanga</span>
              <span className="font-bold text-[#FACC15] inline-flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" /> {fullMatchCost} tanga
              </span>
            </div>
            <div className="space-y-2">
              <div className="text-xs opacity-65">Video sifati</div>
              <div className="grid grid-cols-2 gap-2">
                {(['720p', '1080p'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setFullQuality(q)}
                    className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      fullQuality === q ? 'bg-white text-[#090B10]' : 'fp-pill opacity-75'
                    }`}
                  >
                    {q === '720p' ? '720p HD · 60 FPS' : '1080p Full HD · 60 FPS'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  ['hud', 'HUD: Demo'],
                  ['keys', 'Klaviatura tugmalari'],
                  ['voice', 'Ovozli chat'],
                  ['xray', 'X-ray'],
                  ['ratio43', '4:3 format'],
                  ['enemyPov', 'Raqib POV'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="fp-pill px-3 py-2 flex items-center justify-between cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={fullOpts[k]}
                    onChange={(e) => setFullOpts((prev) => ({ ...prev, [k]: e.target.checked }))}
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFullRecordOpen(false)} className="fp-btn-secondary px-4 py-2 text-xs">
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={submittingModal}
                onClick={() =>
                  queueCustomRender(`${match.map_name} · To'liq o'yin`, 1, 'full_match', fullQuality, fullMatchCost)
                }
                className="fp-btn-primary px-4 py-2 text-xs"
              >
                {submittingModal ? 'Yuborilmoqda...' : "To'liq o'yinni yozish"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RAUNDNI YOZISH */}
      {roundRecordOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="fp-card max-w-lg w-full max-h-[80vh] flex flex-col p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Yoziladigan raundni tanlang</h3>
              <button type="button" onClick={() => setRoundRecordOpen(false)} className="fp-pill p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y" style={{ borderColor: 'var(--c-separator)' }}>
              {match.rounds.map((r) => {
                const count = mePlayer
                  ? match.kills.filter((k) => k.round === r.round && k.killer === mePlayer.name).length
                  : 0;
                return (
                  <div key={r.round} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold mr-2">#{r.round}</span>
                      <span className="opacity-70">{count > 0 ? `${count} ta o'ldirish` : "Frag yo'q"}</span>
                    </div>
                    <button
                      type="button"
                      disabled={submittingModal}
                      onClick={() => queueCustomRender(`${match.map_name} · ${r.round}-raund`, r.round, 'round', '1080p', 2)}
                      className="fp-btn-primary px-3 py-1 text-[11px]"
                    >
                      Yozish (🪙 2)
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MONTAJ YARATISH (2-Step Wizard) */}
      {montageOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="fp-card max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Montaj yaratish · {montageStep}/2-bosqich</h3>
              <button type="button" onClick={() => setMontageOpen(false)} className="fp-pill p-1.5">
                <X className="w-4 h-4" />
              </button>
            </div>

            {montageStep === 1 ? (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-70">O&apos;ldirishlaringizni tanlang ({selectedKillIdxs.length})</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedKillIdxs(myKills.map((k) => k.idx))}
                      className="text-[#93C5FD] hover:underline cursor-pointer"
                    >
                      Hammasini tanlash
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedKillIdxs([])}
                      className="opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      Tozalash
                    </button>
                  </div>
                </div>
                <div className="max-h-60 overflow-y-auto flex flex-wrap gap-2">
                  {myKills.length === 0 ? (
                    <div className="text-xs opacity-60">Bu o&apos;yinda sizning o&apos;ldirishlaringiz topilmadi.</div>
                  ) : (
                    myKills.map((k) => {
                      const active = selectedKillIdxs.includes(k.idx);
                      return (
                        <button
                          key={k.idx}
                          type="button"
                          onClick={() =>
                            setSelectedKillIdxs((prev) =>
                              active ? prev.filter((x) => x !== k.idx) : [...prev, k.idx]
                            )
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-mono cursor-pointer ${
                            active ? 'bg-white text-[#090B10] font-semibold' : 'fp-pill opacity-75'
                          }`}
                        >
                          R{k.round} · {k.weapon} {k.headshot ? 'HS' : ''}
                        </button>
                      );
                    })
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setMontageOpen(false)} className="fp-btn-secondary px-4 py-2 text-xs">
                    Bekor qilish
                  </button>
                  <button
                    type="button"
                    disabled={selectedKillIdxs.length === 0}
                    onClick={() => setMontageStep(2)}
                    className="fp-btn-primary px-4 py-2 text-xs disabled:opacity-40"
                  >
                    Keyingi: sozlamalar →
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-white/5 text-xs space-y-1">
                  <div>Tanlangan o&apos;ldirishlar: <strong>{selectedKillIdxs.length} ta</strong></div>
                  <div>Narxi: <strong>🪙 {Math.max(5, selectedKillIdxs.length)} tanga</strong></div>
                </div>
                <div className="flex justify-between gap-2">
                  <button type="button" onClick={() => setMontageStep(1)} className="fp-btn-secondary px-4 py-2 text-xs">
                    ← Orqaga
                  </button>
                  <button
                    type="button"
                    disabled={submittingModal}
                    onClick={() =>
                      queueCustomRender(
                        `${match.map_name} · Montaj (${selectedKillIdxs.length} kill)`,
                        1,
                        'compilation',
                        '1080p',
                        Math.max(5, selectedKillIdxs.length)
                      )
                    }
                    className="fp-btn-primary px-4 py-2 text-xs"
                  >
                    {submittingModal ? 'Yuborilmoqda...' : 'Montajni yaratish'}
                  </button>
                </div>
              </>
            )}
          </div>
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
