import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useEffect, lazy, Suspense } from 'react';
import { useThemeStore } from './stores/themeStore';
import { useAuthStore } from './stores/authStore';
import { api } from './services/api';
import { ToastContainer } from './components/ui/Toast';
import { SpotifyMiniPlayer } from './components/SpotifyMiniPlayer';
import { ProtectedRoute, PublicOnlyRoute } from './routes/RouteGuards';
import { Skeleton } from './components/ui/Skeleton';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { AppLayout } from './layouts/AppLayout';

const DashboardPage = lazy(() =>
  import('./pages/app/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/app/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const FocusPage = lazy(() =>
  import('./pages/app/FocusPage').then((m) => ({ default: m.FocusPage }))
);
const PlannerPage = lazy(() =>
  import('./pages/app/PlannerPage').then((m) => ({ default: m.PlannerPage }))
);
const ExamsPage = lazy(() =>
  import('./pages/app/ExamsPage').then((m) => ({ default: m.ExamsPage }))
);
const StudyRoomsPage = lazy(() =>
  import('./pages/app/StudyRoomsPage').then((m) => ({ default: m.StudyRoomsPage }))
);
const RoomDetailPage = lazy(() =>
  import('./pages/app/RoomDetailPage').then((m) => ({ default: m.RoomDetailPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/app/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const SocialPage = lazy(() =>
  import('./pages/app/SocialPage').then((m) => ({ default: m.SocialPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export default function App() {
  const theme = useThemeStore((s) => s.theme);
  const { setAuth, clearAuth } = useAuthStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    let active = true;
    api
      .post('/auth/refresh')
      .then((res) => {
        if (active) setAuth(res.data.data);
      })
      .catch(() => {
        if (active) clearAuth();
      });
    return () => {
      active = false;
    };
  }, [setAuth, clearAuth]);

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/app" element={<AppLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="focus" element={<FocusPage />} />
                <Route path="rooms" element={<StudyRoomsPage />} />
                <Route path="rooms/:id" element={<RoomDetailPage />} />
                <Route path="planner" element={<PlannerPage />} />
                <Route path="exams" element={<ExamsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="social" element={<SocialPage />} />
                <Route path="settings" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <SpotifyMiniPlayer />
        <ToastContainer />
      </BrowserRouter>
    </QueryClientProvider>
    </MotionConfig>
  );
}
