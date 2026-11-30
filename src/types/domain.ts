export const APPLICATION_STATUSES = [
  'Saved / Not Applied',
  'Applied',
  'Application Under Review',
  'Assessment Scheduled',
  'Assessment Completed',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'In Progress',
  'On Hold',
  'Selected',
  'Offered',
  'Offer Accepted',
  'Offer Declined',
  'Rejected',
  'No Response',
  'Withdrawn',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const ROUND_STATUSES = [
  'Pending',
  'Upcoming',
  'In Progress',
  'Completed',
  'Awaiting Result',
  'Cleared',
  'Failed',
  'Skipped',
  'Cancelled',
  'Rescheduled',
] as const;

export type RoundStatus = (typeof ROUND_STATUSES)[number];

export const CAMPUS_TYPES = ['on_campus', 'off_campus'] as const;
export type CampusType = (typeof CAMPUS_TYPES)[number];

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const WORK_MODES = ['on_site', 'hybrid', 'remote'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const TASK_STATUSES = ['not_started', 'in_progress', 'completed', 'cancelled'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type ThemePreference = 'dark' | 'light' | 'system';
