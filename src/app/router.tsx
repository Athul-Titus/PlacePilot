import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageSkeleton } from '@/components/common/Skeletons';
import { AuthGuard } from '@/features/auth/AuthGuard';
import { LoginPage } from '@/features/auth/LoginPage';
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage';
import { UnauthorisedPage } from '@/features/auth/UnauthorisedPage';

function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      const mod = await importer();
      window.sessionStorage.removeItem('placepilot-chunk-retry');
      return mod;
    } catch (err) {
      const hasRetried = window.sessionStorage.getItem('placepilot-chunk-retry') === '1';
      if (!hasRetried) {
        window.sessionStorage.setItem('placepilot-chunk-retry', '1');
        window.location.reload();
      }
      throw err;
    }
  });
}

const DashboardPage = lazyWithRetry(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const OnCampusPage = lazyWithRetry(() =>
  import('@/features/on-campus/OnCampusPage').then((m) => ({ default: m.OnCampusPage })),
);
const OffCampusPage = lazyWithRetry(() =>
  import('@/features/off-campus/OffCampusPage').then((m) => ({ default: m.OffCampusPage })),
);
const ApplicationWorkspacePage = lazyWithRetry(() =>
  import('@/features/applications/ApplicationWorkspacePage').then((m) => ({
    default: m.ApplicationWorkspacePage,
  })),
);
const ResumeVaultPage = lazyWithRetry(() =>
  import('@/features/resumes/ResumeVaultPage').then((m) => ({ default: m.ResumeVaultPage })),
);
const CalendarPage = lazyWithRetry(() =>
  import('@/features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const TasksPage = lazyWithRetry(() =>
  import('@/features/tasks/TasksPage').then((m) => ({ default: m.TasksPage })),
);
const AnalyticsPage = lazyWithRetry(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const SettingsPage = lazyWithRetry(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<PageSkeleton />}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/auth/callback', element: <AuthCallbackPage /> },
  { path: '/unauthorised', element: <UnauthorisedPage /> },
  {
    element: <AuthGuard />,
    children: [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: withSuspense(<DashboardPage />) },
          { path: 'on-campus', element: withSuspense(<OnCampusPage />) },
          { path: 'off-campus', element: withSuspense(<OffCampusPage />) },
          { path: 'applications/:id', element: withSuspense(<ApplicationWorkspacePage />) },
          { path: 'resumes', element: withSuspense(<ResumeVaultPage />) },
          { path: 'calendar', element: withSuspense(<CalendarPage />) },
          { path: 'tasks', element: withSuspense(<TasksPage />) },
          { path: 'analytics', element: withSuspense(<AnalyticsPage />) },
          { path: 'settings', element: withSuspense(<SettingsPage />) },
        ],
      },
    ],
  },
]);
