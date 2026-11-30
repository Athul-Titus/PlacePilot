import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays, format } from 'date-fns';
import {
  CalendarClock,
  GraduationCap,
  LayoutGrid,
  Plus,
  Search,
  Star,
  Table2,
} from 'lucide-react';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/domain';
import type { ApplicationWithRelations } from '@/types/models';
import {
  useApplications,
  useChangeApplicationStatus,
  useToggleFavourite,
} from '@/hooks/useApplications';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { PageSkeleton } from '@/components/common/Skeletons';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { OnCampusCreateModal } from './OnCampusCreateModal';

type OnCampusFilter =
  | 'active'
  | 'upcoming'
  | 'shortlisted'
  | 'assessment'
  | 'interview'
  | 'selected'
  | 'offered'
  | 'rejected'
  | 'archived'
  | 'prep_incomplete'
  | 'upcoming_deadline';

const FILTER_OPTIONS: { value: OnCampusFilter; label: string }[] = [
  { value: 'active', label: 'Active Companies' },
  { value: 'upcoming', label: 'Upcoming Rounds' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'assessment', label: 'Assessment Scheduled' },
  { value: 'interview', label: 'Interview Scheduled' },
  { value: 'selected', label: 'Selected' },
  { value: 'offered', label: 'Offered' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'prep_incomplete', label: 'Preparation Incomplete' },
  { value: 'upcoming_deadline', label: 'Upcoming Deadline' },
  { value: 'archived', label: 'Archived' },
];

function getPrepStats(app: ApplicationWithRelations) {
  const activeTasks = (app.tasks ?? []).filter(
    (t) => t.status !== 'cancelled' && !t.archived_at,
  );
  const completed = activeTasks.filter((t) => t.status === 'completed').length;
  const remaining = activeTasks.length - completed;
  const pct = activeTasks.length > 0 ? Math.round((completed / activeTasks.length) * 100) : null;
  return { total: activeTasks.length, completed, remaining, pct };
}

function getNextRound(app: ApplicationWithRelations) {
  const rounds = [...(app.selection_rounds ?? [])].sort(
    (a, b) => a.display_order - b.display_order,
  );
  const upcoming = rounds.find(
    (r) =>
      r.scheduled_at &&
      !['Completed', 'Cleared', 'Failed', 'Skipped', 'Cancelled'].includes(r.status),
  );
  const current =
    rounds.find((r) => ['In Progress', 'Upcoming', 'Awaiting Result'].includes(r.status)) ??
    rounds[rounds.length - 1];
  return { current, upcoming };
}

export function OnCampusPage() {
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const [filter, setFilter] = useState<OnCampusFilter>('active');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const { data: apps = [], isLoading } = useApplications({
    campusType: 'on_campus',
    onlyArchived: filter === 'archived',
  });

  const changeStatus = useChangeApplicationStatus();
  const toggleFav = useToggleFavourite();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();

    return apps.filter((app) => {
      if (q) {
        const hit =
          app.job_title.toLowerCase().includes(q) ||
          (app.company?.name ?? '').toLowerCase().includes(q);
        if (!hit) return false;
      }

      const prep = getPrepStats(app);
      const { upcoming } = getNextRound(app);

      switch (filter) {
        case 'active':
          return !['Rejected', 'Withdrawn', 'Offer Declined'].includes(app.status);
        case 'upcoming':
          return Boolean(upcoming);
        case 'shortlisted':
          return app.status === 'Shortlisted';
        case 'assessment':
          return app.status === 'Assessment Scheduled';
        case 'interview':
          return app.status === 'Interview Scheduled';
        case 'selected':
          return app.status === 'Selected';
        case 'offered':
          return ['Offered', 'Offer Accepted'].includes(app.status);
        case 'rejected':
          return app.status === 'Rejected';
        case 'prep_incomplete':
          return prep.remaining > 0;
        case 'upcoming_deadline':
          return Boolean(
            app.registration_deadline && new Date(app.registration_deadline) >= now,
          );
        case 'archived':
          return Boolean(app.archived_at);
        default:
          return true;
      }
    });
  }, [apps, filter, search]);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="On-Campus Placements"
        description="Optimised for TNP recruitment progress, selection rounds, and manual preparation."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-border bg-card p-0.5">
              <Button
                variant={view === 'cards' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setView('cards')}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </Button>
              <Button
                variant={view === 'table' ? 'default' : 'ghost'}
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                onClick={() => setView('table')}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </Button>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add On-Campus
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or role..."
            className="pl-8"
          />
        </div>

        <select
          aria-label="Filter On-Campus applications"
          value={filter}
          onChange={(e) => setFilter(e.target.value as OnCampusFilter)}
          className="h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground"
        >
          {FILTER_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No On-Campus drives match"
          description="Add a campus placement drive to track TNP notices, custom rounds, and preparation tasks."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add On-Campus Drive
            </Button>
          }
        />
      ) : view === 'cards' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((app) => {
            const prep = getPrepStats(app);
            const { current, upcoming } = getNextRound(app);
            const daysLeft = upcoming?.scheduled_at
              ? differenceInCalendarDays(new Date(upcoming.scheduled_at), new Date())
              : null;

            return (
              <Card key={app.id} className="flex flex-col justify-between hover:border-zinc-700 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="truncate">
                        <Link
                          to={`/applications/${app.id}`}
                          className="hover:text-accent-accessible hover:underline"
                        >
                          {app.company?.name}
                        </Link>
                      </CardTitle>
                      <p className="mt-0.5 text-sm text-secondary-foreground truncate">
                        {app.job_title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        toggleFav.mutate({ id: app.id, isFavourite: !app.is_favourite })
                      }
                      aria-label={app.is_favourite ? 'Remove favourite' : 'Mark favourite'}
                      className="text-muted-foreground hover:text-amber-400"
                    >
                      <Star
                        className={cn(
                          'h-4 w-4',
                          app.is_favourite && 'fill-amber-400 text-amber-400',
                        )}
                      />
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusBadge status={app.status} />
                    {(app.salary_text || app.stipend_text) && (
                      <span className="rounded border border-border bg-elevated px-2 py-0.5 text-xs font-mono text-secondary-foreground">
                        {app.salary_text || app.stipend_text}
                      </span>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  <div className="rounded-md border border-border bg-elevated/50 p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-secondary-foreground">
                      <span>Current Round</span>
                      <span className="font-medium text-foreground">
                        {current ? current.round_name : 'Not configured'}
                      </span>
                    </div>
                    {upcoming?.scheduled_at && (
                      <div className="flex items-center justify-between text-secondary-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5" />
                          Next
                        </span>
                        <span className="font-mono text-foreground">
                          {format(new Date(upcoming.scheduled_at), 'dd MMM, HH:mm')}
                          {daysLeft !== null &&
                            ` (${daysLeft === 0 ? 'Today' : daysLeft > 0 ? `${daysLeft}d` : 'Overdue'})`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Preparation progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-secondary-foreground">
                      <span>Preparation</span>
                      <span className="font-mono">
                        {prep.pct === null
                          ? 'No tasks yet'
                          : `${prep.pct}% (${prep.completed}/${prep.total})`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full bg-accent transition-all"
                        style={{ width: `${prep.pct ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 gap-2">
                    <select
                      aria-label={`Quick status for ${app.job_title}`}
                      value={app.status}
                      onChange={(e) =>
                        changeStatus.mutate({
                          id: app.id,
                          status: e.target.value as ApplicationStatus,
                        })
                      }
                      className="h-7 flex-1 rounded border border-border bg-background px-2 text-xs text-foreground"
                    >
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <Button size="sm" variant="outline" className="h-7 text-xs" asChild>
                      <Link to={`/applications/${app.id}`}>Workspace</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-elevated/60 text-xs font-medium text-secondary-foreground">
              <tr>
                <th className="px-3 py-2.5">Company</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Package</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Prep</th>
                <th className="px-3 py-2.5 text-right">Workspace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((app) => {
                const prep = getPrepStats(app);
                return (
                  <tr key={app.id} className="hover:bg-hover/60">
                    <td className="px-3 py-2.5 font-medium">{app.company?.name}</td>
                    <td className="px-3 py-2.5">{app.job_title}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">
                      {app.salary_text || app.stipend_text || '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs">
                      {prep.pct === null ? '—' : `${prep.pct}%`}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Link
                        to={`/applications/${app.id}`}
                        className="text-xs font-medium text-accent-accessible hover:underline"
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <OnCampusCreateModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
