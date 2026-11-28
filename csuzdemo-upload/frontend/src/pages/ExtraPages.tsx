import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, Trophy, Users } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n';

export const FriendsComparePage: React.FC = () => {
  const { user } = useAuth();
  const [friendName, setFriendName] = useState('');
  const [compared, setCompared] = useState<{ name: string; elo: number; kd: string; hs: number } | null>(null);

  const handleCompare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    setCompared({
      name: friendName.trim(),
      elo: Math.max(800, (user?.faceit_elo || 1000) + 120),
      kd: '1.14',
      hs: 52,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Do&apos;stlar bilan solishtirish</h1>
        <p className="text-xs md:text-sm opacity-60">O&apos;zingizning CS2 ko&apos;rsatkichlaringizni boshqa o&apos;yinchi bilan solishtiring.</p>
      </div>

      <form onSubmit={handleCompare} className="fp-card p-5 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={friendName}
          onChange={(e) => setFriendName(e.target.value)}
          placeholder="Do'stingizning FACEIT niki yoki Akkaunt ID sini kiriting..."
          className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
          style={{ background: 'var(--c-surface-2)', border: '1px solid var(--c-border)' }}
        />
        <button type="submit" className="fp-btn-primary px-6 py-2.5 text-xs inline-flex items-center justify-center gap-1.5">
          <Users className="w-4 h-4" /> Solishtirish
        </button>
      </form>

      {compared && (
        <div className="fp-card p-6 grid grid-cols-3 gap-4 text-center text-xs">
          <div className="font-semibold text-sm">{user?.username}</div>
          <div className="opacity-50">Ko&apos;rsatkich</div>
          <div className="font-semibold text-sm text-[#93C5FD]">{compared.name}</div>

          <div className="font-mono text-base font-semibold">{user?.faceit_elo || 0}</div>
          <div className="opacity-60">FACEIT ELO</div>
          <div className="font-mono text-base font-semibold text-[#93C5FD]">{compared.elo}</div>

          <div className="font-mono text-base font-semibold">1.18</div>
          <div className="opacity-60">O&apos;rtacha K/D</div>
          <div className="font-mono text-base font-semibold text-[#93C5FD]">{compared.kd}</div>
        </div>
      )}
    </div>
  );
};

export const TournamentsPage: React.FC = () => {
  const tournaments = [
    { name: 'CSUZDEMO Weekly 5v5 Cup', prize: '500 tanga', status: 'Ro‘yxatdan o‘tish ochiq', map: 'Active Duty' },
    { name: 'Tashkent Aim 1v1 Ladder', prize: '250 tanga', status: 'Tez kunda', map: 'Aim Maps' },
    { name: 'UZ CS2 Faceit Community League', prize: '1 000 tanga', status: 'Rejalashtirilgan', map: 'BO3' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Turnirlar</h1>
        <p className="text-xs md:text-sm opacity-60">O&apos;zbekiston CS2 hamjamiyati turnirlari va haftalik musobaqalar.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tournaments.map((t) => (
          <div key={t.name} className="fp-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Trophy className="w-5 h-5 text-[#FACC15]" />
              <span className="text-[11px] px-2.5 py-0.5 rounded-full fp-pill">{t.status}</span>
            </div>
            <h3 className="font-semibold text-base">{t.name}</h3>
            <div className="text-xs opacity-65">Sovrin: <strong className="text-[#FACC15]">{t.prize}</strong> · {t.map}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const GuidesPage: React.FC = () => {
  const guides = [
    { title: 'FACEIT o‘yinlarini 1 bosishda sinxronlash', desc: 'Steam orqali kiring — tizim SteamID64 orqali FACEIT profilingiz va oxirgi 25 ta o‘yiningizni avtomatik topadi.' },
    { title: 'CS2 .dem va .dem.gz fayllarni yuklash', desc: 'O‘yinlar sahifasidagi "Demo yuklash" tugmasini bosing va kompyuteringizdagi .dem faylni yoki FACEIT CDN havolasini joylang.' },
    { title: 'Kliplarni @csuzdemo_bot orqali olish', desc: 'Yuqoridagi "Telegram Bot" tugmasini bosing va Telegramda START bosing — tayyor MP4 kliplar avtomatik chatga keladi.' },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Qo&apos;llanmalar</h1>
        <p className="text-xs md:text-sm opacity-60">CSUZDEMO platformasidan maksimal foydalanish bo&apos;yicha qisqa ko&apos;rsatmalar.</p>
      </div>
      <div className="space-y-3">
        {guides.map((g) => (
          <div key={g.title} className="fp-card p-5 flex items-start gap-3.5">
            <BookOpen className="w-5 h-5 text-[#60A5FA] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-sm">{g.title}</h3>
              <p className="text-xs opacity-70 leading-relaxed">{g.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const { lang } = useI18n();
  const [items, setItems] = useState<Array<{ id: string; q: string; a: string }>>([]);
  const [open, setOpen] = useState<string | null>('1');

  useEffect(() => {
    apiFetch<{ items: Array<{ id: string; q: string; a: string }> }>(`/faq?lang=${lang}`)
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]));
  }, [lang]);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold">Ko&apos;p so&apos;raladigan savollar (FAQ)</h1>
      </div>
      <div className="space-y-2.5">
        {items.map((it) => (
          <div key={it.id} className="fp-card overflow-hidden">
            <button
              type="button"
              onClick={() => setOpen(open === it.id ? null : it.id)}
              className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-medium cursor-pointer"
            >
              <span>{it.q}</span>
              <ChevronDown className={`w-4 h-4 opacity-60 transition-transform ${open === it.id ? 'rotate-180' : ''}`} />
            </button>
            {open === it.id && (
              <div className="px-5 pb-4 text-xs opacity-75 leading-relaxed">{it.a}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
