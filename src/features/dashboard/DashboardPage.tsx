import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { differenceInCalendarDays, format, isToday } from 'date-fns';
import {
  BellRing,
  Briefcase,
  CalendarClock,
  CheckSquare,
  GraduationCap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { APPLICATION_STATUSES, type ApplicationStatus } from '@/types/domain';
import { useApplications, useChangeApplicationStatus } from '@/hooks/useApplications';
import { listUnifiedCalendarEvents } from '@/services/calendar';
import { listTasks, updateTask } from '@/services/preparation';
import { computePreparationSummary } from '@/utils/prepMath';
import { PageHeader } from '@/components/common/PageHeader';
import { PageSkeleton } from '@/components/common/Skeletons';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function DashboardPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: apps = [], isLoading } = useApplications();
  const { data: events = [] } = useQuery({
    queryKey: ['calendar-events-unified'],
    queryFn: listUnifiedCalendarEvents,
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', 'global'],
    queryFn: () => listTasks(),
  });
  const changeStatus = useChangeApplicationStatus();

  const stats = useMemo(() => {
    const active = apps.filter(
      (a) => !['Rejected', 'Withdrawn', 'Offer Declined'].includes(a.status),
    );
    return [
      { label: 'Total Applications', value: apps.length, to: '/off-campus' },
      {
        label: 'On-Campus',
        value: apps.filter((a) => a.campus_type === 'on_campus').length,
        to: '/on-campus',
      },
      {
        label: 'Off-Campus',
        value: apps.filter((a) => a.campus_type === 'off_campus').length,
        to: '/off-campus',
      },
      { label: 'Active', value: active.length, to: '/off-campus' },
      {
        label: 'Shortlisted',
        value: apps.filter((a) => a.status === 'Shortlisted').length,
        to: '/off-campus',
      },
      {
        label: 'Assessments',
        value: apps.filter((a) => a.status === 'Assessment Scheduled').length,
        to: '/calendar',
      },
      {
        label: 'Interviews',
        value: apps.filter((a) => a.status === 'Interview Scheduled').length,
        to: '/calendar',
      },
      {
        label: 'Rejected',
        value: apps.filter((a) => a.status === 'Rejected').length,
        to: '/off-campus',
      },
      {
        label: 'Awaiting Response',
        value: apps.filter((a) =>
          ['Applied', 'Application Under Review', 'Assessment Completed'].includes(a.status),
        ).length,
        to: '/off-campus',
      },
      {
        label: 'Offers Received',
        value: apps.filter((a) => ['Selected', 'Offered', 'Offer Accepted'].includes(a.status))
          .length,
        to: '/analytics',
      },
    ];
  }, [apps]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter((e) => {
        const d = differenceInCalendarDays(new Date(e.start), now);
        return d >= -2 && d <= 14;
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
      .slice(0, 8);
  }, [events]);

  const todaysTasks = useMemo(() => {
    const now = Date.now();
    return tasks
      .filter((t) => {
        if (t.status === 'completed' || t.status === 'cancelled') return false;
        if (!t.due_date) return false;
        const d = new Date(t.due_date);
        return isToday(d) || d.getTime() < now || differenceInCalendarDays(d, new Date()) <= 3;
      })
      .slice(0, 8);
  }, [tasks]);

  const activeOnCampus = useMemo(
    () =>
      apps
        .filter(
          (a) =>
            a.campus_type === 'on_campus' &&
            !['Rejected', 'Withdrawn', 'Offer Declined'].includes(a.status),
        )
        .slice(0, 6),
    [apps],
  );

  const followUpsDue = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return apps.filter(
      (a) =>
        a.follow_up_date &&
        a.follow_up_date <= todayStr &&
        !['Rejected', 'Withdrawn', 'Offered', 'Offer Accepted'].includes(a.status),
    );
  }, [apps]);

  const recentApps = useMemo(() => apps.slice(0, 6), [apps]);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Immediate overview of your placement drives, off-campus volume, and daily preparation."
      />

      {/* 10 Dynamic KPI Cards */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => navigate(s.to)}
            className="rounded-lg border border-border bg-card p-4 text-left hover:border-zinc-600 hover:bg-hover/40 transition-colors"
          >
            <p className="text-xs text-secondary-foreground">{s.label}</p>
            <p className="mt-1.5 text-2xl font-semibold font-mono text-foreground">{s.value}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Upcoming Events */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="inline-flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent-accessible" />
              Upcoming Events
            </CardTitle>
            <Link to="/calendar" className="text-xs text-accent-accessible hover:underline">
              Full Calendar →
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No upcoming assessments, interviews, or deadlines in the next 14 days.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {upcomingEvents.map((ev) => {
                  const days = differenceInCalendarDays(new Date(ev.start), new Date());
                  const isOverdue = days < 0;
                  const isSoon = days >= 0 && days <= 2;
                  return (
                    <li key={ev.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                      <div className="min-w-0">
                        {ev.applicationId ? (
                          <Link
                            to={`/applications/${ev.applicationId}`}
                            className="font-medium text-foreground hover:underline block truncate"
                          >
                            {ev.title}
                          </Link>
                        ) : (
                          <span className="font-medium text-foreground block truncate">
                            {ev.title}
                          </span>
                        )}
                        <span className="text-xs font-mono text-muted-foreground">
                          {format(new Date(ev.start), 'dd MMM, HH:mm')}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 text-xs font-mono ${
                          isOverdue
                            ? 'bg-red-500/15 text-red-400'
                            : isSoon
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-elevated text-secondary-foreground'
                        }`}
                      >
                        {days === 0 ? 'Today' : days > 0 ? `In ${days}d` : `${Math.abs(days)}d ago`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Today's Preparation */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="inline-flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-accent-accessible" />
              Today&apos;s Preparation
            </CardTitle>
            <Link to="/tasks" className="text-xs text-accent-accessible hover:underline">
              All Tasks →
            </Link>
          </CardHeader>
          <CardContent>
            {todaysTasks.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No tasks due today or in the next 3 days.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {todaysTasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={false}
                        onChange={async () => {
                          await updateTask(t.id, { status: 'completed' });
                          void qc.invalidateQueries({ queryKey: ['tasks'] });
                          void qc.invalidateQueries({ queryKey: ['applications'] });
                        }}
                        className="rounded border-border"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{t.title}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {t.application?.company?.name ?? 'General'} •{' '}
                          <span className="capitalize">{t.priority}</span>
                        </p>
                      </div>
                    </label>
                    {t.due_date && (
                      <span className="text-xs font-mono text-muted-foreground shrink-0">
                        {format(new Date(t.due_date), 'dd MMM')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active On-Campus Preparation */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="inline-flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-accent-accessible" />
            Active On-Campus Preparation
          </CardTitle>
          <Link to="/on-campus" className="text-xs text-accent-accessible hover:underline">
            View All →
          </Link>
        </CardHeader>
        <CardContent>
          {activeOnCampus.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No active On-Campus drives right now.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeOnCampus.map((app) => {
                const prep = computePreparationSummary(app.tasks ?? []);
                return (
                  <Link
                    key={app.id}
                    to={`/applications/${app.id}`}
                    className="rounded-md border border-border bg-elevated/40 p-3.5 hover:border-zinc-600 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-foreground truncate">
                        {app.company?.name}
                      </span>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="text-xs text-secondary-foreground truncate">{app.job_title}</p>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span>Prep Progress</span>
                        <span className="font-mono">
                          {prep.progressPct === null ? 'No tasks' : `${prep.progressPct}%`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-background overflow-hidden">
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${prep.progressPct ?? 0}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent Applications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="inline-flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-accent-accessible" />
              Recent Applications
            </CardTitle>
            <Link to="/off-campus" className="text-xs text-accent-accessible hover:underline">
              All Applications →
            </Link>
          </CardHeader>
          <CardContent>
            {recentApps.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Use Quick Add in the top bar to record your first application.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {recentApps.map((app) => (
                  <li key={app.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link
                        to={`/applications/${app.id}`}
                        className="font-medium text-foreground hover:underline block truncate"
                      >
                        {app.company?.name} — {app.job_title}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {app.campus_type === 'on_campus' ? 'On-Campus' : 'Off-Campus'} •{' '}
                        {app.applied_date ?? 'Not applied'}
                      </span>
                    </div>
                    <select
                      aria-label={`Quick status for ${app.job_title}`}
                      value={app.status}
                      onChange={(e) =>
                        changeStatus.mutate({
                          id: app.id,
                          status: e.target.value as ApplicationStatus,
                        })
                      }
                      className="h-7 rounded border border-border bg-elevated px-2 text-xs text-foreground"
                    >
                      {APPLICATION_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Follow-up Reminders */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="inline-flex items-center gap-2">
              <BellRing className="h-4 w-4 text-accent-accessible" />
              Follow-Up Reminders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {followUpsDue.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No follow-ups due today. Set follow-up dates inside any application&apos;s Overview
                tab.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {followUpsDue.map((app) => (
                  <li key={app.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <Link
                      to={`/applications/${app.id}`}
                      className="font-medium text-foreground hover:underline truncate"
                    >
                      {app.company?.name} — {app.job_title}
                    </Link>
                    <span className="text-xs font-mono text-amber-400 shrink-0">
                      Due {app.follow_up_date}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
