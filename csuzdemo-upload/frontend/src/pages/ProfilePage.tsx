import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Copy,
  Flame,
  Lock,
  Send,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { FaceitLevelBadge } from '../components/FaceitLevelBadge';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { lang } = useI18n();
  const [copied, setCopied] = useState(false);
  const [steamHelpOpen, setSteamHelpOpen] = useState(false);
  const [privateAcc, setPrivateAcc] = useState(false);
  const [tgLinked, setTgLinked] = useState(false);
  const [syncingFaceit, setSyncingFaceit] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ linked: boolean }>('/telegram/status')
      .then((res) => setTgLinked(res.linked))
      .catch(() => undefined);
  }, []);

  const copyId = () => {
    if (!user) return;
    navigator.clipboard.writeText(user.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleConnectTelegram = async () => {
    const res = await apiFetch<{ deep_link: string | null }>('/telegram/link-token', {
      method: 'POST',
      body: JSON.stringify({ lang }),
    });
    window.open(res.deep_link || 'https://t.me/csuzdemo_bot', '_blank', 'noopener,noreferrer');
  };

  const handleSyncFaceit = async () => {
    setSyncingFaceit(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/matches/sync', { method: 'POST' });
      setMsg(res.message);
      await refreshUser();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSyncingFaceit(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl md:text-3xl font-semibold">Profil</h1>

      {msg && (
        <div className="p-3.5 rounded-2xl text-xs font-medium fp-card border-[#60A5FA]/35 text-[#93C5FD]">
          {msg}
        </div>
      )}

      {/* User Identity Card */}
      <div className="fp-card p-6 flex items-center gap-4">
        {user.avatar_url ? (
          <img src={user.avatar_url} alt={user.username} className="w-16 h-16 rounded-full object-cover border border-white/20" />
        ) : (
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white shrink-0"
            style={{ backgroundColor: user.avatar_color }}
          >
            {user.username.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="space-y-1">
          <div className="text-xl font-semibold">{user.username}</div>
          <div className="text-xs opacity-60">{user.faceit_nickname || user.email}</div>
          <div className="inline-flex items-center gap-2.5 text-xs font-semibold">
            {user.faceit_elo > 0 ? (
              <FaceitLevelBadge elo={user.faceit_elo} size="md" showElo />
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 opacity-65">FACEIT ulanmagan</span>
            )}
            {user.steam_id && <span className="opacity-55 font-mono">SteamID: {user.steam_id}</span>}
          </div>
        </div>
      </div>

      {/* Account ID Copy Card */}
      <div className="fp-card px-5 py-4 flex items-center justify-between">
        <div>
          <div className="text-[11px] opacity-55">Akkaunt ID</div>
          <div className="text-sm font-mono font-semibold">{user.id}</div>
        </div>
        <button
          type="button"
          onClick={copyId}
          className="fp-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
        >
          <Copy className="w-3.5 h-3.5" /> {copied ? 'Nusxalandi' : 'Nusxalash'}
        </button>
      </div>

      {/* Integratsiyalar */}
      <div className="space-y-2">
        <div className="text-xs font-medium opacity-60 px-1">Integratsiyalar</div>
        <div className="fp-card divide-y" style={{ borderColor: 'var(--c-separator)' }}>
          {/* Steam */}
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                </div>
                <div>
                  <div className="font-semibold text-sm">Steam</div>
                  <div className="text-xs opacity-60">
                    {user.steam_id ? `Ulangan (${user.steam_id})` : 'Premier va Competitive o‘yinlarini sinxronlash'}
                  </div>
                </div>
              </div>
              {user.steam_id ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]">
                  Ulangan <CheckCircle2 className="w-4 h-4" />
                </span>
              ) : (
                <a href="/api/auth/steam/start?returnTo=/profile" className="fp-btn-primary px-4 py-1.5 text-xs">
                  Ulash
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSteamHelpOpen((v) => !v)}
              className="text-xs text-[#93C5FD] inline-flex items-center gap-1 cursor-pointer"
            >
              Steam&apos;ni qanday ulash mumkin
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${steamHelpOpen ? 'rotate-180' : ''}`} />
            </button>

            {steamHelpOpen && (
              <div className="p-4 rounded-xl bg-white/5 text-xs opacity-80 leading-relaxed space-y-2.5">
                <p>
                  Steam OpenID orqali kirganingizda faqat ochiq profilingiz va SteamID64 olinadi — parol hech qachon so&apos;ralmaydi. FACEIT o&apos;yinlaringiz SteamID64 orqali <strong>avtomatik</strong> sinxronlanadi.
                </p>
                <p>
                  <strong>Premier va Competitive</strong> o&apos;yinlaringizni yuklash uchun:
                </p>
                <ol className="list-decimal list-inside space-y-1 opacity-85">
                  <li>
                    <a
                      href="https://help.steampowered.com/en/wizard/HelpWithGameIssue/?appid=730&issueid=128"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#93C5FD] underline"
                    >
                      Steam Match History Authentication Code
                    </a>{' '}
                    sahifasidan kod oling.
                  </li>
                  <li>CS2 ichida Watch → Your Matches → Copy Share Code (`CSGO-xxxxx-...`) nusxalang.</li>
                  <li><strong>O&apos;yinlar → Demo yuklash</strong> bo&apos;limida `.dem` yoki Share Code orqali tahlil qiling.</li>
                </ol>
              </div>
            )}
          </div>

          {/* FACEIT */}
          <div className="p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                <Flame className="w-4 h-4 text-[#FACC15]" />
              </div>
              <div>
                <div className="font-semibold text-sm">Faceit</div>
                <div className="text-xs opacity-60">
                  {user.faceit_nickname ? `${user.faceit_nickname} · ${user.faceit_elo} ELO` : 'SteamID orqali avtomatik sinxronlanadi'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={syncingFaceit}
              onClick={handleSyncFaceit}
              className="fp-btn-secondary px-4 py-1.5 text-xs inline-flex items-center gap-1.5"
            >
              {user.faceit_elo > 0 ? (
                <>
                  <span>{user.faceit_elo} ELO</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                </>
              ) : syncingFaceit ? (
                'Sinxronlanmoqda...'
              ) : (
                'Sinxronlash'
              )}
            </button>
          </div>

          {/* Telegram */}
          <div className="p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#60A5FA]/15 flex items-center justify-center">
                <Send className="w-4 h-4 text-[#60A5FA]" />
              </div>
              <div>
                <div className="font-semibold text-sm">Telegram (@csuzdemo_bot)</div>
                <div className="text-xs opacity-60">
                  {tgLinked ? 'Tayyor kliplar avtomatik Telegramga keladi' : 'Kliplarni Telegram botda olish uchun ulang'}
                </div>
              </div>
            </div>
            {tgLinked ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]">
                Ulangan <CheckCircle2 className="w-4 h-4" />
              </span>
            ) : (
              <button type="button" onClick={handleConnectTelegram} className="fp-btn-primary px-4 py-1.5 text-xs">
                Ulash
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Maxfiylik */}
      <div className="space-y-2">
        <div className="text-xs font-medium opacity-60 px-1">Maxfiylik</div>
        <div className="fp-card p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <Lock className="w-4 h-4 text-[#93C5FD]" />
            </div>
            <div>
              <div className="font-semibold text-sm">Yopiq akkaunt</div>
              <div className="text-xs opacity-60">
                Ochiq: profilingiz va kliplaringizni hamma ko&apos;radi. Yopiq: faqat siz ko&apos;rasiz.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPrivateAcc((v) => !v)}
            className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer ${
              privateAcc ? 'bg-[#60A5FA]' : 'bg-white/15'
            }`}
            aria-label="Toggle privacy"
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                privateAcc ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};
