import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Flame, Info, Mail, Shield, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PublicUser } from '../types';

interface ProvidersStatus {
  steam: { enabled: boolean; mode: string; api_key_configured: boolean; callback_url: string };
  faceit: { enabled: boolean; mode: string; oauth_configured: boolean; api_key_configured: boolean; callback_url: string };
}

const ERROR_MESSAGES: Record<string, string> = {
  steam_cancelled: 'Steam sign-in was cancelled.',
  steam_invalid_signature: 'Steam OpenID signature verification failed. Please try again.',
  steam_invalid_id: 'Could not read SteamID64 from Steam response.',
  steam_network_error: 'Could not reach Steam servers. Check your internet connection.',
  faceit_not_configured: 'FACEIT OAuth requires FACEIT_CLIENT_ID and FACEIT_CLIENT_SECRET. Add them in Admin Panel -> Steam & FACEIT Auth (or backend/.env).',
  faceit_invalid_state: 'FACEIT OAuth session expired. Please try again.',
  faceit_token_failed: 'FACEIT rejected the OAuth token exchange. Check Client ID/Secret and Callback URL.',
  faceit_network_error: 'Could not reach FACEIT OAuth servers.',
};

export const LoginPage: React.FC = () => {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/matches';
  const queryError = searchParams.get('error');

  const [providers, setProviders] = useState<ProvidersStatus | null>(null);
  const [mode, setMode] = useState<'providers' | 'login' | 'register'>('providers');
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

  const handleFaceitLogin = () => {
    if (providers && !providers.faceit.oauth_configured) {
      setError(ERROR_MESSAGES.faceit_not_configured);
      return;
    }
    window.location.href = `/api/auth/faceit/start?returnTo=${encodeURIComponent(returnTo)}`;
  };

  const handleQuickAdmin = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@fragpulse.uz', password: 'Admin123!' }),
      });
      loginWithToken(res.token, res.user);
      navigate('/admin');
    } catch (e) {
      setError((e as Error).message);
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
      className="min-h-screen hero-glow flex flex-col items-center justify-center px-4 py-10"
      style={{ background: 'var(--c-bg)', color: 'var(--c-label)' }}
    >
      <Link to="/" className="mb-8">
        <BrandLogo />
      </Link>

      <div className="w-full max-w-[420px] fp-card p-7 space-y-5">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-black">
            {mode === 'register' ? 'Create Account' : 'Sign In'}
          </h1>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--c-label-2)' }}>
            Sign in with your real Steam or FACEIT account to analyze CS2 demos, 37 metrics, and highlights.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl text-xs font-medium bg-[#FF453A]/15 text-[#FF453A] border border-[#FF453A]/30 leading-relaxed">
            {error}
          </div>
        )}

        {mode === 'providers' ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleSteamLogin}
              className="w-full py-3 px-4 rounded-full font-semibold text-sm bg-[#1b2838] hover:bg-[#24364b] text-white border border-white/10 inline-flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#66c0f4]" />
                Sign in with Steam
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#30D158]/20 text-[#30D158] inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Live
              </span>
            </button>

            <button
              type="button"
              onClick={handleFaceitLogin}
              className="w-full fp-btn-primary py-3 px-4 text-sm inline-flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <Flame className="w-4 h-4" />
                Sign in with FACEIT
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-black/25 text-white">
                {providers?.faceit.oauth_configured ? 'Live OAuth' : 'Setup Keys'}
              </span>
            </button>

            {providers && !providers.faceit.oauth_configured && (
              <div className="p-3 rounded-xl text-[11px] leading-relaxed bg-white/5 border border-white/10 flex gap-2" style={{ color: 'var(--c-label-2)' }}>
                <Info className="w-4 h-4 text-[#93C5FD] shrink-0 mt-0.5" />
                <div>
                  <strong>Steam</strong> works immediately (OpenID 2.0). To enable <strong>FACEIT OAuth</strong>, add your FACEIT Client ID &amp; Secret in{' '}
                  <button type="button" onClick={handleQuickAdmin} className="text-[#93C5FD] underline cursor-pointer">
                    Admin Panel &rarr; Auth Keys
                  </button>
                  . Callback: <code className="text-white/80">{providers.faceit.callback_url}</code>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] opacity-50">or</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full fp-btn-secondary py-3 text-sm inline-flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" />
              Sign in with Email
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={busy}
                onClick={handleQuickAdmin}
                className="text-[11px] font-semibold opacity-60 hover:opacity-100 inline-flex items-center gap-1 cursor-pointer"
              >
                <Shield className="w-3 h-3 text-[#60A5FA]" /> Admin Panel Login
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold mb-1 opacity-75">Nickname</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="azizbek_cs2"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1 opacity-75">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 opacity-75">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>

            <button type="submit" disabled={busy} className="w-full fp-btn-primary py-3 text-sm">
              {busy ? 'Please wait...' : mode === 'register' ? 'Create Account (+20 Coins)' : 'Sign In'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setMode('providers')}
                className="opacity-65 hover:opacity-100 cursor-pointer"
              >
                &larr; Back
              </button>
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                className="text-[#93C5FD] font-semibold hover:underline cursor-pointer"
              >
                {mode === 'login' ? 'Create new account' : 'Already have an account?'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
