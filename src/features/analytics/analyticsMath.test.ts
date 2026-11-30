import { describe, expect, it } from 'vitest';
import { computeAnalyticsKPIs, computeHistoricalFunnel } from './analyticsMath';
import type { ApplicationWithRelations } from '@/types/models';

const makeApp = (
  id: string,
  status: ApplicationWithRelations['status'],
  campusType: 'on_campus' | 'off_campus' = 'off_campus',
): ApplicationWithRelations => ({
  id,
  user_id: 'u1',
  company_id: 'c1',
  campus_type: campusType,
  job_title: 'SDE',
  job_id: null,
  job_url: null,
  normalised_job_url: null,
  application_source: 'LinkedIn',
  employment_type: 'Full-Time',
  location: null,
  work_mode: null,
  salary_text: null,
  stipend_text: null,
  applied_date: '2026-11-29',
  registration_date: null,
  registration_deadline: null,
  application_deadline: null,
  placement_drive_date: null,
  follow_up_date: null,
  status,
  priority: 'medium',
  recruiter_name: null,
  recruiter_email: null,
  recruiter_contact: null,
  confirmation_number: null,
  general_notes: null,
  is_favourite: false,
  archived_at: null,
  deleted_at: null,
  created_at: '2026-11-29T00:00:00Z',
  updated_at: '2026-11-29T00:00:00Z',
  company: {
    id: 'c1',
    name: 'Acme',
    normalised_name: 'acme',
    website: null,
    industry: null,
    headquarters: null,
  },
});

describe('analyticsMath', () => {
  it('computes KPIs and rates accurately', () => {
    const apps = [
      makeApp('1', 'Applied'),
      makeApp('2', 'Shortlisted', 'on_campus'),
      makeApp('3', 'Offered', 'on_campus'),
      makeApp('4', 'Rejected'),
    ];
    const kpis = computeAnalyticsKPIs(apps, new Date('2026-11-30T12:00:00Z'));
    expect(kpis.total).toBe(4);
    expect(kpis.onCampus).toBe(2);
    expect(kpis.offCampus).toBe(2);
    expect(kpis.shortlisted).toBe(2); // Shortlisted + Offered
    expect(kpis.offers).toBe(1);
    expect(kpis.rejected).toBe(1);
    expect(kpis.responseRatePct).toBe(75);
    expect(kpis.offerRatePct).toBe(25);
  });

  it('computes historical recruitment funnel using activity logs', () => {
    const apps = [makeApp('1', 'Rejected')];
    const logs = [
      { application_id: '1', new_value: 'Applied' },
      { application_id: '1', new_value: 'Shortlisted' },
      { application_id: '1', new_value: 'Interview Scheduled' },
      { application_id: '1', new_value: 'Rejected' },
    ];
    const funnel = computeHistoricalFunnel(apps, logs);
    expect(funnel.find((f) => f.stage === 'Applied')?.count).toBe(1);
    expect(funnel.find((f) => f.stage === 'Shortlisted')?.count).toBe(1);
    expect(funnel.find((f) => f.stage === 'Interview')?.count).toBe(1);
    expect(funnel.find((f) => f.stage === 'Offered')?.count).toBe(0);
  });
});
