import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageSkeleton } from '@/components/common/Skeletons';
import { AuthGuard } from '@/features/auth/AuthGuard';
import { LoginPage } from '@/features/auth/LoginPage';
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage';
import { UnauthorisedPage } from '@/features/auth/UnauthorisedPage';

const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const OnCampusPage = lazy(() =>
  import('@/features/on-campus/OnCampusPage').then((m) => ({ default: m.OnCampusPage })),
);
const OffCampusPage = lazy(() =>
  import('@/features/off-campus/OffCampusPage').then((m) => ({ default: m.OffCampusPage })),
);
const ApplicationWorkspacePage = lazy(() =>
  import('@/features/applications/ApplicationWorkspacePage').then((m) => ({
    default: m.ApplicationWorkspacePage,
  })),
);
const ResumeVaultPage = lazy(() =>
  import('@/features/resumes/ResumeVaultPage').then((m) => ({ default: m.ResumeVaultPage })),
);
const CalendarPage = lazy(() =>
  import('@/features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const TasksPage = lazy(() =>
  import('@/features/tasks/TasksPage').then((m) => ({ default: m.TasksPage })),
);
const AnalyticsPage = lazy(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
);
const SettingsPage = lazy(() =>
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
