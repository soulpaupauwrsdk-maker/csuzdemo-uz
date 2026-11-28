import React, { createContext, useContext, useState } from 'react';

export type Lang = 'uz' | 'ru' | 'en';

const DICT: Record<Lang, Record<string, string>> = {
  uz: {
    brandSub: 'CS2 o‘yin tahlili va kliplar',
    login: 'Kirish',
    dashboard: 'Kabinet',
    heroBadge: 'CS2 · O‘zbekiston',
    heroTitle1: 'O‘yinlaringizni tushuning.',
    heroTitle2: 'Kliplarni bir zumda oling.',
    heroDesc: 'FACEIT, Steam va .dem fayllaringizdan aniq statistika, 2D xarita takrori va tayyor MP4 kliplar — to‘g‘ridan-to‘g‘ri Telegram botingizga.',
    loginSteam: 'Steam orqali kirish',
    loginFaceit: 'FACEIT orqali kirish',
    freeStart: 'Boshlash uchun 20 ta bepul tanga beriladi.',
    navFeatures: 'Imkoniyatlar',
    navHow: 'Qanday ishlaydi',
    navCoins: 'Tangalar',
    navApi: 'API',
    navMatches: 'O‘yinlar',
    navImport: 'Demo yuklash',
    navClips: 'Kliplarim',
    navFeed: 'Lenta',
    navStats: 'Statistika',
    navTools: 'Vositalar',
    navAdmin: 'Admin',
    logout: 'Chiqish',
  },
  ru: {
    brandSub: 'Аналитика матчей CS2 и клипы',
    login: 'Войти',
    dashboard: 'Кабинет',
    heroBadge: 'CS2 · Узбекистан',
    heroTitle1: 'Понимайте каждый матч.',
    heroTitle2: 'Получайте клипы сразу.',
    heroDesc: 'Точная статистика по вашим .dem файлам, 2D-разбор раундов и готовые MP4-моменты прямо в Telegram-бот.',
    loginSteam: 'Войти через Steam',
    loginFaceit: 'Войти через FACEIT',
    freeStart: '20 бесплатных монет сразу после входа.',
    navFeatures: 'Возможности',
    navHow: 'Как работает',
    navCoins: 'Монеты',
    navApi: 'API',
    navMatches: 'Матчи',
    navImport: 'Загрузить .dem',
    navClips: 'Мои клипы',
    navFeed: 'Лента',
    navStats: 'Статистика',
    navTools: 'Инструменты',
    navAdmin: 'Админ',
    logout: 'Выйти',
  },
  en: {
    brandSub: 'CS2 match analytics & clips',
    login: 'Sign in',
    dashboard: 'Open app',
    heroBadge: 'CS2 · Demo Studio',
    heroTitle1: 'Understand every match.',
    heroTitle2: 'Get clips effortlessly.',
    heroDesc: 'Clear breakdowns from your .dem files, interactive 2D round replay, and crisp MP4 highlights sent straight to Telegram.',
    loginSteam: 'Continue with Steam',
    loginFaceit: 'Continue with FACEIT',
    freeStart: 'Includes 20 free starter coins on sign-up.',
    navFeatures: 'Features',
    navHow: 'How it works',
    navCoins: 'Coins',
    navApi: 'API',
    navMatches: 'Matches',
    navImport: 'Upload .dem',
    navClips: 'My Clips',
    navFeed: 'Feed',
    navStats: 'Stats',
    navTools: 'Tools',
    navAdmin: 'Admin',
    logout: 'Sign out',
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
