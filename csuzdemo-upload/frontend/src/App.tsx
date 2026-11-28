import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { I18nProvider } from './i18n';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { MatchesPage } from './pages/MatchesPage';
import { MatchDetailPage } from './pages/MatchDetailPage';
import { ImportPage } from './pages/ImportPage';
import { ClipsPage } from './pages/ClipsPage';
import { FeedPage } from './pages/FeedPage';
import { StatsPage } from './pages/StatsPage';
import { CoinsPage } from './pages/CoinsPage';
import { ToolsPage } from './pages/ToolsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RecordsPage } from './pages/RecordsPage';
import { LoadoutsPage } from './pages/LoadoutsPage';
import { Replay3DPage } from './pages/Replay3DPage';
import { FaqPage, FriendsComparePage, GuidesPage, TournamentsPage } from './pages/ExtraPages';
import { AdminPage } from './pages/AdminPage';
import { ApiDocsPage } from './pages/ApiDocsPage';
import { LegalPage } from './pages/LegalPage';

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090D] text-white text-sm">
        Loading CSUZDEMO...
      </div>
    );
  }
  if (!user) {
    return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <AppShell>{children}</AppShell>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login?returnTo=/admin" replace />;
  if (user.role !== 'admin') return <Navigate to="/matches" replace />;
  return <AppShell>{children}</AppShell>;
};

export const App: React.FC = () => {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/developers/api" element={<ApiDocsPage />} />
            <Route path="/terms" element={<LegalPage kind="terms" />} />
            <Route path="/privacy" element={<LegalPage kind="privacy" />} />

            <Route path="/matches" element={<RequireAuth><MatchesPage /></RequireAuth>} />
            <Route path="/matches/:id" element={<RequireAuth><MatchDetailPage /></RequireAuth>} />
            <Route path="/import" element={<RequireAuth><ImportPage /></RequireAuth>} />
            <Route path="/clips" element={<RequireAuth><ClipsPage /></RequireAuth>} />
            <Route path="/feed" element={<RequireAuth><FeedPage /></RequireAuth>} />
            <Route path="/stats" element={<RequireAuth><StatsPage /></RequireAuth>} />
            <Route path="/coins" element={<RequireAuth><CoinsPage /></RequireAuth>} />
            <Route path="/tools" element={<RequireAuth><ToolsPage /></RequireAuth>} />
            <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
            <Route path="/records" element={<RequireAuth><RecordsPage /></RequireAuth>} />
            <Route path="/loadouts" element={<RequireAuth><LoadoutsPage /></RequireAuth>} />
            <Route path="/replay3d" element={<RequireAuth><Replay3DPage /></RequireAuth>} />
            <Route path="/friends" element={<RequireAuth><FriendsComparePage /></RequireAuth>} />
            <Route path="/tournaments" element={<RequireAuth><TournamentsPage /></RequireAuth>} />
            <Route path="/guides" element={<RequireAuth><GuidesPage /></RequireAuth>} />
            <Route path="/faq" element={<RequireAuth><FaqPage /></RequireAuth>} />

            <Route path="/admin/*" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
};
