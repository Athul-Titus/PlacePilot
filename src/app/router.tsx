import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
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
]);
