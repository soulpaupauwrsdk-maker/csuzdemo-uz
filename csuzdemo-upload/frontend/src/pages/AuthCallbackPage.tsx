import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { setToken } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const AuthCallbackPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = params.get('token');
    const returnTo = params.get('returnTo') || '/matches';
    if (!token) {
      navigate('/login?error=missing_token', { replace: true });
      return;
    }

    setToken(token);
    refreshUser().finally(() => {
      navigate(returnTo.startsWith('/') ? returnTo : '/matches', { replace: true });
    });
  }, [params, navigate, refreshUser]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-[#60A5FA] border-t-transparent animate-spin" />
      <p className="text-sm opacity-75">Authenticating with Steam / FACEIT...</p>
    </div>
  );
};
