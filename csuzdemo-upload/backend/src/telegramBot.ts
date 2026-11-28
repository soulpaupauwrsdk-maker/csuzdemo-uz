import crypto from 'node:crypto';
import { getDb } from './db.js';
import { getFrontendUrl, getIntegrationValue, setIntegrationValue } from './integrations.js';
import { syncUserToSupabase } from './supabase.js';
import type { RenderJobRecord, UserRecord } from './types.js';

interface LinkTokenEntry {
  userId: string;
  lang: 'uz' | 'ru' | 'en';
  expiresAt: number;
}

const linkTokens = new Map<string, LinkTokenEntry>();
let pollTimer: NodeJS.Timeout | null = null;
let lastUpdateId = 0;
let pollingInFlight = false;

export function createTelegramLinkToken(userId: string, lang: 'uz' | 'ru' | 'en' = 'uz') {
  const token = `link_${crypto.randomBytes(10).toString('hex')}`;
  linkTokens.set(token, {
    userId,
    lang,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });

  const botUsername = getIntegrationValue('TELEGRAM_BOT_USERNAME').replace(/^@/, '');
  const deepLink = botUsername
    ? `https://t.me/${botUsername}?start=${token}`
    : null;

  return { token, bot_username: botUsername, deep_link: deepLink, expires_in_sec: 900 };
}

function getLinkedMessage(lang: 'uz' | 'ru' | 'en'): string {
  const url = getFrontendUrl();
  const siteLink = `<a href="${url}">csuzdemo.uz</a>`;
  if (lang === 'ru') {
    return (
      '✅ <b>CSUZDEMO Bot подключён!</b>\n\n' +
      'Готовые MP4-клипы и уведомления по матчам будут приходить прямо в этот чат.\n\n' +
      `Язык бота синхронизируется с вашим профилем на ${siteLink}. Для отключения отправьте /unlink.`
    );
  }
  if (lang === 'en') {
    return (
      '✅ <b>CSUZDEMO Bot linked!</b>\n\n' +
      'Rendered MP4 highlights and match alerts will now arrive directly in this chat.\n\n' +
      `Language syncs automatically from ${siteLink}. Send /unlink anytime to disconnect.`
    );
  }
  return (
    '✅ <b>CSUZDEMO Bot muvaffaqiyatli ulandi!</b>\n\n' +
    'Tayyorlangan MP4 kliplar va o‘yin xabarnomalari endi to‘g‘ridan-to‘g‘ri shu chatga keladi.\n\n' +
    `Til sozlamasi ${siteLink} profilingiz bilan avtomatik sinxronlanadi. Uzish uchun: /unlink`
  );
}

function getUnlinkedMessage(lang: 'uz' | 'ru' | 'en'): string {
  if (lang === 'ru') return '🔌 Telegram отвязан от вашего аккаунта CSUZDEMO.';
  if (lang === 'en') return '🔌 Telegram has been unlinked from your CSUZDEMO account.';
  return '🔌 Telegram akkauntingiz CSUZDEMO saytidan uzildi.';
}

async function sendTelegramApiMessage(
  chatId: string,
  htmlText: string,
  button?: { text: string; url: string }
): Promise<boolean> {
  const token = getIntegrationValue('TELEGRAM_BOT_TOKEN');
  if (!token) return false;
  try {
    const payload: Record<string, unknown> = {
      chat_id: chatId,
      text: htmlText,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    };
    if (button) {
      payload.reply_markup = {
        inline_keyboard: [[{ text: button.text, url: button.url }]],
      };
    }
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number | string };
    from?: { username?: string; first_name?: string };
    text?: string;
  };
}

/**
 * Processes an incoming Telegram message (/start <token>, /unlink, /status).
 * Returns the reply text so both live polling and unit tests can verify exact behavior.
 */
export async function handleTelegramUpdate(update: TelegramUpdate): Promise<string | null> {
  const msg = update.message;
  if (!msg || !msg.text) return null;

  const chatId = String(msg.chat.id);
  const tgUsername = msg.from?.username || msg.from?.first_name || 'telegram_user';
  const text = msg.text.trim();
  const db = getDb();

  // 1. /start link_<token>
  if (text.startsWith('/start')) {
    const parts = text.split(/\s+/);
    const payload = parts[1] || '';

    if (payload && linkTokens.has(payload)) {
      const entry = linkTokens.get(payload)!;
      linkTokens.delete(payload);

      if (entry.expiresAt >= Date.now()) {
        db.prepare(
          'UPDATE users SET telegram_chat_id = ?, telegram_username = ?, preferred_lang = ? WHERE id = ?'
        ).run(chatId, tgUsername, entry.lang, entry.userId);
        const linkedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(entry.userId) as unknown as UserRecord | undefined;
        if (linkedUser) void syncUserToSupabase(linkedUser);

        const reply = getLinkedMessage(entry.lang);
        await sendTelegramApiMessage(chatId, reply, {
          text: '🎬 Kliplarimni ochish',
          url: `${getFrontendUrl()}/clips`,
        });
        return reply;
      }
    }

    const existing = db
      .prepare('SELECT * FROM users WHERE telegram_chat_id = ?')
      .get(chatId) as unknown as UserRecord | undefined;

    const appUrl = getFrontendUrl();
    const reply = existing
      ? getLinkedMessage((existing.preferred_lang as 'uz' | 'ru' | 'en') || 'uz')
      : `👋 Assalomu alaykum! Akkauntingizni ulash uchun <a href="${appUrl}/clips">CSUZDEMO</a> saytiga kirib <b>"Telegramni ulash"</b> tugmasini bosing.`;

    await sendTelegramApiMessage(chatId, reply, {
      text: existing ? '🎬 Kliplarimni ochish' : '🚀 CSUZDEMO ni ochish',
      url: `${appUrl}/clips`,
    });
    return reply;
  }

  // 2. /unlink
  if (text.startsWith('/unlink')) {
    const existing = db
      .prepare('SELECT * FROM users WHERE telegram_chat_id = ?')
      .get(chatId) as unknown as UserRecord | undefined;
    const lang = (existing?.preferred_lang as 'uz' | 'ru' | 'en') || 'uz';
    if (existing) {
      db.prepare('UPDATE users SET telegram_chat_id = NULL, telegram_username = NULL WHERE id = ?').run(existing.id);
    }
    const reply = getUnlinkedMessage(lang);
    await sendTelegramApiMessage(chatId, reply);
    return reply;
  }

  // 3. /status
  if (text.startsWith('/status')) {
    const appUrl = getFrontendUrl();
    const existing = db
      .prepare('SELECT * FROM users WHERE telegram_chat_id = ?')
      .get(chatId) as unknown as UserRecord | undefined;
    const reply = existing
      ? `🎮 <b>${existing.username}</b>\n🪙 Balans: <b>${existing.coins} tanga</b>\n🌐 <a href="${appUrl}">csuzdemo.uz</a>`
      : `❌ Telegram hali ulanmagan. <a href="${appUrl}/clips">CSUZDEMO</a> saytiga kiring va "Telegramni ulash" tugmasini bosing.`;
    await sendTelegramApiMessage(chatId, reply, { text: '🚀 Saytni ochish', url: `${appUrl}/clips` });
    return reply;
  }

  return null;
}

export async function sendTelegramClipReady(userId: string, job: RenderJobRecord): Promise<boolean> {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as UserRecord | undefined;
  if (!user || !user.telegram_chat_id) return false;

  const lang = (user.preferred_lang as 'uz' | 'ru' | 'en') || 'uz';
  const appUrl = getFrontendUrl();
  const clipUrl = `${appUrl}/clips`;

  let text = '';
  if (lang === 'ru') {
    text = `🎬 <b>Ваш клип готов!</b>\n\n🗺 Карта: <b>${job.map_name}</b>\n🔥 ${job.title}\n\n👉 Скачать MP4: ${clipUrl}`;
  } else if (lang === 'en') {
    text = `🎬 <b>Your highlight clip is ready!</b>\n\n🗺 Map: <b>${job.map_name}</b>\n🔥 ${job.title}\n\n👉 Download MP4: ${clipUrl}`;
  } else {
    text = `🎬 <b>Klipingiz tayyor bo‘ldi!</b>\n\n🗺 Xarita: <b>${job.map_name}</b>\n🔥 ${job.title}\n\n👉 MP4 yuklab olish: ${clipUrl}`;
  }

  return sendTelegramApiMessage(user.telegram_chat_id, text);
}

export async function syncBotUsernameFromToken(): Promise<string> {
  const token = getIntegrationValue('TELEGRAM_BOT_TOKEN');
  if (!token) return '';
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return '';
    const json = (await res.json()) as { ok?: boolean; result?: { username?: string } };
    const username = json.result?.username || '';
    if (username) {
      setIntegrationValue('TELEGRAM_BOT_USERNAME', username);
    }
    return username;
  } catch {
    return '';
  }
}

export function startTelegramBotPolling(): void {
  if (pollTimer) return;

  void syncBotUsernameFromToken();

  pollTimer = setInterval(async () => {
    const token = getIntegrationValue('TELEGRAM_BOT_TOKEN');
    if (!token || pollingInFlight) return;

    pollingInFlight = true;
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/getUpdates?offset=${lastUpdateId + 1}&timeout=1`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; result?: TelegramUpdate[] };
        for (const upd of data.result || []) {
          if (upd.update_id > lastUpdateId) lastUpdateId = upd.update_id;
          await handleTelegramUpdate(upd);
        }
      }
    } catch {
      // Resilient polling
    } finally {
      pollingInFlight = false;
    }
  }, 2500);
}

export function stopTelegramBotPolling(): void {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}
