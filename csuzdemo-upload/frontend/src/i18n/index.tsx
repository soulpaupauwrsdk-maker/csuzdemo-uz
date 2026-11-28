import React, { createContext, useContext, useState } from 'react';

export type Lang = 'uz' | 'ru' | 'en';

const DICT: Record<Lang, Record<string, string>> = {
  uz: {
    brandSub: 'CS2 Taktik Telemetriya va Klip Studiyasi',
    login: 'Kirish',
    dashboard: 'Kabinet',
    heroBadge: 'CSUZDEMO · Pro CS2 Telemetriya Markazi',
    heroTitle1: 'Har bir raundni pro darajada',
    heroTitle2: 'tahlil qiling.',
    heroDesc: 'Haqiqiy .dem parser, 37 ta o‘yin ko‘rsatkichi, jonli 2D taktik radar va Telegram bot orqali tayyor MP4 highlight kliplar — barchasi bitta platformada.',
    loginSteam: 'Steam bilan boshlash',
    loginFaceit: 'FACEIT orqali kirish',
    freeStart: 'Ro‘yxatdan o‘tishda 20 ta start tanga va bepul kunlik bonus.',
    navFeatures: 'Bento Imkoniyatlar',
    navHow: 'Ishlash tartibi',
    navCoins: 'Tariflar',
    navApi: 'API Docs',
    navMatches: 'O‘yinlar',
    navImport: 'Demo Yuklash',
    navClips: 'Kliplarim',
    navFeed: 'Top Kliplar',
    navStats: 'Statistika',
    navTools: 'CS2 Vositalar',
    navAdmin: 'Admin Panel',
    logout: 'Chiqish',
  },
  ru: {
    brandSub: 'Тактическая телеметрия CS2 и студия клипов',
    login: 'Войти',
    dashboard: 'Кабинет',
    heroBadge: 'CSUZDEMO · Киберспортивный центр телеметрии CS2',
    heroTitle1: 'Разбор каждого раунда CS2',
    heroTitle2: 'на уровне про-сцены.',
    heroDesc: 'Нативный парсер .dem файлов, 37 метрик точности, интерактивный 2D-радар и мгновенная отправка MP4-клипов в Telegram-бот.',
    loginSteam: 'Войти через Steam',
    loginFaceit: 'Войти через FACEIT',
    freeStart: '20 стартовых монет сразу после входа + ежедневный бонус.',
    navFeatures: 'Возможности',
    navHow: 'Этапы',
    navCoins: 'Монеты',
    navApi: 'API Docs',
    navMatches: 'Матчи',
    navImport: 'Загрузка .dem',
    navClips: 'Мои клипы',
    navFeed: 'Топ клипы',
    navStats: 'Статистика',
    navTools: 'Инструменты',
    navAdmin: 'Админ-панель',
    logout: 'Выйти',
  },
  en: {
    brandSub: 'CS2 Tactical Telemetry & Highlight Studio',
    login: 'Sign In',
    dashboard: 'Workspace',
    heroBadge: 'CSUZDEMO · Esports CS2 Telemetry Engine',
    heroTitle1: 'Break down every round',
    heroTitle2: 'like a pro analyst.',
    heroDesc: 'Native Source 2 .dem parser, 37 precision metrics, live 2D tactical radar, and automated MP4 highlight delivery straight to your Telegram bot.',
    loginSteam: 'Start with Steam',
    loginFaceit: 'Connect FACEIT',
    freeStart: '20 starter coins included on sign-up + free daily rewards.',
    navFeatures: 'Capabilities',
    navHow: 'Workflow',
    navCoins: 'Coins',
    navApi: 'API Docs',
    navMatches: 'Matches',
    navImport: 'Upload Demo',
    navClips: 'My Clips',
    navFeed: 'Top Clips',
    navStats: 'Analytics',
    navTools: 'CS2 Tools',
    navAdmin: 'Admin Panel',
    logout: 'Sign Out',
  },
};

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('fragpulse_lang');
    return saved === 'ru' || saved === 'en' ? saved : 'uz';
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('fragpulse_lang', l);
    document.documentElement.lang = l;
  };

  const t = (key: string) => DICT[lang][key] || DICT.en[key] || key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
