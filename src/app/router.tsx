import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AuthGuard } from '@/features/auth/AuthGuard';
import { LoginPage } from '@/features/auth/LoginPage';
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage';
import { UnauthorisedPage } from '@/features/auth/UnauthorisedPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { OnCampusPage } from '@/features/on-campus/OnCampusPage';
import { OffCampusPage } from '@/features/off-campus/OffCampusPage';
import { ApplicationWorkspacePage } from '@/features/applications/ApplicationWorkspacePage';
import { ResumeVaultPage } from '@/features/resumes/ResumeVaultPage';
import { CalendarPage } from '@/features/calendar/CalendarPage';
import { TasksPage } from '@/features/tasks/TasksPage';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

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
          { index: true, element: <DashboardPage /> },
          { path: 'on-campus', element: <OnCampusPage /> },
          { path: 'off-campus', element: <OffCampusPage /> },
          { path: 'applications/:id', element: <ApplicationWorkspacePage /> },
          { path: 'resumes', element: <ResumeVaultPage /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'tasks', element: <TasksPage /> },
          { path: 'analytics', element: <AnalyticsPage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
]);
