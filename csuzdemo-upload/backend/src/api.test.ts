import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './index.js';
import { handleTelegramUpdate } from './telegramBot.js';

const app = createApp(':memory:');
const server = http.createServer(app);

let baseUrl = '';

test.before(async () => {
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
      }
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('Public endpoints: health, faq, app/version, openapi', async () => {
  const h = await api('/health');
  assert.equal(h.status, 200);
  assert.equal(h.data.status, 'ok');

  const faq = await api('/faq?lang=uz');
  assert.equal(faq.status, 200);
  assert.ok(Array.isArray(faq.data.items) && faq.data.items.length >= 5);

  const ver = await api('/app/version');
  assert.equal(ver.status, 200);
  assert.equal(ver.data.remote_config.starter_coins, 20);
});

test('Auth + Matches + Clips + Coins + Admin RBAC end-to-end', async () => {
  // 1. Register new user
  const reg = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username: 'tester_uz', email: 'tester@fragpulse.uz', password: 'Password123!' }),
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.coins, 20);
  const userToken = reg.data.token as string;
  const authHeaders = { Authorization: `Bearer ${userToken}` };

  // 2. Non-admin cannot access admin panel
  const deniedAdmin = await api('/admin/overview', { headers: authHeaders });
  assert.equal(deniedAdmin.status, 403);

  const unauthedAdmin = await api('/admin/overview');
  assert.equal(unauthedAdmin.status, 401);

  // 3. Import a match via share code & verify 37 metrics
  const imp = await api('/matches/import/code', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ source: 'FACEIT', code: '1-test-match-code-123', map_name: 'Mirage' }),
  });
  assert.equal(imp.status, 201);

  const matches = await api('/matches', { headers: authHeaders });
  assert.equal(matches.status, 200);
  assert.ok(matches.data.items.length >= 1);

  const matchId = matches.data.items[0].id as string;
  const detail = await api(`/matches/${matchId}`, { headers: authHeaders });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.metrics.length, 37);
  assert.equal(detail.data.scoreboard.length, 10);

  // 4. Render clip deducts coins
  const render = await api('/clips/render', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      match_id: matchId,
      title: 'Test Ace Clip',
      highlight_type: 'ace',
      options: {
        mode: 'single_highlight',
        quality: '1080p',
        fps: 120,
        aspect: 'vertical',
        hud: 'player',
        xray: false,
        voice_chat: true,
        slow_mo: false,
        include_deaths: false,
        camera_shake: false,
        keycap_overlay: false,
        remove_watermark: false,
        telegram_delivery: false,
        music_track: 'None',
        skybox: 'Default',
      },
    }),
  });
  assert.equal(render.status, 201);
  assert.equal(render.data.coin_cost, 2);
  assert.equal(render.data.remaining_coins, 18);

  // 5. Daily claim works once, blocks second claim within 24h
  const daily1 = await api('/coins/daily', { method: 'POST', headers: authHeaders });
  assert.equal(daily1.status, 200);
  assert.equal(daily1.data.balance, 21);

  const daily2 = await api('/coins/daily', { method: 'POST', headers: authHeaders });
  assert.equal(daily2.status, 429);

  // 6. Admin login & live config update
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@fragpulse.uz', password: 'Admin123!' }),
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.user.role, 'admin');
  const adminHeaders = { Authorization: `Bearer ${adminLogin.data.token}` };

  const overview = await api('/admin/overview', { headers: adminHeaders });
  assert.equal(overview.status, 200);
  assert.ok(overview.data.kpi.total_users >= 4);

  const cfgUpdate = await api('/admin/config', {
    method: 'PUT',
    headers: adminHeaders,
    body: JSON.stringify({ starter_coins: 25 }),
  });
  assert.equal(cfgUpdate.status, 200);
  assert.equal(cfgUpdate.data.config.starter_coins, 25);
});

test('Live Steam OpenID 2.0 redirect, FACEIT OAuth guard, and real .dem validation', async () => {
  const prov = await api('/auth/providers');
  assert.equal(prov.status, 200);
  assert.equal(prov.data.steam.mode, 'live_openid');

  // Steam OpenID start must 302 redirect directly to steamcommunity.com
  const steamRes = await fetch(`${baseUrl}/auth/steam/start?returnTo=/matches`, { redirect: 'manual' });
  assert.equal(steamRes.status, 302);
  const loc = steamRes.headers.get('location') || '';
  assert.ok(loc.startsWith('https://steamcommunity.com/openid/login?'));
  assert.ok(loc.includes('openid.mode=checkid_setup'));

  // FACEIT without configured keys must redirect with faceit_not_configured (never fake login)
  const faceitRes = await fetch(`${baseUrl}/auth/faceit/start`, { redirect: 'manual' });
  assert.equal(faceitRes.status, 302);
  assert.ok((faceitRes.headers.get('location') || '').includes('error=faceit_not_configured'));

  // Invalid non-CS2 .dem upload must be rejected with 400
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@fragpulse.uz', password: 'Admin123!' }),
  });
  const form = new FormData();
  form.append('demo', new Blob(['NOT_A_REAL_DEMO_FILE'], { type: 'application/octet-stream' }), 'fake.dem');
  const uploadRes = await fetch(`${baseUrl}/matches/import/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminLogin.data.token}` },
    body: form,
  });
  assert.equal(uploadRes.status, 400);
});

test('Telegram Bot deep-link /start linking and /unlink flow', async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'player@fragpulse.uz', password: 'Player123!' }),
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const tokenRes = await api('/telegram/link-token', {
    method: 'POST',
    headers,
    body: JSON.stringify({ lang: 'uz' }),
  });
  assert.equal(tokenRes.status, 200);
  assert.ok(String(tokenRes.data.token).startsWith('link_'));

  // Simulate user clicking START in Telegram with deep-link token
  const reply = await handleTelegramUpdate({
    update_id: 1,
    message: {
      chat: { id: 77712345 },
      from: { username: 'aziz_cs2_tg' },
      text: `/start ${tokenRes.data.token}`,
    },
  });
  assert.ok(reply && reply.toLowerCase().includes('ulandi!'));
  assert.ok(reply && reply.includes('csuzdemo.uz'));

  const linkedStatus = await api('/telegram/status', { headers });
  assert.equal(linkedStatus.status, 200);
  assert.equal(linkedStatus.data.linked, true);
  assert.equal(linkedStatus.data.telegram_username, 'aziz_cs2_tg');

  // Simulate /unlink in Telegram
  const unlinkReply = await handleTelegramUpdate({
    update_id: 2,
    message: {
      chat: { id: 77712345 },
      from: { username: 'aziz_cs2_tg' },
      text: '/unlink',
    },
  });
  assert.ok(unlinkReply && unlinkReply.includes('uzildi'));

  const unlinkedStatus = await api('/telegram/status', { headers });
  assert.equal(unlinkedStatus.data.linked, false);
});
