import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginModal } from './components/shared/LoginModal';
import { useProjectStore } from './store/useProjectStore';
import { useToast } from './components/shared/Toast';
import { AccessCodeGuard } from './components/shared/AccessCodeGuard';
import { ApiKeyReminderModal } from './components/shared/ApiKeyReminderModal';
import { useT } from './hooks/useT';
import { DESKTOP_TITLEBAR_HEIGHT, isDesktop } from '@/utils';

const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })));
const History = lazy(() => import('./pages/History').then((m) => ({ default: m.History })));
const OutlineEditor = lazy(() => import('./pages/OutlineEditor').then((m) => ({ default: m.OutlineEditor })));
const DetailEditor = lazy(() => import('./pages/DetailEditor').then((m) => ({ default: m.DetailEditor })));
const TemplateSetupPage = lazy(() => import('./pages/TemplateSetupPage').then((m) => ({ default: m.TemplateSetupPage })));
const SlidePreview = lazy(() => import('./pages/SlidePreview').then((m) => ({ default: m.SlidePreview })));
const SettingsPage = lazy(() => import('./pages/Settings').then((m) => ({ default: m.SettingsPage })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const DesktopTitleBar = lazy(() => import('./components/shared/DesktopTitleBar').then((m) => ({ default: m.DesktopTitleBar })));
const UpdateChecker = lazy(() => import('./components/shared/UpdateChecker').then((m) => ({ default: m.UpdateChecker })));

const appI18n = {
  zh: {
    loading: 'Đang tải dữ liệu...',
  },
  en: {
    loading: 'Loading...',
  },
};

function LoadingScreen() {
  const t = useT(appI18n);
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0c0f17]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">{t('loading')}</span>
      </div>
    </div>
  );
}

function SessionSyncIndicator() {
  const { user, isSyncingSession } = useAuth();
  const t = useT(appI18n);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user || !isSyncingSession) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [user, isSyncingSession]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-md border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200"
    >
      <span className="w-3.5 h-3.5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      <span>{t('loading')}</span>
    </div>
  );
}

function RootRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return user ? <Home /> : <Landing />;
}

function PublicLandingRoute() {
  const { user } = useAuth();
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <Landing />;
}

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, isLoading, isSyncingSession } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    if (isSyncingSession) {
      return <LoadingScreen />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();
  const { currentProject, syncProject, error, setError } = useProjectStore();
  const { show, ToastContainer } = useToast();

  // Restore project state only when authenticated
  useEffect(() => {
    let savedProjectId: string | null = null;
    try {
      savedProjectId = localStorage.getItem('currentProjectId');
    } catch {
      savedProjectId = null;
    }
    if (user && savedProjectId && !currentProject) {
      syncProject();
    }
  }, [user, currentProject, syncProject]);

  // Show global error
  useEffect(() => {
    if (error) {
      show({ message: error, type: 'error' });
      setError(null);
    }
  }, [error, setError, show]);

  const Router = isDesktop ? HashRouter : BrowserRouter;

  return (
    <Router>
      {isDesktop && (
        <Suspense fallback={null}>
          <DesktopTitleBar />
        </Suspense>
      )}
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/landing" element={<PublicLandingRoute />} />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <History />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/outline"
            element={
              <ProtectedRoute>
                <OutlineEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/detail"
            element={
              <ProtectedRoute>
                <DetailEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/template-setup"
            element={
              <ProtectedRoute>
                <TemplateSetupPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/project/:projectId/preview"
            element={
              <ProtectedRoute>
                <SlidePreview />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <ApiKeyReminderModal />
      <LoginModal />
      <SessionSyncIndicator />
      <ToastContainer />
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      {isDesktop && (
        <Suspense fallback={null}>
          <UpdateChecker />
        </Suspense>
      )}
      <div style={isDesktop ? { paddingTop: `${DESKTOP_TITLEBAR_HEIGHT}px` } : undefined}>
        <AccessCodeGuard>
          <AppRoutes />
        </AccessCodeGuard>
      </div>
    </AuthProvider>
  );
}

export default App;
