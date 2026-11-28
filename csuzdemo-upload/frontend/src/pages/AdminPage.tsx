import React, { useEffect, useState } from 'react';
import {
  Activity,
  Clapperboard,
  KeyRound,
  Plus,
  Save,
  Server,
  Settings,
  Shield,
  Swords,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { PromoCode, PublicUser, RemoteConfig, RenderHost, RenderJobItem } from '../types';

type AdminTab = 'overview' | 'integrations' | 'users' | 'matches' | 'jobs' | 'config' | 'hosts' | 'promos';

interface IntegrationsStatus {
  steam: { enabled: boolean; mode: string; api_key_configured: boolean; callback_url: string };
  faceit: { enabled: boolean; mode: string; oauth_configured: boolean; api_key_configured: boolean; callback_url: string };
  telegram: { enabled: boolean; bot_configured: boolean; bot_username: string };
}

interface OverviewData {
  kpi: {
    total_users: number;
    total_matches: number;
    total_jobs: number;
    active_jobs: number;
    total_coins_balance: number;
    total_coins_spent: number;
    online_hosts: number;
    uptime_sec: number;
  };
  map_breakdown: Array<{ map_name: string; count: number }>;
  recent_jobs: RenderJobItem[];
}

interface AdminMatchRow {
  id: string;
  username: string;
  map_name: string;
  source: string;
  score_my: number;
  score_opp: number;
  my_rating: number;
  demo_filename: string;
  played_at: string;
}

export const AdminPage: React.FC = () => {
  const { refreshConfig } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [matches, setMatches] = useState<AdminMatchRow[]>([]);
  const [jobs, setJobs] = useState<RenderJobItem[]>([]);
  const [config, setConfig] = useState<RemoteConfig | null>(null);
  const [hosts, setHosts] = useState<RenderHost[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsStatus | null>(null);
  const [steamApiKey, setSteamApiKey] = useState('');
  const [faceitClientId, setFaceitClientId] = useState('');
  const [faceitClientSecret, setFaceitClientSecret] = useState('');
  const [faceitApiKey, setFaceitApiKey] = useState('');
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Add host form
  const [hostName, setHostName] = useState('');
  const [hostType, setHostType] = useState<RenderHost['type']>('cs2_server');
  const [hostEndpoint, setHostEndpoint] = useState('');
  const [hostRegion, setHostRegion] = useState('Tashkent UZ');

  // Add promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoPartner, setPromoPartner] = useState('');
  const [promoCoins, setPromoCoins] = useState(15);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadTab = async (t: AdminTab) => {
    if (t === 'overview') {
      setOverview(await apiFetch<OverviewData>('/admin/overview'));
    } else if (t === 'users') {
      setUsers((await apiFetch<{ items: PublicUser[] }>('/admin/users')).items);
    } else if (t === 'matches') {
      setMatches((await apiFetch<{ items: AdminMatchRow[] }>('/admin/matches')).items);
    } else if (t === 'jobs') {
      setJobs((await apiFetch<{ items: RenderJobItem[] }>('/admin/jobs')).items);
    } else if (t === 'config') {
      setConfig((await apiFetch<{ config: RemoteConfig }>('/admin/config')).config);
    } else if (t === 'hosts') {
      setHosts((await apiFetch<{ items: RenderHost[] }>('/admin/hosts')).items);
    } else if (t === 'promos') {
      setPromos((await apiFetch<{ items: PromoCode[] }>('/admin/promos')).items);
    } else if (t === 'integrations') {
      setIntegrations(await apiFetch<IntegrationsStatus>('/admin/integrations'));
    }
  };

  useEffect(() => {
    void loadTab(tab);
  }, [tab]);

  const updateUser = async (id: string, patch: Partial<{ role: string; coins: number; is_banned: boolean }>) => {
    await apiFetch(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    notify('User updated');
    void loadTab('users');
  };

  const deleteMatch = async (id: string) => {
    await apiFetch(`/admin/matches/${id}`, { method: 'DELETE' });
    notify('Match deleted');
    void loadTab('matches');
  };

  const updateJob = async (id: string, status: RenderJobItem['status']) => {
    await apiFetch(`/admin/jobs/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    notify(`Job marked ${status}`);
    void loadTab('jobs');
  };

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    const res = await apiFetch<{ config: RemoteConfig }>('/admin/config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
    setConfig(res.config);
    await refreshConfig();
    notify(`Remote Config saved (rev ${res.config.revision})`);
  };

  const addHost = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/hosts', {
      method: 'POST',
      body: JSON.stringify({ name: hostName, type: hostType, endpoint: hostEndpoint, region: hostRegion }),
    });
    setHostName('');
    setHostEndpoint('');
    notify('Server / Host connected');
    void loadTab('hosts');
  };

  const toggleHostStatus = async (h: RenderHost) => {
    const next = h.status === 'online' ? 'offline' : 'online';
    await apiFetch(`/admin/hosts/${h.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
    notify(`${h.name} -> ${next}`);
    void loadTab('hosts');
  };

  const removeHost = async (id: string) => {
    await apiFetch(`/admin/hosts/${id}`, { method: 'DELETE' });
    notify('Host removed');
    void loadTab('hosts');
  };

  const addPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/promos', {
      method: 'POST',
      body: JSON.stringify({ code: promoCode, partner_name: promoPartner, bonus_coins: promoCoins }),
    });
    setPromoCode('');
    setPromoPartner('');
    notify('Promo code created');
    void loadTab('promos');
  };

  const saveIntegrations = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, string> = {};
    if (steamApiKey.trim()) payload.STEAM_API_KEY = steamApiKey.trim();
    if (faceitClientId.trim()) payload.FACEIT_CLIENT_ID = faceitClientId.trim();
    if (faceitClientSecret.trim()) payload.FACEIT_CLIENT_SECRET = faceitClientSecret.trim();
    if (faceitApiKey.trim()) payload.FACEIT_API_KEY = faceitApiKey.trim();
    if (telegramBotToken.trim()) payload.TELEGRAM_BOT_TOKEN = telegramBotToken.trim();

    const updated = await apiFetch<IntegrationsStatus>('/admin/integrations', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    setIntegrations(updated);
    setSteamApiKey('');
    setFaceitClientId('');
    setFaceitClientSecret('');
    setFaceitApiKey('');
    setTelegramBotToken('');
    notify('Steam, FACEIT & Telegram Bot keys saved!');
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'integrations', label: 'Auth Keys (Steam/FACEIT)', icon: KeyRound },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'matches', label: 'Matches', icon: Swords },
    { id: 'jobs', label: 'Render Jobs', icon: Clapperboard },
    { id: 'config', label: 'Remote Config', icon: Settings },
    { id: 'hosts', label: 'Servers & Hosts', icon: Server },
    { id: 'promos', label: 'Partners & Promos', icon: Tag },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#00E5A0]/18 text-[#00E5A0] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black">Admin Control Center</h1>
            <p className="text-xs opacity-65">Manage users, matches, render queue, live pricing, and CS2 server nodes.</p>
          </div>
        </div>
        {toast && (
          <div className="px-4 py-2 rounded-full text-xs font-bold bg-[#30D158]/20 text-[#30D158] border border-[#30D158]/35">
            {toast}
          </div>
        )}
      </div>

      {/* Admin Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === item.id ? 'bg-[#00E5A0] text-[#04130E]' : 'fp-pill opacity-75 hover:opacity-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW */}
      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Users', val: overview.kpi.total_users, color: '#0A84FF' },
              { label: 'Parsed Matches', val: overview.kpi.total_matches, color: '#30D158' },
              { label: 'Render Jobs', val: `${overview.kpi.total_jobs} (${overview.kpi.active_jobs} active)`, color: '#00E5A0' },
              { label: 'Coins Balance / Spent', val: `${overview.kpi.total_coins_balance} / ${overview.kpi.total_coins_spent}`, color: '#FFD60A' },
            ].map((k) => (
              <div key={k.label} className="fp-card p-5 space-y-1">
                <div className="text-xs opacity-60">{k.label}</div>
                <div className="text-xl md:text-2xl font-black font-mono" style={{ color: k.color }}>
                  {k.val}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="fp-card p-5 space-y-3">
              <h2 className="font-bold text-sm">Matches by Map</h2>
              {overview.map_breakdown.map((m) => (
                <div key={m.map_name} className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{m.map_name}</span>
                  <span className="font-mono font-bold text-[#38BDF8]">{m.count}</span>
                </div>
              ))}
            </div>

            <div className="fp-card p-5 space-y-3">
              <h2 className="font-bold text-sm">Recent Render Jobs</h2>
              {overview.recent_jobs.map((j) => (
                <div key={j.id} className="flex items-center justify-between text-xs gap-2">
                  <span className="truncate font-medium">{j.title}</span>
                  <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded-full bg-white/10">
                    {j.status} {j.progress}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 1B. AUTH KEYS (STEAM / FACEIT) */}
      {tab === 'integrations' && integrations && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="fp-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Steam OpenID 2.0</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#30D158]/20 text-[#30D158]">
                  LIVE NOW
                </span>
              </div>
              <p className="text-xs opacity-65">
                Works immediately with zero API key. Optional Steam Web API key enriches profile/avatar fetching.
              </p>
              <div className="text-[11px] font-mono opacity-75">
                API Key: {integrations.steam.api_key_configured ? 'Configured' : 'Optional (XML fallback active)'}
              </div>
              <div className="text-[11px] font-mono opacity-55 break-all">
                Callback: {integrations.steam.callback_url}
              </div>
            </div>

            <div className="fp-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">FACEIT OAuth2 &amp; Data API</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    integrations.faceit.oauth_configured
                      ? 'bg-[#30D158]/20 text-[#30D158]'
                      : 'bg-[#FFD60A]/20 text-[#FFD60A]'
                  }`}
                >
                  {integrations.faceit.oauth_configured ? 'LIVE OAUTH' : 'NEEDS KEYS'}
                </span>
              </div>
              <p className="text-xs opacity-65">
                Create a free app at developers.faceit.com and register the callback URL below.
              </p>
              <div className="text-[11px] font-mono opacity-75">
                Data API Key: {integrations.faceit.api_key_configured ? 'Configured' : 'Not set'}
              </div>
              <div className="text-[11px] font-mono opacity-55 break-all">
                Callback: {integrations.faceit.callback_url}
              </div>
            </div>

            <div className="fp-card p-5 space-y-2 md:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Telegram Bot (Deep-Link &amp; Auto MP4 Delivery)</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    integrations.telegram?.bot_configured
                      ? 'bg-[#30D158]/20 text-[#30D158]'
                      : 'bg-[#FFD60A]/20 text-[#FFD60A]'
                  }`}
                >
                  {integrations.telegram?.bot_configured ? `LIVE (@${integrations.telegram.bot_username || 'bot'})` : 'NEEDS @BotFather TOKEN'}
                </span>
              </div>
              <p className="text-xs opacity-65">
                Create a bot via @BotFather, paste the token below — polling &amp; /start deep-linking activate immediately!
              </p>
            </div>
          </div>

          <form onSubmit={saveIntegrations} className="fp-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Configure Live Provider Keys</h2>
                <p className="text-xs opacity-60">Stored securely in local SQLite (never sent back to browser). Leave a field blank to keep existing value.</p>
              </div>
              <button type="submit" className="fp-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Save Keys
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <label className="block space-y-1">
                <span className="opacity-75 font-semibold">STEAM_API_KEY (Optional)</span>
                <input
                  type="password"
                  value={steamApiKey}
                  onChange={(e) => setSteamApiKey(e.target.value)}
                  placeholder="Enter Steam Web API key..."
                  className="w-full px-3 py-2.5 rounded-xl font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </label>

              <label className="block space-y-1">
                <span className="opacity-75 font-semibold">FACEIT_API_KEY (Server-side Data API v4)</span>
                <input
                  type="password"
                  value={faceitApiKey}
                  onChange={(e) => setFaceitApiKey(e.target.value)}
                  placeholder="Enter FACEIT Data API key..."
                  className="w-full px-3 py-2.5 rounded-xl font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </label>

              <label className="block space-y-1">
                <span className="opacity-75 font-semibold">FACEIT_CLIENT_ID (OAuth2)</span>
                <input
                  type="text"
                  value={faceitClientId}
                  onChange={(e) => setFaceitClientId(e.target.value)}
                  placeholder="Enter FACEIT OAuth Client ID..."
                  className="w-full px-3 py-2.5 rounded-xl font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </label>

              <label className="block space-y-1">
                <span className="opacity-75 font-semibold">FACEIT_CLIENT_SECRET (OAuth2)</span>
                <input
                  type="password"
                  value={faceitClientSecret}
                  onChange={(e) => setFaceitClientSecret(e.target.value)}
                  placeholder="Enter FACEIT OAuth Client Secret..."
                  className="w-full px-3 py-2.5 rounded-xl font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </label>

              <label className="block space-y-1 md:col-span-2">
                <span className="opacity-75 font-semibold text-[#64D2FF]">TELEGRAM_BOT_TOKEN (from @BotFather)</span>
                <input
                  type="password"
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder="1234567890:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-3 py-2.5 rounded-xl font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </label>
            </div>
          </form>
        </div>
      )}

      {/* 2. USERS */}
      {tab === 'users' && (
        <div className="fp-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="opacity-55 text-left border-b" style={{ borderColor: 'var(--c-border)' }}>
                <th className="p-4">User</th>
                <th className="p-4">Role</th>
                <th className="p-4">Coins</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4">
                    <div className="font-bold">{u.username}</div>
                    <div className="opacity-55 text-[11px]">{u.email}</div>
                  </td>
                  <td className="p-4">
                    <select
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                      className="px-2.5 py-1 rounded-lg text-xs outline-none"
                      style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
                    >
                      <option value="user">user</option>
                      <option value="partner">partner</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-4 font-mono font-bold text-[#FFD60A]">{u.coins}</td>
                  <td className="p-4">
                    <span className={u.is_banned ? 'text-[#FF453A] font-bold' : 'text-[#30D158] font-bold'}>
                      {u.is_banned ? 'Banned' : 'Active'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => updateUser(u.id, { coins: u.coins + 25 })}
                      className="fp-btn-secondary px-3 py-1 text-[11px]"
                    >
                      +25 Coins
                    </button>
                    <button
                      type="button"
                      onClick={() => updateUser(u.id, { is_banned: !u.is_banned })}
                      className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#FF453A]/15 text-[#FF453A] cursor-pointer"
                    >
                      {u.is_banned ? 'Unban' : 'Ban'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. MATCHES */}
      {tab === 'matches' && (
        <div className="fp-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="opacity-55 text-left border-b" style={{ borderColor: 'var(--c-border)' }}>
                <th className="p-4">Map</th>
                <th className="p-4">Owner</th>
                <th className="p-4">Source</th>
                <th className="p-4">Score</th>
                <th className="p-4">Demo File</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {matches.map((m) => (
                <tr key={m.id}>
                  <td className="p-4 font-bold">{m.map_name}</td>
                  <td className="p-4">{m.username}</td>
                  <td className="p-4">{m.source}</td>
                  <td className="p-4 font-mono">{m.score_my}:{m.score_opp}</td>
                  <td className="p-4 font-mono opacity-60">{m.demo_filename}</td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => deleteMatch(m.id)}
                      className="p-1.5 rounded-lg bg-[#FF453A]/15 text-[#FF453A] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. RENDER JOBS */}
      {tab === 'jobs' && (
        <div className="fp-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="opacity-55 text-left border-b" style={{ borderColor: 'var(--c-border)' }}>
                <th className="p-4">Clip</th>
                <th className="p-4">User</th>
                <th className="p-4">Mode</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className="p-4 font-bold">{j.title}</td>
                  <td className="p-4">{j.username}</td>
                  <td className="p-4 font-mono">{j.mode}</td>
                  <td className="p-4 font-mono">{j.status} ({j.progress}%)</td>
                  <td className="p-4 text-right space-x-1.5">
                    <button type="button" onClick={() => updateJob(j.id, 'queued')} className="fp-btn-secondary px-2.5 py-1 text-[11px]">
                      Retry
                    </button>
                    <button type="button" onClick={() => updateJob(j.id, 'completed')} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#30D158]/20 text-[#30D158] cursor-pointer">
                      Complete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. REMOTE CONFIG */}
      {tab === 'config' && config && (
        <form onSubmit={saveConfig} className="fp-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-base">Live Remote Config (Revision #{config.revision})</h2>
              <p className="text-xs opacity-60">Changes immediately update coin pricing &amp; feature flags across the app.</p>
            </div>
            <button type="submit" className="fp-btn-primary px-5 py-2 text-xs inline-flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save Config
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {[
              ['Starter Coins', config.starter_coins, (v: number) => setConfig({ ...config, starter_coins: v })],
              ['Daily Free Coins', config.daily_free_coins, (v: number) => setConfig({ ...config, daily_free_coins: v })],
              ['UZS per Coin', config.uzs_per_coin, (v: number) => setConfig({ ...config, uzs_per_coin: v })],
              ['Single Highlight Cost', config.costs.single_highlight, (v: number) => setConfig({ ...config, costs: { ...config.costs, single_highlight: v } })],
              ['Compilation Cost', config.costs.compilation, (v: number) => setConfig({ ...config, costs: { ...config.costs, compilation: v } })],
              ['Montage Cost', config.costs.montage, (v: number) => setConfig({ ...config, costs: { ...config.costs, montage: v } })],
            ].map(([label, val, onChange]) => (
              <label key={String(label)} className="block space-y-1">
                <span className="opacity-70 font-semibold">{String(label)}</span>
                <input
                  type="number"
                  value={Number(val)}
                  onChange={(e) => (onChange as (v: number) => void)(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl font-mono outline-none"
                  style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
                />
              </label>
            ))}
          </div>
        </form>
      )}

      {/* 6. SERVERS & RENDER HOSTS */}
      {tab === 'hosts' && (
        <div className="space-y-5">
          <form onSubmit={addHost} className="fp-card p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Node Name</label>
              <input
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="CS2 Tashkent #2"
                className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Type</label>
              <select
                value={hostType}
                onChange={(e) => setHostType(e.target.value as RenderHost['type'])}
                className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                style={{ background: 'var(--c-surface-2)', color: 'var(--c-label)', border: '1px solid var(--c-border)' }}
              >
                <option value="cs2_server">CS2 Game Server</option>
                <option value="render_node">HLAE/FFmpeg Render Node</option>
                <option value="demo_storage">S3 / R2 Storage</option>
                <option value="faceit_bridge">FACEIT API Bridge</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Endpoint / IP:Port</label>
              <input
                required
                value={hostEndpoint}
                onChange={(e) => setHostEndpoint(e.target.value)}
                placeholder="185.x.x.x:27015"
                className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Region</label>
              <input
                value={hostRegion}
                onChange={(e) => setHostRegion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>
            <button type="submit" className="fp-btn-primary py-2 px-4 text-xs inline-flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Server
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {hosts.map((h) => (
              <div key={h.id} className="fp-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate">{h.name}</div>
                    <div className="text-[11px] font-mono opacity-60 truncate" title={h.endpoint}>{h.endpoint}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      h.status === 'online'
                        ? 'bg-[#30D158]/20 text-[#30D158]'
                        : h.status === 'idle'
                        ? 'bg-[#FFD60A]/20 text-[#FFD60A]'
                        : 'bg-[#FF453A]/20 text-[#FF453A]'
                    }`}
                  >
                    {h.status}
                  </span>
                </div>
                <div className="text-xs opacity-65">
                  {h.type} · {h.region} · {h.gpu_model}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button type="button" onClick={() => toggleHostStatus(h)} className="fp-btn-secondary px-3 py-1 text-[11px]">
                    Toggle Online
                  </button>
                  <button type="button" onClick={() => removeHost(h.id)} className="text-[#FF453A] text-xs font-bold cursor-pointer">
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. PARTNERS & PROMO CODES */}
      {tab === 'promos' && (
        <div className="space-y-5">
          <form onSubmit={addPromo} className="fp-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Code</label>
              <input
                required
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="PROUZ20"
                className="w-full px-3 py-2 rounded-xl text-xs uppercase font-mono outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Partner Name</label>
              <input
                required
                value={promoPartner}
                onChange={(e) => setPromoPartner(e.target.value)}
                placeholder="Creator Name"
                className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>
            <div>
              <label className="block text-[11px] opacity-65 mb-1">Bonus Coins</label>
              <input
                type="number"
                min={1}
                value={promoCoins}
                onChange={(e) => setPromoCoins(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl text-xs font-mono outline-none"
                style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
              />
            </div>
            <button type="submit" className="fp-btn-primary py-2 px-4 text-xs inline-flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Create Promo
            </button>
          </form>

          <div className="fp-card divide-y divide-white/6">
            {promos.map((p) => (
              <div key={p.code} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-black text-[#FFD60A] mr-2">{p.code}</span>
                  <span className="opacity-75">{p.partner_name}</span>
                </div>
                <div className="flex items-center gap-4 font-mono">
                  <span className="text-[#30D158] font-bold">+{p.bonus_coins} coins</span>
                  <span className="opacity-60">{p.uses_count}/{p.max_uses} uses</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
