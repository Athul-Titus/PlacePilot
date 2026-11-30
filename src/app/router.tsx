import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { AuthGuard } from '@/features/auth/AuthGuard';
import { LoginPage } from '@/features/auth/LoginPage';
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage';
import { UnauthorisedPage } from '@/features/auth/UnauthorisedPage';
import {
  AnalyticsPage,
  CalendarPage,
  DashboardPage,
  OffCampusPage,
  OnCampusPage,
  ResumeVaultPage,
  SettingsPage,
  TasksPage,
} from '@/features/scaffold/ScaffoldPages';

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
