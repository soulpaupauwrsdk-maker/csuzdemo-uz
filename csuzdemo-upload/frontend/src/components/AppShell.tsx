import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Clapperboard,
  Coins,
  Crosshair,
  Flame,
  LogOut,
  Moon,
  Shield,
  Sun,
  Swords,
  Upload,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useI18n, type Lang } from '../i18n';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, theme, toggleTheme, logout } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();

  const navItems = [
    { to: '/matches', label: t('navMatches'), icon: Swords },
    { to: '/import', label: t('navImport'), icon: Upload },
    { to: '/clips', label: t('navClips'), icon: Clapperboard },
    { to: '/feed', label: t('navFeed'), icon: Flame },
    { to: '/stats', label: t('navStats'), icon: BarChart3 },
    { to: '/coins', label: t('navCoins'), icon: Coins },
    { to: '/tools', label: t('navTools'), icon: Crosshair },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ background: 'var(--c-bg)', color: 'var(--c-label)' }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden md:flex md:flex-col w-[248px] shrink-0 border-r sticky top-0 h-screen p-4 justify-between"
        style={{ background: 'var(--c-surface-1)', borderColor: 'var(--c-border)' }}
      >
        <div>
          <Link to="/" className="block px-2 py-2 mb-5">
            <BrandLogo />
          </Link>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#00E5A0]/16 text-[#38BDF8] font-semibold'
                        : 'hover:bg-white/5 opacity-75 hover:opacity-100'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium mt-3 border transition-colors ${
                    isActive
                      ? 'bg-[#00E5A0] text-[#04130E] border-[#00E5A0]'
                      : 'border-[#00E5A0]/35 text-[#38BDF8] hover:bg-[#00E5A0]/10'
                  }`
                }
              >
                <Shield className="w-4 h-4" />
                <span>{t('navAdmin')}</span>
              </NavLink>
            )}
          </nav>
        </div>

        {/* User Footer Card */}
        {user && (
          <div className="pt-4 border-t" style={{ borderColor: 'var(--c-border)' }}>
            <div className="flex items-center gap-3 mb-3 px-1">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.username}
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/15"
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0"
                  style={{ backgroundColor: user.avatar_color }}
                >
                  {user.username.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{user.username}</div>
                <div className="text-xs opacity-60 truncate">
                  {user.steam_id ? `Steam · ${user.steam_id.slice(-4)}` : `ELO ${user.faceit_elo}`} · {user.role.toUpperCase()}
                </div>
              </div>
            </div>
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
          className="sticky top-0 z-30 h-14 px-4 md:px-6 flex items-center justify-between fp-glass border-b"
          style={{ borderColor: 'var(--c-border)' }}
        >
          <div className="flex items-center gap-3 md:hidden">
            <Link to="/">
              <BrandLogo compact />
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs opacity-65">
            <span className="inline-block w-2 h-2 rounded-full bg-[#30D158]" />
            <span>Local Engine Online · CS2 Parser Ready</span>
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <Link
                to="/coins"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FFD60A]/14 text-[#FFD60A] border border-[#FFD60A]/30"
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
              className="text-xs font-semibold rounded-full px-2.5 py-1.5 outline-none cursor-pointer"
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
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-[1280px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Tabbar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 px-2 flex items-center justify-around fp-glass border-t"
        style={{ borderColor: 'var(--c-border)' }}
      >
        {[
          { to: '/matches', icon: Swords, label: 'Matches' },
          { to: '/import', icon: Upload, label: 'Import' },
          { to: '/clips', icon: Clapperboard, label: 'Clips' },
          { to: '/coins', icon: Coins, label: 'Coins' },
          ...(user?.role === 'admin'
            ? [{ to: '/admin', icon: Shield, label: 'Admin' }]
            : [{ to: '/feed', icon: Flame, label: 'Feed' }]),
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[10px] font-semibold px-2 py-1 rounded-xl ${
                  isActive ? 'text-[#00E5A0]' : 'opacity-65'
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
