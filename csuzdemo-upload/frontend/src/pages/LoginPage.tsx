import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Flame, Mail, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PublicUser } from '../types';

interface ProvidersStatus {
  steam: { enabled: boolean; mode: string; api_key_configured: boolean; callback_url: string };
  faceit: { enabled: boolean; mode: string; oauth_configured: boolean; api_key_configured: boolean; callback_url: string };
}

const ERROR_MESSAGES: Record<string, string> = {
  steam_cancelled: 'Steam orqali kirish bekor qilindi.',
  steam_invalid_signature: 'Steam tekshiruvi tasdiqlanmadi. Qayta urinib ko‘ring.',
  steam_invalid_id: 'SteamID64 o‘qib bo‘lmadi.',
  steam_network_error: 'Steam serveriga ulanib bo‘lmadi.',
  faceit_invalid_state: 'FACEIT sessiyasi tugadi. Qayta urinib ko‘ring.',
  faceit_token_failed: 'FACEIT avtorizatsiyasi amalga oshmadi.',
  faceit_network_error: 'FACEIT serveriga ulanib bo‘lmadi.',
};

export const LoginPage: React.FC = () => {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/matches';
  const queryError = searchParams.get('error');
  const initialProvider = searchParams.get('provider');

  const [providers, setProviders] = useState<ProvidersStatus | null>(null);
  const [mode, setMode] = useState<'providers' | 'faceit' | 'login' | 'register'>(
    initialProvider === 'faceit' ? 'faceit' : 'providers'
  );
  const [faceitNick, setFaceitNick] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(queryError ? ERROR_MESSAGES[queryError] || queryError : null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch<ProvidersStatus>('/auth/providers').then(setProviders).catch(() => undefined);
  }, []);

  const handleSteamLogin = () => {
    window.location.href = `/api/auth/steam/start?returnTo=${encodeURIComponent(returnTo)}`;
  };

  const handleFaceitButton = () => {
    setError(null);
    if (providers?.faceit.oauth_configured) {
      window.location.href = `/api/auth/faceit/start?returnTo=${encodeURIComponent(returnTo)}`;
      return;
    }
    setMode('faceit');
  };

  const handleFaceitNickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faceitNick.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/auth/faceit/nickname', {
        method: 'POST',
        body: JSON.stringify({ nickname: faceitNick.trim() }),
      });
      loginWithToken(res.token, res.user);
      navigate(returnTo);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const body = mode === 'register' ? { username, email, password } : { email, password };
      const res = await apiFetch<{ token: string; user: PublicUser }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      loginWithToken(res.token, res.user);
      navigate(returnTo);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: 'var(--c-bg)', color: 'var(--c-label)' }}
    >
      <Link to="/" className="mb-8">
        <BrandLogo />
      </Link>

      <div className="w-full max-w-[430px] fp-card p-7 space-y-5">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === 'faceit'
              ? 'FACEIT orqali kirish'
              : mode === 'register'
              ? "Ro'yxatdan o'tish"
              : 'Hisobga kirish'}
          </h1>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
            {mode === 'faceit'
              ? "FACEIT nikneymingizni kiriting — ELO, barcha CS2 o'yinlaringiz va statistikangiz avtomatik yuklanadi."
              : "Steam yoki FACEIT akkauntingiz orqali kiring — barcha o'yinlaringiz va kliplaringiz bir joyda."}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl text-xs font-medium bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30 leading-relaxed">
            {error}
          </div>
        )}

        {mode === 'providers' ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleSteamLogin}
              className="w-full py-3.5 px-4 rounded-2xl font-semibold text-sm bg-gradient-to-r from-[#1b2838] to-[#233a54] hover:brightness-110 text-white border border-[#66c0f4]/30 inline-flex items-center justify-between cursor-pointer transition-all"
            >
              <span className="inline-flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#66c0f4]" />
                Steam orqali kirish
              </span>
              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#34D399]/20 text-[#34D399] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> OpenID
              </span>
            </button>

            <button
              type="button"
              onClick={handleFaceitButton}
              className="w-full fp-btn-amber py-3.5 px-4 rounded-2xl text-sm inline-flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-[#FBBF24]" />
                FACEIT orqali kirish
              </span>
              <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-black/25 text-[#FDE68A] inline-flex items-center gap-1">
                CS2 ELO <ArrowRight className="w-3 h-3" />
              </span>
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t" style={{ borderColor: 'var(--c-separator)' }} />
              </div>
              <div className="relative flex justify-center text-[11px]">
                <span className="px-3 rounded-full fp-pill opacity-65">yoki</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full fp-btn-secondary py-2.5 text-xs inline-flex items-center justify-center gap-2"
            >
              <Mail className="w-3.5 h-3.5" /> Email va parol bilan kirish
            </button>
          </div>
        ) : mode === 'faceit' ? (
          <form onSubmit={handleFaceitNickSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium opacity-75">FACEIT nikneym</label>
              <input
                type="text"
                required
                autoFocus
                value={faceitNick}
                onChange={(e) => setFaceitNick(e.target.value)}
                placeholder="Masalan: soubekkjon"
                className="w-full px-4 py-3 rounded-2xl text-sm bg-white/5 border border-white/15 outline-none focus:border-[#FBBF24]/60"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full fp-btn-amber py-3 text-sm inline-flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4" />
              {busy ? 'FACEIT tekshirilmoqda...' : 'FACEIT profil bilan kirish'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('providers');
                setError(null);
              }}
              className="w-full text-xs opacity-65 hover:opacity-100 py-1 cursor-pointer"
            >
              &larr; Orqaga (Steam / Email)
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nikneym"
                className="w-full px-4 py-2.5 rounded-xl text-sm bg-white/5 border border-white/12 outline-none"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email manzil"
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white/5 border border-white/12 outline-none"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Parol"
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-white/5 border border-white/12 outline-none"
            />
            <button type="submit" disabled={busy} className="w-full fp-btn-primary py-3 text-sm">
              {busy ? 'Kirilmoqda...' : mode === 'register' ? "Ro'yxatdan o'tish" : 'Kirish'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                className="text-[#93C5FD] hover:underline cursor-pointer"
              >
                {mode === 'login' ? "Yangi hisob ochish" : 'Hisobim bor'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('providers');
                  setError(null);
                }}
                className="opacity-65 hover:opacity-100 cursor-pointer"
              >
                &larr; Steam / FACEIT
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
