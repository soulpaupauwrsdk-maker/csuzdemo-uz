import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChevronDown,
  Clapperboard,
  Coins,
  Menu,
  Moon,
  Send,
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

export const LandingPage: React.FC = () => {
  const { user, remoteConfig, theme, toggleTheme } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>('1');

  useEffect(() => {
    const inTg = Boolean((window as unknown as { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData);
    if (inTg && user) {
      navigate('/matches', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    apiFetch<{ items: FaqItem[] }>(`/faq?lang=${lang}`)
      .then((res) => setFaqItems(res.items))
      .catch(() => setFaqItems([]));
  }, [lang]);

  const costs = remoteConfig?.costs;

  return (
    <div className="min-h-screen" style={{ color: 'var(--c-label)' }}>
      {/* Floating Liquid Glass Capsule Navbar */}
      <div className="sticky top-4 z-40 px-4">
        <header className="max-w-5xl mx-auto h-14 px-4 sm:px-5 rounded-full fp-glass flex items-center justify-between">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium opacity-75">
            <a href="#features" className="hover:opacity-100 transition-opacity">{t('navFeatures')}</a>
            <a href="#how-it-works" className="hover:opacity-100 transition-opacity">{t('navHow')}</a>
            <a href="#coins" className="hover:opacity-100 transition-opacity">{t('navCoins')}</a>
            <Link to="/developers/api" className="hover:opacity-100 transition-opacity">{t('navApi')}</Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              className="text-xs font-medium rounded-full px-2.5 py-1.5 outline-none cursor-pointer"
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
              className="hidden sm:inline-flex p-2 rounded-full cursor-pointer"
              style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Menu"
              className="md:hidden p-2 rounded-full cursor-pointer"
              style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link
              to={user ? '/matches' : '/login'}
              className="fp-btn-primary text-xs px-4 py-1.5 whitespace-nowrap"
            >
              {user ? t('dashboard') : t('login')}
            </Link>
          </div>
        </header>
      </div>

      {menuOpen && (
        <div className="md:hidden fixed top-20 left-4 right-4 z-50 fp-card p-4 space-y-2">
          <a href="#features" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-medium">{t('navFeatures')}</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-medium">{t('navHow')}</a>
          <a href="#coins" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-medium">{t('navCoins')}</a>
          <Link to="/developers/api" onClick={() => setMenuOpen(false)} className="block py-2 text-sm font-medium">{t('navApi')}</Link>
        </div>
      )}

      {/* 1. SERENE CENTERED HERO + FLOATING GLASS APP WINDOW */}
      <section className="max-w-4xl mx-auto px-4 md:px-8 pt-16 md:pt-24 pb-16 text-center space-y-8">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-medium fp-pill opacity-85">
            <span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA]" />
            <span>{t('heroBadge')}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-[1.06]">
            {t('heroTitle1')}
            <br />
            <span style={{ color: 'var(--c-label-2)' }}>{t('heroTitle2')}</span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
            {t('heroDesc')}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (user) {
                  navigate('/matches');
                } else {
                  window.location.href = '/api/auth/steam/start?returnTo=/matches';
                }
              }}
              className="w-full sm:w-auto fp-btn-primary px-7 py-3 text-sm"
            >
              {t('loginSteam')}
            </button>
            <button
              type="button"
              onClick={() => navigate(user ? '/matches' : '/login?provider=faceit')}
              className="w-full sm:w-auto fp-btn-amber px-7 py-3 text-sm"
            >
              {t('loginFaceit')}
            </button>
          </div>

          <div className="text-xs opacity-60">{t('freeStart')}</div>
        </div>

        {/* Floating Liquid Glass Match Preview */}
        <div className="pt-4 text-left">
          <HeroTacticalBoard />
        </div>
      </section>

      {/* 2. CLEAN 3-CARD GLASS FEATURES */}
      <section id="features" className="max-w-5xl mx-auto px-4 md:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: BarChart3,
              title: '37 ta o‘yin ko‘rsatkichi',
              desc: 'HLTV 2.1 Rating, ADR, KAST%, Counter-Strafing va utiliti samaradorligi har bir .dem fayldan aniq hisoblanadi.',
            },
            {
              icon: Clapperboard,
              title: 'Avtomatik MP4 kliplar',
              desc: 'Ace, 4K, 3K va Clutch momentlar avtomatik topiladi. 1080p/2K, 120/240 FPS hamda Reels formatida yuklab oling.',
            },
            {
              icon: Send,
              title: '@csuzdemo_bot ga yuborish',
              desc: 'Telegram botni bir marta ulang — klipingiz tayyor bo‘lishi bilan chatga o‘zi yetkazib beradi.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="fp-card p-6 space-y-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center"
                  style={{
                    background: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                  }}
                >
                  <Icon className="w-4 h-4 text-[#60A5FA]" />
                </div>
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section id="how-it-works" className="max-w-5xl mx-auto px-4 md:px-8 py-14">
        <div className="fp-card p-7 md:p-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { n: '1', title: 'Steam orqali kiring', desc: 'Parolsiz rasmiy Steam OpenID orqali 5 soniyada akkaunt ochiladi.' },
            { n: '2', title: '.dem faylni yuklang', desc: 'Tizim o‘yinni tahlil qilib, 2D xarita va eng yaxshi raundlarni ajratadi.' },
            { n: '3', title: 'Telegramdan oling', desc: 'Klip sifatini tanlang — tayyor MP4 @csuzdemo_bot ga keladi.' },
          ].map((s) => (
            <div key={s.n} className="space-y-2.5">
              <div className="w-8 h-8 rounded-full fp-pill flex items-center justify-center text-xs font-semibold">
                {s.n}
              </div>
              <h3 className="font-semibold text-base">{s.title}</h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. COINS */}
      <section id="coins" className="max-w-5xl mx-auto px-4 md:px-8 py-14">
        <div className="fp-card p-7 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-md">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FACC15]">
              <Coins className="w-3.5 h-3.5" /> Tangalar tizimi
            </div>
            <h2 className="text-2xl md:text-3xl font-semibold">Tahlil bepul. Tangalar faqat klip uchun.</h2>
            <p className="text-sm" style={{ color: 'var(--c-label-2)' }}>
              Boshlanishida {remoteConfig?.starter_coins ?? 20} ta tanga va har kuni bepul kunlik bonus beriladi.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full md:w-auto md:min-w-[320px]">
            {[
              { label: 'Bitta highlight', val: `${costs?.single_highlight ?? 2} tanga` },
              { label: 'To‘liq narezka', val: `${costs?.compilation ?? 3} tanga` },
              { label: 'Montaj', val: `${costs?.montage ?? 2} tanga` },
              { label: 'Kunlik bonus', val: `+${remoteConfig?.daily_free_coins ?? 3} tanga` },
            ].map((row) => (
              <div
                key={row.label}
                className="rounded-2xl p-4"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                <div className="text-[11px] opacity-60">{row.label}</div>
                <div className="text-sm font-semibold mt-1">{row.val}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQ */}
      <section className="max-w-3xl mx-auto px-4 md:px-8 py-14">
        <h2 className="text-2xl font-semibold text-center mb-6">Ko‘p so‘raladigan savollar</h2>
        <div className="space-y-2.5">
          {faqItems.map((item) => {
            const isOpen = openFaq === item.id;
            return (
              <div key={item.id} className="fp-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left font-medium text-sm cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t py-8 px-4 md:px-8 mt-8" style={{ borderColor: 'var(--c-separator)' }}>
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs opacity-65">
          <div className="flex items-center gap-3">
            <BrandLogo />
          </div>
          <div className="flex items-center gap-5">
            <Link to="/developers/api" className="hover:opacity-100">API</Link>
            <Link to="/terms" className="hover:opacity-100">Shartlar</Link>
            <Link to="/privacy" className="hover:opacity-100">Maxfiylik</Link>
            <span>&copy; 2026 csuzdemo.uz</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
