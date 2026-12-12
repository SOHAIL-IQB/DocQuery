import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
import { PageLoader } from '@/components/ui/page-loader';
import { useAuth } from '@/lib/auth';

const LandingPage = lazy(() => import('@/features/landing/landing-page'));
const AuthPage = lazy(() => import('@/features/auth/auth-page'));
const SharedChatPage = lazy(() => import('@/features/shared/shared-chat-page'));
const AppShell = lazy(() => import('@/features/shell/app-shell'));
const ChatPage = lazy(() => import('@/features/chat/chat-page'));
const LibraryPage = lazy(() => import('@/features/library/library-page'));
const InsightsPage = lazy(() => import('@/features/insights/insights-page'));
const SettingsPage = lazy(() => import('@/features/settings/settings-page'));
const NotFoundPage = lazy(() => import('@/features/not-found-page'));

const page = (node: ReactNode) => (
  <Suspense fallback={<div className="h-dvh"><PageLoader /></div>}>{node}</Suspense>
);

function RequireAuth() {
  const { user, isLoading, isReconnecting } = useAuth();
  const location = useLocation();
  if (isLoading) return <PageLoader message={isReconnecting ? 'Reaching the server. On free hosting it can take up to a minute to wake up.' : undefined} />;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

function GuestOnly() {
  const { user, isLoading, isReconnecting } = useAuth();
  if (isLoading) return <PageLoader message={isReconnecting ? 'Reaching the server. On free hosting it can take up to a minute to wake up.' : undefined} />;
  return user ? <Navigate to="/app" replace /> : <Outlet />;
}

export const router = createBrowserRouter([
  { path: '/', element: page(<LandingPage />) },
  {
    element: <GuestOnly />,
    children: [
      { path: '/signin', element: page(<AuthPage mode="signin" />) },
      { path: '/signup', element: page(<AuthPage mode="signup" />) },
    ],
  },
  { path: '/shared/:shareId', element: page(<SharedChatPage />) },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/app',
        element: page(<AppShell />),
        children: [
          { index: true, element: page(<ChatPage />) },
          { path: 'chat', element: <Navigate to="/app" replace /> },
          { path: 'chat/:chatId', element: page(<ChatPage />) },
          { path: 'library', element: page(<LibraryPage />) },
          { path: 'insights', element: page(<InsightsPage />) },
          { path: 'settings', element: page(<SettingsPage />) },
        ],
      },
    ],
  },
  { path: '*', element: page(<NotFoundPage />) },
]);
