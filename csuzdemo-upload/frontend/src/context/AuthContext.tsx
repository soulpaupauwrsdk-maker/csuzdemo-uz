import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from '../api/client';
import type { PublicUser, RemoteConfig } from '../types';

interface AuthContextValue {
  user: PublicUser | null;
  remoteConfig: RemoteConfig | null;
  loading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  refreshUser: () => Promise<void>;
  refreshConfig: () => Promise<void>;
  loginWithToken: (token: string, user: PublicUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [remoteConfig, setRemoteConfig] = useState<RemoteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('fragpulse_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fragpulse_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const refreshConfig = useCallback(async () => {
    try {
      const data = await apiFetch<{ remote_config: RemoteConfig }>('/app/version');
      setRemoteConfig(data.remote_config);
    } catch {
      // Keep previous config
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      // Auto-login seamlessly if opened inside Telegram Mini App!
      const tg = (window as unknown as { Telegram?: { WebApp?: { initData?: string; ready?: () => void; expand?: () => void } } }).Telegram?.WebApp;
      if (tg?.initData) {
        tg.ready?.();
        tg.expand?.();
        try {
          const res = await apiFetch<{ token: string; user: PublicUser }>('/auth/telegram-webapp', {
            method: 'POST',
            body: JSON.stringify({ initData: tg.initData }),
          });
          setToken(res.token);
          setUser(res.user);
          setLoading(false);
          return;
        } catch {
          // Fall through to unauthenticated state
        }
      }
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ user: PublicUser }>('/auth/me');
      setUser(data.user);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
    void refreshUser();
  }, [refreshConfig, refreshUser]);

  const loginWithToken = (token: string, nextUser: PublicUser) => {
    setToken(token);
    setUser(nextUser);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        remoteConfig,
        loading,
        theme,
        toggleTheme,
        refreshUser,
        refreshConfig,
        loginWithToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
