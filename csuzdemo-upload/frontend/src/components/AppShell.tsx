import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Backpack,
  BarChart3,
  Bell,
  BookOpen,
  Box,
  Clapperboard,
  Coins,
  Crosshair,
  Flame,
  HelpCircle,
  LogOut,
  Moon,
  Shield,
  Sun,
  Swords,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { FaceitLevelBadge } from './FaceitLevelBadge';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useI18n, type Lang } from '../i18n';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, theme, toggleTheme, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifUnread, setNotifUnread] = useState(true);

  const mainNav = [
    { to: '/stats', label: 'Statistika', icon: BarChart3 },
    { to: '/matches', label: "O'yinlar", icon: Swords },
    { to: '/replay3d', label: "3D demo ko'rish", icon: Box },
    { to: '/clips', label: 'Kliplar', icon: Clapperboard },
    { to: '/loadouts', label: "Qurol to'plamlari", icon: Backpack },
    { to: '/records', label: 'Rekordlar', icon: Trophy },
  ];

  const discoverNav = [
    { to: '/feed', label: 'Reels', icon: Flame },
    { to: '/profile', label: 'Profilim', icon: User },
    { to: '/tools', label: 'Pritsel', icon: Crosshair },
    { to: '/tournaments', label: 'Turnirlar', icon: Trophy },
    { to: '/friends', label: 'Solishtirish', icon: Users },
    { to: '/guides', label: "Qo'llanmalar", icon: BookOpen },
    { to: '/faq', label: 'FAQ', icon: HelpCircle },
  ];

  const handleOpenTelegramLink = async () => {
    try {
      const res = await apiFetch<{ deep_link: string | null }>('/telegram/link-token', {
        method: 'POST',
        body: JSON.stringify({ lang }),
      });
      window.open(res.deep_link || 'https://t.me/csuzdemo_bot', '_blank', 'noopener,noreferrer');
    } catch {
      window.open('https://t.me/csuzdemo_bot', '_blank', 'noopener,noreferrer');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const renderNavLink = (item: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors ${
            isActive
              ? 'bg-white/14 text-white font-semibold'
              : 'hover:bg-white/6 opacity-75 hover:opacity-100'
          }`
        }
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </NavLink>
    );
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ color: 'var(--c-label)' }}>
      {/* Desktop Liquid Glass Sidebar */}
      <aside
        className="hidden md:flex md:flex-col w-[248px] shrink-0 border-r sticky top-0 h-screen p-4 justify-between fp-glass overflow-y-auto"
        style={{ borderColor: 'var(--c-border)', borderRadius: 0 }}
      >
        <div className="space-y-4">
          <Link to="/" className="block px-2 py-1.5">
            <BrandLogo />
          </Link>

          <nav className="space-y-0.5">{mainNav.map(renderNavLink)}</nav>

          <div className="pt-3 border-t space-y-0.5" style={{ borderColor: 'var(--c-separator)' }}>
            <div className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-45">
              Kashf etish
            </div>
            {discoverNav.map(renderNavLink)}
          </div>

          {user?.role === 'admin' && (
            <div className="pt-2">
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2 rounded-xl text-[13px] font-semibold border transition-colors ${
                    isActive
                      ? 'bg-white text-[#090B10] border-white'
                      : 'border-[#60A5FA]/35 text-[#93C5FD] hover:bg-[#60A5FA]/10'
                  }`
                }
              >
                <Shield className="w-4 h-4" />
                <span>Admin Panel</span>
              </NavLink>
            </div>
          )}
        </div>

        {user && (
          <div className="pt-4 mt-4 border-t" style={{ borderColor: 'var(--c-separator)' }}>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold hover:bg-white/8 transition-colors cursor-pointer"
              style={{ border: '1px solid var(--c-border)' }}
            >
              <LogOut className="w-3.5 h-3.5" />
              {t('logout')}
            </button>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Sticky Topbar */}
        <header
          className="sticky top-0 z-50 h-14 px-4 md:px-6 flex items-center justify-between border-b backdrop-blur-2xl"
          style={{ background: 'var(--c-glass-strong)', borderColor: 'var(--c-border)' }}
        >
          <div className="flex items-center gap-3 md:hidden">
            <Link to="/">
              <BrandLogo compact />
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs opacity-60">
            <span className="inline-block w-2 h-2 rounded-full bg-[#34D399]" />
            <span>csuzdemo.uz</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenTelegramLink}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium fp-pill hover:border-[#60A5FA]/50 transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#60A5FA]" />
              <span>Telegram Bot</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-label="Bildirishnomalar"
                className="p-2 rounded-full fp-pill relative hover:border-white/30 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                {notifUnread && <span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA] absolute top-1.5 right-1.5" />}
              </button>

              {notifOpen && (
                <div
                  className="absolute right-0 top-11 w-72 rounded-2xl p-4 space-y-2.5 z-[80] shadow-[0_24px_60px_rgba(0,0,0,0.85)] border border-white/15 backdrop-blur-2xl"
                  style={{ background: 'rgba(13, 17, 26, 0.96)' }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">Bildirishnomalar</span>
                    <button
                      type="button"
                      onClick={() => setNotifUnread(false)}
                      className="text-[11px] text-[#93C5FD] hover:underline cursor-pointer"
                    >
                      Hammasini o&apos;qilgan
                    </button>
                  </div>
                  <div className="text-xs text-slate-300 p-3 rounded-xl bg-white/[0.06] border border-white/10 space-y-1">
                    <div className="font-semibold text-white">CSUZDEMO tayyor</div>
                    <div className="leading-relaxed">Yangi tahlil qilingan o&apos;yinlar va tayyor MP4 kliplaringiz shu yerda hamda Telegram botda ko&apos;rinadi.</div>
                  </div>
                </div>
              )}
            </div>

            {user && (
              <Link
                to="/coins"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#FACC15]/14 text-[#FACC15] border border-[#FACC15]/25"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>{user.coins}</span>
              </Link>
            )}

            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => {
                const next = e.target.value as Lang;
                setLang(next);
                if (user) {
                  void apiFetch('/telegram/language', {
                    method: 'POST',
                    body: JSON.stringify({ lang: next }),
                  }).catch(() => undefined);
                }
              }}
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
              className="p-2 rounded-full cursor-pointer"
              style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {user && user.faceit_elo > 0 && (
              <Link
                to="/stats"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full fp-pill hover:border-white/30"
              >
                <FaceitLevelBadge elo={user.faceit_elo} size="sm" showElo />
              </Link>
            )}

            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full fp-pill cursor-pointer"
                >
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.username}
                      className="w-6 h-6 rounded-full object-cover border border-white/20"
                    />
                  ) : (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: user.avatar_color }}
                    >
                      {user.username.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline text-xs font-semibold max-w-[110px] truncate">
                    {user.username}
                  </span>
                </button>

                {profileMenuOpen && (
                  <div
                    className="absolute right-0 top-11 w-52 rounded-2xl p-2 space-y-1 z-[80] shadow-[0_24px_60px_rgba(0,0,0,0.85)] border border-white/15 backdrop-blur-2xl text-xs"
                    style={{ background: 'rgba(13, 17, 26, 0.96)' }}
                  >
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-3 py-2 rounded-xl hover:bg-white/10"
                    >
                      Profilim &amp; Integratsiya
                    </Link>
                    <Link
                      to="/stats"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-3 py-2 rounded-xl hover:bg-white/10"
                    >
                      Statistika
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 text-[#FB7185] cursor-pointer"
                    >
                      Chiqish
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-[1280px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Tabbar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 px-2 flex items-center justify-around fp-glass border-t"
        style={{ borderColor: 'var(--c-border)', borderRadius: 0 }}
      >
        {[
          { to: '/matches', icon: Swords, label: "O'yinlar" },
          { to: '/clips', icon: Clapperboard, label: 'Kliplar' },
          { to: '/feed', icon: Flame, label: 'Reels' },
          { to: '/profile', icon: User, label: 'Profil' },
          { to: '/stats', icon: BarChart3, label: 'Statistika' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[10px] font-semibold px-2 py-1 rounded-xl ${
                  isActive ? 'text-white' : 'opacity-60'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
