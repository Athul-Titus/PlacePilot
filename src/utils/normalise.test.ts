import { describe, expect, it } from 'vitest';
import {
  findDuplicateApplications,
  normaliseCompanyName,
  normaliseJobUrl,
} from './normalise';
import type { ApplicationWithRelations } from '@/types/models';

const baseApp: ApplicationWithRelations = {
  id: 'app-1',
  user_id: 'u1',
  company_id: 'c1',
  campus_type: 'off_campus',
  job_title: 'Software Development Engineer Intern',
  job_id: 'REQ-101',
  job_url: 'https://amazon.jobs/en/jobs/101?utm_source=linkedin',
  normalised_job_url: 'https://amazon.jobs/en/jobs/101',
  application_source: 'LinkedIn',
  employment_type: 'Internship',
  location: 'Bengaluru',
  work_mode: 'on_site',
  salary_text: null,
  stipend_text: null,
  applied_date: '2026-11-01',
  registration_date: null,
  registration_deadline: null,
  application_deadline: null,
  placement_drive_date: null,
  follow_up_date: null,
  status: 'Applied',
  priority: 'high',
  recruiter_name: null,
  recruiter_email: null,
  recruiter_contact: null,
  confirmation_number: null,
  general_notes: null,
  is_favourite: false,
  archived_at: null,
  deleted_at: null,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  company: {
    id: 'c1',
    name: 'Amazon',
    normalised_name: 'amazon',
    website: null,
    industry: null,
    headquarters: null,
  },
};

describe('normalise & duplicate detection', () => {
  it('normalises company names and strips tracking params from URLs', () => {
    expect(normaliseCompanyName('  Razorpay, Inc.  ')).toBe('razorpay inc');
    expect(normaliseJobUrl('https://Amazon.jobs/en/jobs/101/?utm_source=linkedin&ref=abc')).toBe(
      'https://amazon.jobs/en/jobs/101',
    );
  });

  it('detects duplicate by company + job ID', () => {
    const matches = findDuplicateApplications(
      { companyName: 'Amazon', jobTitle: 'SDE Intern', jobId: 'req-101' },
      [baseApp],
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].reason).toBe('same_company_job_id');
  });

  it('detects duplicate by normalised job URL', () => {
    const matches = findDuplicateApplications(
      {
        companyName: 'Amazon',
        jobTitle: 'Backend Intern',
        jobUrl: 'https://amazon.jobs/en/jobs/101?utm_medium=email',
      },
      [baseApp],
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].reason).toBe('same_job_url');
  });

  it('allows distinct roles at the same company without false positive', () => {
    const matches = findDuplicateApplications(
      {
        companyName: 'Amazon',
        jobTitle: 'Data Science Intern',
        jobId: 'REQ-202',
        jobUrl: 'https://amazon.jobs/en/jobs/202',
      },
      [baseApp],
    );
    expect(matches).toHaveLength(0);
  });
});
