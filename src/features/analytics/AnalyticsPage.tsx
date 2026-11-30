import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useApplications } from '@/hooks/useApplications';
import {
  computeAnalyticsKPIs,
  computeHistoricalFunnel,
  computeMonthlyActivity,
  groupCountBy,
} from './analyticsMath';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { PageSkeleton } from '@/components/common/Skeletons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const CHART_COLORS = ['#c5f82a', '#3b82f6', '#a855f7', '#f59e0b', '#10b981', '#ef4444'];

export function AnalyticsPage() {
  const [campusFilter, setCampusFilter] = useState<'all' | 'on_campus' | 'off_campus'>('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const { data: apps = [], isLoading } = useApplications({ includeArchived: true });
  const { data: logs = [] } = useQuery({
    queryKey: ['activity-logs-all'],
    queryFn: async () => {
      if (!supabase) return [];
      const { data } = await supabase
        .from('activity_logs')
        .select('application_id, new_value');
      return (data ?? []) as { application_id: string; new_value: string | null }[];
    },
  });

  const sources = useMemo(() => {
    const s = new Set<string>();
    apps.forEach((a) => {
      if (a.application_source) s.add(a.application_source);
    });
    return Array.from(s).sort();
  }, [apps]);

  const filtered = useMemo(() => {
    return apps.filter((a) => {
      if (campusFilter !== 'all' && a.campus_type !== campusFilter) return false;
      if (sourceFilter !== 'all' && a.application_source !== sourceFilter) return false;
      return true;
    });
  }, [apps, campusFilter, sourceFilter]);

  const kpis = useMemo(() => computeAnalyticsKPIs(filtered), [filtered]);
  const funnel = useMemo(() => computeHistoricalFunnel(filtered, logs), [filtered, logs]);
  const monthly = useMemo(() => computeMonthlyActivity(filtered), [filtered]);
  const byStatus = useMemo(() => groupCountBy(filtered, (a) => a.status).slice(0, 8), [filtered]);
  const byCampus = useMemo(
    () =>
      groupCountBy(filtered, (a) =>
        a.campus_type === 'on_campus' ? 'On-Campus' : 'Off-Campus',
      ),
    [filtered],
  );

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Real-time metrics, historical recruitment funnel, and activity trends."
      />

      <div className="flex flex-wrap gap-2.5">
        <select
          aria-label="Filter by campus type"
          value={campusFilter}
          onChange={(e) =>
            setCampusFilter(e.target.value as 'all' | 'on_campus' | 'off_campus')
          }
          className="h-9 rounded-md border border-border bg-card px-3 text-sm"
        >
          <option value="all">All Campus Types</option>
          <option value="on_campus">On-Campus</option>
          <option value="off_campus">Off-Campus</option>
        </select>

        <select
          aria-label="Filter by source"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-card px-3 text-sm"
        >
          <option value="all">All Sources</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Insufficient data for analytics"
          description="Record applications to see your recruitment funnel, response rates, and trends."
        />
      ) : (
        <>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-secondary-foreground">Total Applications</p>
                <p className="mt-1 text-2xl font-semibold font-mono">{kpis.total}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {kpis.thisWeek} this week • {kpis.thisMonth} this month
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-secondary-foreground">Response Rate</p>
                <p className="mt-1 text-2xl font-semibold font-mono">
                  {kpis.responseRatePct === null ? '—' : `${kpis.responseRatePct}%`}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Applied applications receiving updates
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-secondary-foreground">Shortlist / Interview</p>
                <p className="mt-1 text-2xl font-semibold font-mono">
                  {kpis.shortlistRatePct === null ? '—' : `${kpis.shortlistRatePct}%`} /{' '}
                  {kpis.interviewRatePct === null ? '—' : `${kpis.interviewRatePct}%`}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {kpis.shortlisted} shortlisted • {kpis.interviews} interviews
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-secondary-foreground">Offers</p>
                <p className="mt-1 text-2xl font-semibold font-mono text-accent-accessible">
                  {kpis.offers}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {kpis.offerRatePct === null ? '—' : `${kpis.offerRatePct}% offer rate`}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Historical Recruitment Funnel</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnel}>
                    <XAxis dataKey="stage" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#c5f82a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Application Activity</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly}>
                    <XAxis dataKey="month" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>On-Campus vs Off-Campus</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byCampus}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {byCampus.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Applications by Current Status</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byStatus} layout="vertical">
                    <XAxis type="number" stroke="#71717a" fontSize={12} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={130} stroke="#71717a" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#a855f7" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
