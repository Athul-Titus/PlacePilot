import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Briefcase,
  CalendarDays,
  CheckSquare,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Settings,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';

interface ScaffoldPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  phaseNote: string;
}

function ScaffoldPage({ title, description, icon, phaseNote }: ScaffoldPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <EmptyState icon={icon} title={`${title} ready for wiring`} description={phaseNote} />
    </div>
  );
}

export function DashboardPage() {
  return (
    <ScaffoldPage
      title="Dashboard"
      description="Placement overview, upcoming rounds, today's preparation, and follow-ups."
      icon={LayoutDashboard}
      phaseNote="Dynamic KPIs, upcoming events, and active On-Campus cards will be implemented in Phase 8."
    />
  );
}

export function OnCampusPage() {
  return (
    <ScaffoldPage
      title="On-Campus Placements"
      description="Track college Training & Placement Cell drives, rounds, and preparation."
      icon={GraduationCap}
      phaseNote="On-Campus company cards, compact table, and creation flows will be implemented in Phase 4."
    />
  );
}

export function OffCampusPage() {
  return (
    <ScaffoldPage
      title="Off-Campus Applications"
      description="High-volume external job tracking with Table and Kanban views."
      icon={Briefcase}
      phaseNote="TanStack Table, dnd-kit Kanban board, and Quick Add will be implemented in Phase 4."
    />
  );
}

export function ResumeVaultPage() {
  return (
    <ScaffoldPage
      title="Resume Vault"
      description="Manage master resumes, tailored versions, and immutable submission history."
      icon={FileText}
      phaseNote="Private Storage uploads, PDF previews, and version analytics will be implemented in Phase 6."
    />
  );
}

export function CalendarPage() {
  return (
    <ScaffoldPage
      title="Calendar"
      description="Unified schedule for rounds, assessments, interviews, deadlines, and tasks."
      icon={CalendarDays}
      phaseNote="FullCalendar integration and manual events will be implemented in Phase 8."
    />
  );
}

export function TasksPage() {
  return (
    <ScaffoldPage
      title="Tasks"
      description="All preparation and follow-up tasks across On-Campus and Off-Campus applications."
      icon={CheckSquare}
      phaseNote="Global task views and application-synced checklists will be implemented in Phase 8."
    />
  );
}

export function AnalyticsPage() {
  return (
    <ScaffoldPage
      title="Analytics"
      description="Application performance, historical recruitment funnel, and resume metrics."
      icon={BarChart3}
      phaseNote="Recharts dashboards and filtered KPIs will be implemented in Phase 9."
    />
  );
}

export function SettingsPage() {
  return (
    <ScaffoldPage
      title="Settings"
      description="Profile, appearance, application defaults, CSV import/export, and ZIP backup."
      icon={Settings}
      phaseNote="Preferences, CSV import/export, and full ZIP backup/restore will be implemented in Phase 9."
    />
  );
}
