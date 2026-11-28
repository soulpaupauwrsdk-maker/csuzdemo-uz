import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth, type AuthedRequest } from '../auth.js';
import { getIntegrationValue } from '../integrations.js';
import { createTelegramLinkToken } from '../telegramBot.js';

export const telegramRouter = Router();

telegramRouter.get('/status', requireAuth, (req: AuthedRequest, res) => {
  const botToken = getIntegrationValue('TELEGRAM_BOT_TOKEN');
  const botUsername = getIntegrationValue('TELEGRAM_BOT_USERNAME').replace(/^@/, '');
  res.json({
    bot_configured: Boolean(botToken),
    bot_username: botUsername,
    linked: Boolean(req.user!.telegram_chat_id),
    telegram_username: req.user!.telegram_username || null,
    preferred_lang: req.user!.preferred_lang || 'uz',
  });
});

telegramRouter.post('/link-token', requireAuth, (req: AuthedRequest, res) => {
  const rawLang = String((req.body as { lang?: string }).lang || req.user!.preferred_lang || 'uz');
  const lang: 'uz' | 'ru' | 'en' = rawLang === 'ru' || rawLang === 'en' ? rawLang : 'uz';

  const db = getDb();
  db.prepare('UPDATE users SET preferred_lang = ? WHERE id = ?').run(lang, req.user!.id);

  const result = createTelegramLinkToken(req.user!.id, lang);
  res.json({
    ...result,
    bot_configured: Boolean(getIntegrationValue('TELEGRAM_BOT_TOKEN')),
  });
});

telegramRouter.post('/language', requireAuth, (req: AuthedRequest, res) => {
  const rawLang = String((req.body as { lang?: string }).lang || 'uz');
  const lang: 'uz' | 'ru' | 'en' = rawLang === 'ru' || rawLang === 'en' ? rawLang : 'uz';
  const db = getDb();
  db.prepare('UPDATE users SET preferred_lang = ? WHERE id = ?').run(lang, req.user!.id);
  res.json({ preferred_lang: lang });
});

telegramRouter.delete('/unlink', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  db.prepare('UPDATE users SET telegram_chat_id = NULL, telegram_username = NULL WHERE id = ?').run(req.user!.id);
  res.json({ linked: false });
});
