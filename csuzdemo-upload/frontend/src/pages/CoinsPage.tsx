import React, { useEffect, useState } from 'react';
import { Coins, Gift, Sparkles, Tag } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface CoinsResponse {
  balance: number;
  can_claim_daily: boolean;
  daily_free_coins: number;
  uzs_per_coin: number;
  transactions: Array<{
    id: string;
    amount: number;
    type: string;
    description: string;
    created_at: string;
  }>;
}

const PACKAGES = [
  { coins: 20, bonus: 0, badge: 'Starter' },
  { coins: 100, bonus: 20, badge: '+20% Bonus' },
  { coins: 250, bonus: 50, badge: '+50% Popular' },
  { coins: 500, bonus: 100, badge: '+100% Pro' },
];

export const CoinsPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [data, setData] = useState<CoinsResponse | null>(null);
  const [promo, setPromo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = () => {
    apiFetch<CoinsResponse>('/coins').then(setData);
  };

  useEffect(() => {
    load();
  }, []);

  const claimDaily = async () => {
    setErr(null);
    setMsg(null);
    try {
      const res = await apiFetch<{ claimed: number }>('/coins/daily', { method: 'POST' });
      setMsg(`+${res.claimed} free daily coins added!`);
      load();
      await refreshUser();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const handleTopup = async (coins: number) => {
    setErr(null);
    setMsg(null);
    try {
      const res = await apiFetch<{ added: number; price_uzs: number }>('/coins/topup', {
        method: 'POST',
        body: JSON.stringify({ coins }),
      });
      setMsg(`Sandbox Top-Up complete: +${res.added} coins (${res.price_uzs.toLocaleString()} UZS)`);
      load();
      await refreshUser();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const handlePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    try {
      const res = await apiFetch<{ code: string; bonus_coins: number }>('/coins/promo', {
        method: 'POST',
        body: JSON.stringify({ code: promo }),
      });
      setMsg(`Promo ${res.code} redeemed: +${res.bonus_coins} coins!`);
      setPromo('');
      load();
      await refreshUser();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black">Coins &amp; Wallet</h1>
          <p className="text-xs md:text-sm opacity-65">
            Claim daily free coins, redeem creator promo codes, or test UZS top-up packages.
          </p>
        </div>

        <div className="fp-card px-5 py-3 flex items-center gap-3">
          <Coins className="w-6 h-6 text-[#FFD60A]" />
          <div>
            <div className="text-[10px] uppercase opacity-55">Current Balance</div>
            <div className="text-xl font-black text-[#FFD60A]">{data?.balance ?? 0} Coins</div>
          </div>
        </div>
      </div>

      {msg && <div className="p-3.5 rounded-2xl bg-[#30D158]/16 text-[#30D158] border border-[#30D158]/30 text-sm font-semibold">{msg}</div>}
      {err && <div className="p-3.5 rounded-2xl bg-[#FF453A]/16 text-[#FF453A] border border-[#FF453A]/30 text-sm font-semibold">{err}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Daily Free Coins */}
        <div className="fp-card p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#30D158]">
              <Gift className="w-4 h-4" /> Daily Free Bonus
            </div>
            <h2 className="text-lg font-bold">Claim +{data?.daily_free_coins ?? 3} Free Coins</h2>
            <p className="text-xs opacity-65">Available once every 24 hours directly in the app.</p>
          </div>
          <button
            type="button"
            disabled={!data?.can_claim_daily}
            onClick={claimDaily}
            className="fp-btn-primary py-3 text-xs disabled:opacity-45"
          >
            {data?.can_claim_daily ? 'Claim Daily Coins Now' : 'Already Claimed Today (24h Cooldown)'}
          </button>
        </div>

        {/* Promo Code */}
        <form onSubmit={handlePromo} className="fp-card p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#93C5FD]">
              <Tag className="w-4 h-4" /> Partner &amp; Creator Codes
            </div>
            <h2 className="text-lg font-bold">Redeem Promo Code</h2>
            <p className="text-xs opacity-65">Try seeded local codes: <code className="text-[#FFD60A]">UZCS2</code> or <code className="text-[#FFD60A]">SH4KH</code></p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={promo}
              onChange={(e) => setPromo(e.target.value)}
              placeholder="Enter code (e.g. UZCS2)"
              className="flex-1 px-3.5 py-2.5 rounded-xl text-sm uppercase font-mono outline-none"
              style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
            />
            <button type="submit" className="fp-btn-primary px-5 py-2.5 text-xs">
              Apply
            </button>
          </div>
        </form>
      </div>

      {/* UZS Top-up Packages */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold">Top-Up Packages (UZS · Local Sandbox)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PACKAGES.map((pkg) => {
            const totalCoins = pkg.coins + Math.floor((pkg.coins * pkg.bonus) / 100);
            const uzs = pkg.coins * (data?.uzs_per_coin ?? 18000);
            return (
              <div key={pkg.coins} className="fp-card p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#60A5FA]/18 text-[#93C5FD]">
                    {pkg.badge}
                  </span>
                  <div className="text-2xl font-black text-[#FFD60A] flex items-center gap-1.5">
                    <Sparkles className="w-5 h-5" /> {totalCoins}
                  </div>
                  <div className="text-xs opacity-65">{uzs.toLocaleString('en-US')} UZS</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleTopup(pkg.coins)}
                  className="fp-btn-secondary py-2.5 text-xs"
                >
                  Test Top-Up
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transactions */}
      <div className="fp-card p-5 space-y-3">
        <h2 className="font-bold text-base">Transaction History</h2>
        <div className="divide-y divide-white/6">
          {(data?.transactions || []).map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold">{tx.description}</div>
                <div className="opacity-50 text-[11px]">{new Date(tx.created_at).toLocaleString()}</div>
              </div>
              <span className={`font-mono font-black ${tx.amount >= 0 ? 'text-[#30D158]' : 'text-[#93C5FD]'}`}>
                {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
