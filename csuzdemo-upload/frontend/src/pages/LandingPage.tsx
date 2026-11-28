import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Check,
  ChevronDown,
  Clapperboard,
  Coins,
  Crosshair,
  Flame,
  Menu,
  Moon,
  Send,
  Shield,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { HeroTacticalBoard } from '../components/HeroTacticalBoard';
import { useAuth } from '../context/AuthContext';
import { useI18n, type Lang } from '../i18n';
import { apiFetch } from '../api/client';

interface FaqItem {
  id: string;
  q: string;
  a: string;
}

const METRIC_GROUPS = [
  { group: 'Aim & Mechanics', items: ['First Bullet Acc', 'Counter-Strafe %', 'Crosshair Placement', 'Spray Control', 'Time to Damage'] },
  { group: 'Impact & Duels', items: ['HLTV 2.1 Rating', 'Opening Win %', 'Trade Kills %', 'KAST %', '1vX Clutches'] },
  { group: 'Tactics & Utility', items: ['Utility Damage', 'Flash Assists', '2D Radar Replay', 'Kill/Death Heatmap', 'Auto Ace/4K'] },
];

export const LandingPage: React.FC = () => {
  const { user, remoteConfig, theme, toggleTheme } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>('1');

  useEffect(() => {
    apiFetch<{ items: FaqItem[] }>(`/faq?lang=${lang}`)
      .then((res) => setFaqItems(res.items))
      .catch(() => setFaqItems([]));
  }, [lang]);

  const costs = remoteConfig?.costs;

  return (
    <div className="min-h-screen hero-glow" style={{ background: 'var(--c-bg)', color: 'var(--c-label)' }}>
      {/* Top Tactical Navigation */}
      <header
        className="sticky top-0 z-40 h-16 px-4 md:px-8 flex items-center justify-between fp-glass border-b"
        style={{ borderColor: 'var(--c-border)' }}
      >
        <Link to="/" className="shrink-0">
          <BrandLogo />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider opacity-80">
          <a href="#features" className="hover:text-[#00E5A0] transition-colors">{t('navFeatures')}</a>
          <a href="#how-it-works" className="hover:text-[#00E5A0] transition-colors">{t('navHow')}</a>
          <a href="#coins" className="hover:text-[#00E5A0] transition-colors">{t('navCoins')}</a>
          <Link to="/developers/api" className="hover:text-[#00E5A0] transition-colors">{t('navApi')}</Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
            className="text-xs font-mono font-bold rounded-lg px-2 py-1.5 outline-none cursor-pointer"
            style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
          >
            <option value="uz">UZ</option>
            <option value="ru">RU</option>
            <option value="en">EN</option>
          </select>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="hidden sm:inline-flex p-2 rounded-lg cursor-pointer"
            style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu"
            className="md:hidden p-2 rounded-lg cursor-pointer"
            style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link
            to={user ? '/matches' : '/login'}
            className="fp-btn-primary text-xs px-3.5 sm:px-4 py-2 whitespace-nowrap"
          >
            {user ? t('dashboard') : t('login')}
          </Link>
        </div>
      </header>

      {menuOpen && (
        <div className="md:hidden fixed top-16 left-4 right-4 z-50 fp-card p-4 space-y-2">
          <a href="#features" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-semibold">{t('navFeatures')}</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-semibold">{t('navHow')}</a>
          <a href="#coins" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-semibold">{t('navCoins')}</a>
          <Link to="/developers/api" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-semibold">{t('navApi')}</Link>
        </div>
      )}

      {/* 1. HERO — ESPORTS TELEMETRY LAYOUT */}
      <section className="max-w-6xl mx-auto px-4 md:px-8 pt-12 md:pt-18 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider bg-[#00E5A0]/12 text-[#00E5A0] border border-[#00E5A0]/30">
            <Crosshair className="w-3.5 h-3.5" />
            <span>{t('heroBadge')}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-black leading-[1.08]">
            {t('heroTitle1')}{' '}
            <span className="bg-gradient-to-r from-[#00E5A0] to-[#38BDF8] bg-clip-text text-transparent">
              {t('heroTitle2')}
            </span>
          </h1>

          <p className="text-sm md:text-base leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
            {t('heroDesc')}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate(user ? '/matches' : '/login')}
              className="fp-btn-primary px-6 py-3.5 text-sm inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {t('loginSteam')}
            </button>
            <button
              type="button"
              onClick={() => navigate(user ? '/matches' : '/login')}
              className="fp-btn-secondary px-6 py-3.5 text-sm inline-flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4 text-[#38BDF8]" />
              {t('loginFaceit')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono" style={{ color: 'var(--c-label-2)' }}>
            <span className="inline-flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#FACC15]" /> {t('freeStart')}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <HeroTacticalBoard />
        </div>
      </section>

      {/* 2. ASYMMETRIC BENTO GRID FEATURES */}
      <section id="features" className="max-w-6xl mx-auto px-4 md:px-8 py-14 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono font-bold uppercase text-[#00E5A0] mb-1">Core Architecture</div>
            <h2 className="text-2xl md:text-3xl font-black">Built for competitive CS2 players</h2>
          </div>
          <span className="text-xs font-mono opacity-60">Native Rust .dem parser · Supabase Cloud · Telegram Bot</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 fp-card p-6 space-y-4 bg-gradient-to-br from-[#00E5A0]/10 via-transparent to-transparent">
            <div className="w-10 h-10 rounded-xl bg-[#00E5A0]/15 text-[#00E5A0] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black">37 Pro Telemetry Metrics &amp; Rank Benchmarks</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
              Upload any genuine CS2 .dem file or sync FACEIT matches. Instantly measure Counter-Strafing, Time-to-Damage, Opening Duels, Utility Impact, and KAST% across all 10 players.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {METRIC_GROUPS.map((g) => (
                <div key={g.group} className="p-3 rounded-xl bg-black/25 border border-white/8 space-y-1.5">
                  <div className="text-[11px] font-mono font-bold text-[#38BDF8]">{g.group}</div>
                  {g.items.map((it) => (
                    <div key={it} className="text-[11px] opacity-80 flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-[#00E5A0]" /> {it}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-5 grid grid-rows-2 gap-5">
            <div className="fp-card p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/15 text-[#38BDF8] flex items-center justify-center">
                <Clapperboard className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black">5-Mode MP4 Highlight Engine</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
                Auto-detects Aces, 4Ks, 3Ks, and Clutches. Export 720p/1080p/2K up to 240 FPS in horizontal 16:9 or vertical 9:16 Reels.
              </p>
            </div>

            <div className="fp-card p-6 space-y-2.5 border-[#38BDF8]/25">
              <div className="w-10 h-10 rounded-xl bg-[#00E5A0]/15 text-[#00E5A0] flex items-center justify-center">
                <Send className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-black">Direct @csuzdemo_bot Delivery</h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
                Link your Telegram in 1 tap. The moment a clip finishes rendering, @csuzdemo_bot delivers it straight to your chat in your chosen language.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WORKFLOW TIMELINE */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 md:px-8 py-14">
        <div className="text-center mb-10">
          <div className="text-xs font-mono font-bold uppercase text-[#38BDF8] mb-1">3-Step Pipeline</div>
          <h2 className="text-2xl md:text-3xl font-black">From Demo File to Pro Clip in Minutes</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { n: 'STEP 01', icon: Shield, title: 'Connect Steam or FACEIT', desc: 'Instant OpenID 2.0 Steam login or FACEIT OAuth2 — no passwords shared.' },
            { n: 'STEP 02', icon: Activity, title: 'Inspect 2D Radar & Stats', desc: 'Analyze every round, killfeed event, heatmap, and auto-tagged highlight.' },
            { n: 'STEP 03', icon: Send, title: 'Render & Receive in Telegram', desc: 'Pick resolution/FPS and receive your finished MP4 right in @csuzdemo_bot.' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.n} className="fp-card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono font-bold text-[#00E5A0]">{s.n}</span>
                  <Icon className="w-5 h-5 text-[#38BDF8]" />
                </div>
                <h3 className="font-bold text-base">{s.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--c-label-2)' }}>{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. COINS & TRANSPARENT RATES */}
      <section id="coins" className="max-w-6xl mx-auto px-4 md:px-8 py-14">
        <div className="fp-card p-7 md:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-gradient-to-r from-[#00E5A0]/8 via-transparent to-[#38BDF8]/8">
          <div className="lg:col-span-6 space-y-3">
            <div className="text-xs font-mono font-bold uppercase text-[#00E5A0]">Fair Coin System</div>
            <h2 className="text-2xl md:text-3xl font-black">Analytics are free. Coins only power MP4 renders.</h2>
            <p className="text-sm" style={{ color: 'var(--c-label-2)' }}>
              Every account starts with <strong className="text-[#FACC15]">{remoteConfig?.starter_coins ?? 20} free coins</strong> plus daily free claims.
            </p>
          </div>
          <div className="lg:col-span-6 grid grid-cols-2 gap-3 text-xs">
            {[
              { label: 'Single Highlight', val: `${costs?.single_highlight ?? 2} coins` },
              { label: 'Match Compilation', val: `${costs?.compilation ?? 3} coins` },
              { label: 'Montage + Music', val: `${costs?.montage ?? 2} coins` },
              { label: 'Daily Free Bonus', val: `+${remoteConfig?.daily_free_coins ?? 3} / day` },
            ].map((item) => (
              <div key={item.label} className="p-4 rounded-xl bg-black/25 border border-white/10">
                <div className="opacity-65 mb-1">{item.label}</div>
                <div className="text-base font-mono font-black text-[#FACC15]">{item.val}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQ */}
      <section className="max-w-3xl mx-auto px-4 md:px-8 py-12">
        <h2 className="text-2xl font-black text-center mb-6">Frequently Asked Questions</h2>
        <div className="space-y-2.5">
          {faqItems.map((item) => {
            const isOpen = openFaq === item.id;
            return (
              <div key={item.id} className="fp-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-semibold text-sm cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[#00E5A0] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs md:text-sm leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t py-8 px-4 md:px-8 mt-8" style={{ borderColor: 'var(--c-border)' }}>
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs" style={{ color: 'var(--c-label-2)' }}>
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span>· {t('brandSub')}</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/developers/api" className="hover:text-[#00E5A0]">API Docs</Link>
            <Link to="/terms" className="hover:text-[#00E5A0]">Terms</Link>
            <Link to="/privacy" className="hover:text-[#00E5A0]">Privacy</Link>
            <span>&copy; 2026 CSUZDEMO (csuzdemo.uz)</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
