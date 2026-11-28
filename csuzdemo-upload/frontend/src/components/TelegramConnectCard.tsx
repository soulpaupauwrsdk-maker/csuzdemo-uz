import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Send, Unlink } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useI18n } from '../i18n';

interface TelegramStatus {
  bot_configured: boolean;
  bot_username: string;
  linked: boolean;
  telegram_username: string | null;
  preferred_lang: 'uz' | 'ru' | 'en';
}

export const TelegramConnectCard: React.FC = () => {
  const { lang } = useI18n();
  const [status, setStatus] = useState<TelegramStatus | null>(null);
  const [pendingLink, setPendingLink] = useState<{ deep_link: string | null; token: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStatus = () => {
    apiFetch<TelegramStatus>('/telegram/status')
      .then((res) => {
        setStatus(res);
        if (res.linked) setPendingLink(null);
      })
      .catch(() => undefined);
  };

  useEffect(() => {
    loadStatus();
  }, []);

  // Poll status while waiting for user to tap /start in Telegram
  useEffect(() => {
    if (!pendingLink) return;
    const id = window.setInterval(loadStatus, 3000);
    return () => window.clearInterval(id);
  }, [pendingLink]);

  const handleConnect = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; deep_link: string | null; bot_configured: boolean }>(
        '/telegram/link-token',
        {
          method: 'POST',
          body: JSON.stringify({ lang }),
        }
      );
      setPendingLink({ deep_link: res.deep_link, token: res.token });
      if (res.deep_link) {
        window.open(res.deep_link, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async () => {
    setBusy(true);
    try {
      await apiFetch('/telegram/unlink', { method: 'DELETE' });
      loadStatus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fp-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[#0A84FF]/30 bg-gradient-to-r from-[#0A84FF]/10 to-transparent">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-2xl bg-[#0A84FF]/20 text-[#64D2FF] flex items-center justify-center shrink-0">
          <Send className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-sm">Telegram Bot Delivery</h3>
            {status?.linked ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#30D158]/20 text-[#30D158]">
                <CheckCircle2 className="w-3 h-3" /> Ulandi (@{status.telegram_username})
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 opacity-75">
                {status?.bot_configured ? `@${status.bot_username || 'Bot'} Ready` : 'Bot Token Needed'}
              </span>
            )}
          </div>
          <p className="text-xs opacity-70 leading-relaxed">
            {status?.linked
              ? 'Klipingiz tayyor bo‘lganda Telegram bot avtomatik xabar va yuklab olish linkini yuboradi. Uzish uchun botda /unlink yozing.'
              : 'Telegram botni ulang — klipingiz render bo‘lishi bilan to‘g‘ridan-to‘g‘ri Telegramga yuboriladi.'}
          </p>
          {pendingLink && (
            <div className="text-[11px] text-[#64D2FF] font-mono pt-1">
              {pendingLink.deep_link ? (
                <>
                  Telegramda <strong>START</strong> bosing — avtomatik ulanadi...{' '}
                  <a href={pendingLink.deep_link} target="_blank" rel="noreferrer" className="underline inline-flex items-center gap-1">
                    Qayta ochish <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              ) : (
                <>
                  Admin Panel &rarr; Auth Keys bo‘limiga <code>TELEGRAM_BOT_TOKEN</code> kiriting. Token: <code>/start {pendingLink.token}</code>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0">
        {status?.linked ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleUnlink}
            className="fp-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 text-[#FF453A]"
          >
            <Unlink className="w-3.5 h-3.5" /> Uzish
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleConnect}
            className="px-5 py-2.5 rounded-full text-xs font-bold bg-[#0A84FF] hover:bg-[#2194ff] text-white inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" /> Telegramni ulash
          </button>
        )}
      </div>
    </div>
  );
};
