import {
  BarChart3,
  Briefcase,
  CalendarDays,
  CheckSquare,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'On-Campus', to: '/on-campus', icon: GraduationCap },
  { label: 'Off-Campus', to: '/off-campus', icon: Briefcase },
  { label: 'Resume Vault', to: '/resumes', icon: FileText },
  { label: 'Calendar', to: '/calendar', icon: CalendarDays },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
];
