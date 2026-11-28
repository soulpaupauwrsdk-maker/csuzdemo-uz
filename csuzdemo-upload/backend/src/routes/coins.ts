import crypto from 'node:crypto';
import { Router } from 'express';
import { getDb, getRemoteConfig } from '../db.js';
import { requireAuth, type AuthedRequest } from '../auth.js';
import type { PromoCodeRecord } from '../types.js';

export const coinsRouter = Router();

coinsRouter.get('/', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const cfg = getRemoteConfig();
  const user = db.prepare('SELECT coins, last_daily_claim FROM users WHERE id = ?').get(req.user!.id) as {
    coins: number;
    last_daily_claim: string | null;
  };
  const transactions = db
    .prepare('SELECT * FROM coin_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(req.user!.id);

  const canClaimDaily =
    !user.last_daily_claim || Date.now() - new Date(user.last_daily_claim).getTime() >= 24 * 60 * 60 * 1000;

  res.json({
    balance: user.coins,
    can_claim_daily: canClaimDaily,
    daily_free_coins: cfg.daily_free_coins,
    uzs_per_coin: cfg.uzs_per_coin,
    bonus_tiers: [
      { min_coins: 100, bonus_pct: 20 },
      { min_coins: 250, bonus_pct: 50 },
      { min_coins: 500, bonus_pct: 100 },
    ],
    transactions,
  });
});

coinsRouter.post('/daily', requireAuth, (req: AuthedRequest, res) => {
  const db = getDb();
  const cfg = getRemoteConfig();
  const row = db.prepare('SELECT coins, last_daily_claim FROM users WHERE id = ?').get(req.user!.id) as {
    coins: number;
    last_daily_claim: string | null;
  };

  if (row.last_daily_claim && Date.now() - new Date(row.last_daily_claim).getTime() < 24 * 60 * 60 * 1000) {
    res.status(429).json({ detail: 'Daily coins already claimed within the last 24 hours' });
    return;
  }

  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET coins = coins + ?, last_daily_claim = ? WHERE id = ?').run(
      cfg.daily_free_coins,
      now,
      req.user!.id
    );
    db.prepare(`
      INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
      VALUES (?, ?, ?, 'daily_claim', 'Daily free coins', ?)
    `).run(`tx_${crypto.randomUUID().slice(0, 8)}`, req.user!.id, cfg.daily_free_coins, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  res.json({
    claimed: cfg.daily_free_coins,
    balance: row.coins + cfg.daily_free_coins,
  });
});

coinsRouter.post('/topup', requireAuth, (req: AuthedRequest, res) => {
  const { coins } = req.body as { coins?: number };
  const cfg = getRemoteConfig();
  const amount = Number(coins);

  if (!Number.isInteger(amount) || amount < cfg.min_topup_coins || amount > cfg.max_topup_coins) {
    res.status(400).json({
      detail: `Coins must be an integer between ${cfg.min_topup_coins} and ${cfg.max_topup_coins}`,
    });
    return;
  }

  let bonusPct = 0;
  if (amount >= 500) bonusPct = 100;
  else if (amount >= 250) bonusPct = 50;
  else if (amount >= 100) bonusPct = 20;

  const bonusCoins = Math.floor((amount * bonusPct) / 100);
  const totalAdded = amount + bonusCoins;
  const priceUzs = amount * cfg.uzs_per_coin;

  const db = getDb();
  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(totalAdded, req.user!.id);
    db.prepare(`
      INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
      VALUES (?, ?, ?, 'topup', ?, ?)
    `).run(
      `tx_${crypto.randomUUID().slice(0, 8)}`,
      req.user!.id,
      totalAdded,
      `Local Sandbox Top-Up (${amount} + ${bonusCoins} bonus · ${priceUzs.toLocaleString('en-US')} UZS)`,
      now
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updated = db.prepare('SELECT coins FROM users WHERE id = ?').get(req.user!.id) as { coins: number };
  res.json({
    added: totalAdded,
    bonus: bonusCoins,
    price_uzs: priceUzs,
    balance: updated.coins,
  });
});

coinsRouter.post('/promo', requireAuth, (req: AuthedRequest, res) => {
  const rawCode = String((req.body as { code?: string }).code || '').trim().toUpperCase();
  if (!rawCode) {
    res.status(400).json({ detail: 'Promo code is required' });
    return;
  }

  const db = getDb();
  const promo = db.prepare('SELECT * FROM promo_codes WHERE code = ?').get(rawCode) as PromoCodeRecord | undefined;
  if (!promo || !promo.is_active) {
    res.status(404).json({ detail: 'Promo code not found or inactive' });
    return;
  }
  if (promo.uses_count >= promo.max_uses) {
    res.status(400).json({ detail: 'Promo code usage limit reached' });
    return;
  }

  const already = db
    .prepare('SELECT 1 FROM promo_redemptions WHERE user_id = ? AND code = ?')
    .get(req.user!.id, rawCode);
  if (already) {
    res.status(409).json({ detail: 'You have already redeemed this promo code' });
    return;
  }

  const now = new Date().toISOString();
  db.exec('BEGIN');
  try {
    db.prepare('INSERT INTO promo_redemptions (user_id, code, redeemed_at) VALUES (?, ?, ?)').run(
      req.user!.id,
      rawCode,
      now
    );
    db.prepare('UPDATE promo_codes SET uses_count = uses_count + 1 WHERE code = ?').run(rawCode);
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(promo.bonus_coins, req.user!.id);
    db.prepare(`
      INSERT INTO coin_transactions (id, user_id, amount, type, description, created_at)
      VALUES (?, ?, ?, 'promo', ?, ?)
    `).run(
      `tx_${crypto.randomUUID().slice(0, 8)}`,
      req.user!.id,
      promo.bonus_coins,
      `Promo code ${rawCode} (${promo.partner_name})`,
      now
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updated = db.prepare('SELECT coins FROM users WHERE id = ?').get(req.user!.id) as { coins: number };
  res.json({
    code: rawCode,
    bonus_coins: promo.bonus_coins,
    balance: updated.coins,
  });
});
