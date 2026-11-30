import { format, isAfter, subDays } from 'date-fns';
import type { ActivityLog, ApplicationWithRelations } from '@/types/models';

export interface AnalyticsKPIs {
  total: number;
  onCampus: number;
  offCampus: number;
  thisWeek: number;
  thisMonth: number;
  active: number;
  shortlisted: number;
  interviews: number;
  rejected: number;
  offers: number;
  acceptedOffers: number;
  responseRatePct: number | null;
  shortlistRatePct: number | null;
  interviewRatePct: number | null;
  offerRatePct: number | null;
}

const SHORTLIST_OR_BEYOND = new Set([
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Offered',
  'Offer Accepted',
  'Offer Declined',
]);

const INTERVIEW_OR_BEYOND = new Set([
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Offered',
  'Offer Accepted',
  'Offer Declined',
]);

const OFFER_STATUSES = new Set(['Selected', 'Offered', 'Offer Accepted', 'Offer Declined']);
const NO_RESPONSE_OR_PENDING = new Set([
  'Saved / Not Applied',
  'Applied',
  'Application Under Review',
  'No Response',
]);

export function computeAnalyticsKPIs(
  apps: ApplicationWithRelations[],
  now: Date = new Date(),
): AnalyticsKPIs {
  const weekAgo = subDays(now, 7);
  const monthAgo = subDays(now, 30);

  let onCampus = 0;
  let offCampus = 0;
  let thisWeek = 0;
  let thisMonth = 0;
  let active = 0;
  let shortlisted = 0;
  let interviews = 0;
  let rejected = 0;
  let offers = 0;
  let acceptedOffers = 0;
  let responded = 0;
  let appliedTotal = 0;

  for (const a of apps) {
    if (a.campus_type === 'on_campus') onCampus++;
    else offCampus++;

    const dateStr = a.applied_date ?? a.created_at;
    const d = new Date(dateStr);
    if (isAfter(d, weekAgo)) thisWeek++;
    if (isAfter(d, monthAgo)) thisMonth++;

    if (!['Rejected', 'Withdrawn', 'Offer Declined'].includes(a.status)) active++;
    if (SHORTLIST_OR_BEYOND.has(a.status)) shortlisted++;
    if (INTERVIEW_OR_BEYOND.has(a.status)) interviews++;
    if (a.status === 'Rejected') rejected++;
    if (OFFER_STATUSES.has(a.status)) offers++;
    if (a.status === 'Offer Accepted') acceptedOffers++;

    if (a.status !== 'Saved / Not Applied') {
      appliedTotal++;
      if (!NO_RESPONSE_OR_PENDING.has(a.status)) {
        responded++;
      }
    }
  }

  return {
    total: apps.length,
    onCampus,
    offCampus,
    thisWeek,
    thisMonth,
    active,
    shortlisted,
    interviews,
    rejected,
    offers,
    acceptedOffers,
    responseRatePct: appliedTotal > 0 ? Math.round((responded / appliedTotal) * 100) : null,
    shortlistRatePct: appliedTotal > 0 ? Math.round((shortlisted / appliedTotal) * 100) : null,
    interviewRatePct: appliedTotal > 0 ? Math.round((interviews / appliedTotal) * 100) : null,
    offerRatePct: appliedTotal > 0 ? Math.round((offers / appliedTotal) * 100) : null,
  };
}

export function computeHistoricalFunnel(
  apps: ApplicationWithRelations[],
  logs: Pick<ActivityLog, 'application_id' | 'new_value'>[],
) {
  const reachedByApp = new Map<string, Set<string>>();
  for (const a of apps) {
    reachedByApp.set(a.id, new Set([a.status]));
  }
  for (const l of logs) {
    if (l.new_value && reachedByApp.has(l.application_id)) {
      reachedByApp.get(l.application_id)!.add(l.new_value);
    }
  }

  let applied = 0;
  let assessment = 0;
  let shortlisted = 0;
  let interview = 0;
  let offered = 0;

  for (const a of apps) {
    const reached = reachedByApp.get(a.id) ?? new Set<string>();
    if (a.status !== 'Saved / Not Applied' || reached.size > 1) applied++;
    if (
      reached.has('Assessment Scheduled') ||
      reached.has('Assessment Completed') ||
      Array.from(reached).some((s) => SHORTLIST_OR_BEYOND.has(s))
    ) {
      assessment++;
    }
    if (Array.from(reached).some((s) => SHORTLIST_OR_BEYOND.has(s))) shortlisted++;
    if (Array.from(reached).some((s) => INTERVIEW_OR_BEYOND.has(s))) interview++;
    if (Array.from(reached).some((s) => OFFER_STATUSES.has(s))) offered++;
  }

  return [
    { stage: 'Applied', count: applied },
    { stage: 'Assessment', count: assessment },
    { stage: 'Shortlisted', count: shortlisted },
    { stage: 'Interview', count: interview },
    { stage: 'Offered', count: offered },
  ];
}

export function groupCountBy(
  apps: ApplicationWithRelations[],
  getter: (app: ApplicationWithRelations) => string,
) {
  const counts = new Map<string, number>();
  for (const a of apps) {
    const key = getter(a) || 'Unspecified';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function computeMonthlyActivity(apps: ApplicationWithRelations[]) {
  const counts = new Map<string, number>();
  for (const a of apps) {
    const d = a.applied_date ?? a.created_at.slice(0, 10);
    const label = format(new Date(d), 'MMM yyyy');
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([month, count]) => ({ month, count }));
}
