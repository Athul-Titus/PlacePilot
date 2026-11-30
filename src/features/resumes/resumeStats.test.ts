import { describe, expect, it } from 'vitest';
import { computeResumeVersionMetrics } from './resumeStats';
import type { ApplicationResumeLink } from '@/services/resumes';

const makeLink = (
  appId: string,
  versionId: string,
  status: NonNullable<ApplicationResumeLink['application']>['status'],
  deletedAt: string | null = null,
): ApplicationResumeLink => ({
  id: `l-${appId}`,
  user_id: 'u1',
  application_id: appId,
  resume_version_id: versionId,
  purpose: 'submitted',
  is_submitted: true,
  submitted_at: '2026-11-01T00:00:00Z',
  notes: null,
  created_at: '2026-11-01T00:00:00Z',
  application: {
    id: appId,
    job_title: 'SDE',
    status,
    deleted_at: deletedAt,
    company: { name: 'Acme' },
  },
});

describe('computeResumeVersionMetrics', () => {
  it('computes counts and shortlist/offer rates excluding deleted applications', () => {
    const links: ApplicationResumeLink[] = [
      makeLink('a1', 'v1', 'Applied'),
      makeLink('a2', 'v1', 'Shortlisted'),
      makeLink('a3', 'v1', 'Interview Scheduled'),
      makeLink('a4', 'v1', 'Offered'),
      makeLink('a5', 'v1', 'Rejected'),
      makeLink('a6', 'v1', 'Offered', '2026-11-05T00:00:00Z'), // soft-deleted, excluded
      makeLink('a7', 'v2', 'Offered'), // different version
    ];

    const metrics = computeResumeVersionMetrics('v1', links);
    expect(metrics.totalApplications).toBe(5);
    expect(metrics.shortlisted).toBe(3); // Shortlisted, Interview Scheduled, Offered
    expect(metrics.interviews).toBe(2); // Interview Scheduled, Offered
    expect(metrics.offers).toBe(1);
    expect(metrics.rejected).toBe(1);
    expect(metrics.awaitingResponse).toBe(1);
    expect(metrics.shortlistRatePct).toBe(60);
    expect(metrics.offerRatePct).toBe(20);
  });

  it('returns null rates when no applications use the version', () => {
    const metrics = computeResumeVersionMetrics('v-unused', []);
    expect(metrics.totalApplications).toBe(0);
    expect(metrics.shortlistRatePct).toBeNull();
    expect(metrics.offerRatePct).toBeNull();
  });
});
