import Papa from 'papaparse';
import { APPLICATION_STATUSES, CAMPUS_TYPES, PRIORITIES, type ApplicationStatus, type CampusType, type Priority } from '@/types/domain';
import type { ApplicationWithRelations } from '@/types/models';

export const CSV_TEMPLATE_HEADERS = [
  'company_name',
  'job_role',
  'campus_type',
  'applied_date',
  'status',
  'job_url',
  'job_id',
  'location',
  'employment_type',
  'priority',
  'notes',
  'job_description',
] as const;

export function escapeCsvFormula(value: string | null | undefined): string {
  const str = value ?? '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function buildApplicationsCsv(apps: ApplicationWithRelations[]): string {
  const rows = apps.map((a) => ({
    company_name: escapeCsvFormula(a.company?.name),
    job_role: escapeCsvFormula(a.job_title),
    campus_type: a.campus_type,
    applied_date: a.applied_date ?? '',
    status: a.status,
    job_url: escapeCsvFormula(a.job_url),
    job_id: escapeCsvFormula(a.job_id),
    location: escapeCsvFormula(a.location),
    employment_type: escapeCsvFormula(a.employment_type),
    priority: a.priority,
    notes: escapeCsvFormula(a.general_notes),
  }));
  return Papa.unparse(rows);
}

export function buildCsvTemplate(): string {
  return Papa.unparse({
    fields: [...CSV_TEMPLATE_HEADERS],
    data: [
      [
        'Example Corp',
        'Software Engineer Intern',
        'off_campus',
        '2026-11-30',
        'Applied',
        'https://careers.example.com/123',
        'REQ-123',
        'Bengaluru',
        'Internship',
        'high',
        'Applied via careers page',
        'Full job description text...',
      ],
    ],
  });
}

export interface ParsedCsvApplicationRow {
  rowIndex: number;
  companyName: string;
  jobTitle: string;
  campusType: CampusType;
  appliedDate?: string;
  status: ApplicationStatus;
  jobUrl?: string;
  jobId?: string;
  location?: string;
  employmentType?: string;
  priority: Priority;
  notes?: string;
  jobDescription?: string;
}

export function validateCsvRow(
  raw: Record<string, string>,
  rowIndex: number,
  mapping: Record<string, string>,
): { valid: true; data: ParsedCsvApplicationRow } | { valid: false; error: string } {
  const get = (field: string) => (raw[mapping[field] ?? field] ?? '').trim();

  const companyName = get('company_name');
  const jobTitle = get('job_role');
  if (!companyName) return { valid: false, error: `Row ${rowIndex}: company_name is required` };
  if (!jobTitle) return { valid: false, error: `Row ${rowIndex}: job_role is required` };

  const rawCampus = get('campus_type').toLowerCase();
  const campusType: CampusType = (CAMPUS_TYPES as readonly string[]).includes(rawCampus)
    ? (rawCampus as CampusType)
    : 'off_campus';

  const rawStatus = get('status');
  const status: ApplicationStatus = (APPLICATION_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as ApplicationStatus)
    : 'Applied';

  const rawPriority = get('priority').toLowerCase();
  const priority: Priority = (PRIORITIES as readonly string[]).includes(rawPriority)
    ? (rawPriority as Priority)
    : 'medium';

  return {
    valid: true,
    data: {
      rowIndex,
      companyName,
      jobTitle,
      campusType,
      appliedDate: get('applied_date') || undefined,
      status,
      jobUrl: get('job_url') || undefined,
      jobId: get('job_id') || undefined,
      location: get('location') || undefined,
      employmentType: get('employment_type') || undefined,
      priority,
      notes: get('notes') || undefined,
      jobDescription: get('job_description') || undefined,
    },
  };
}
