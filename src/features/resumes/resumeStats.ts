import type { ApplicationResumeLink } from '@/services/resumes';

export interface ResumeVersionMetrics {
  totalApplications: number;
  shortlisted: number;
  interviews: number;
  rejected: number;
  offers: number;
  awaitingResponse: number;
  shortlistRatePct: number | null;
  offerRatePct: number | null;
}

const SHORTLIST_STATUSES = new Set([
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Offered',
  'Offer Accepted',
  'Offer Declined',
]);

const INTERVIEW_STATUSES = new Set([
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Offered',
  'Offer Accepted',
  'Offer Declined',
]);

const OFFER_STATUSES = new Set(['Offered', 'Offer Accepted', 'Offer Declined', 'Selected']);
const AWAITING_STATUSES = new Set([
  'Applied',
  'Application Under Review',
  'Assessment Completed',
  'Awaiting Result',
]);

export function computeResumeVersionMetrics(
  versionId: string,
  links: ApplicationResumeLink[],
): ResumeVersionMetrics {
  const uniqueApps = new Map<string, NonNullable<ApplicationResumeLink['application']>>();

  for (const link of links) {
    if (link.resume_version_id !== versionId) continue;
    if (!link.application || link.application.deleted_at) continue;
    uniqueApps.set(link.application.id, link.application);
  }

  const apps = Array.from(uniqueApps.values());
  const total = apps.length;
  let shortlisted = 0;
  let interviews = 0;
  let rejected = 0;
  let offers = 0;
  let awaitingResponse = 0;

  for (const app of apps) {
    if (SHORTLIST_STATUSES.has(app.status)) shortlisted++;
    if (INTERVIEW_STATUSES.has(app.status)) interviews++;
    if (app.status === 'Rejected') rejected++;
    if (OFFER_STATUSES.has(app.status)) offers++;
    if (AWAITING_STATUSES.has(app.status)) awaitingResponse++;
  }

  return {
    totalApplications: total,
    shortlisted,
    interviews,
    rejected,
    offers,
    awaitingResponse,
    shortlistRatePct: total > 0 ? Math.round((shortlisted / total) * 100) : null,
    offerRatePct: total > 0 ? Math.round((offers / total) * 100) : null,
  };
}
