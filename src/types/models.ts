import type {
  ApplicationStatus,
  CampusType,
  Priority,
  RoundStatus,
  TaskStatus,
  WorkMode,
} from './domain';

export interface Company {
  id: string;
  user_id: string;
  name: string;
  normalised_name: string;
  website: string | null;
  industry: string | null;
  headquarters: string | null;
  general_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  user_id: string;
  company_id: string;
  campus_type: CampusType;
  job_title: string;
  job_id: string | null;
  job_url: string | null;
  normalised_job_url: string | null;
  application_source: string | null;
  employment_type: string | null;
  location: string | null;
  work_mode: WorkMode | null;
  salary_text: string | null;
  stipend_text: string | null;
  applied_date: string | null;
  registration_date: string | null;
  registration_deadline: string | null;
  application_deadline: string | null;
  placement_drive_date: string | null;
  follow_up_date: string | null;
  status: ApplicationStatus;
  priority: Priority;
  recruiter_name: string | null;
  recruiter_email: string | null;
  recruiter_contact: string | null;
  confirmation_number: string | null;
  general_notes: string | null;
  is_favourite: boolean;
  archived_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SelectionRoundSummary {
  id: string;
  round_name: string;
  status: RoundStatus;
  scheduled_at: string | null;
  display_order: number;
}

export interface TaskSummary {
  id: string;
  status: TaskStatus;
  archived_at: string | null;
}

export interface ApplicationWithRelations extends Application {
  company: Pick<Company, 'id' | 'name' | 'normalised_name' | 'website' | 'industry' | 'headquarters'>;
  selection_rounds?: SelectionRoundSummary[];
  tasks?: TaskSummary[];
}

export interface ActivityLog {
  id: string;
  user_id: string;
  application_id: string;
  event_type: string;
  description: string;
  previous_value: string | null;
  new_value: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DuplicateMatch {
  id: string;
  company_name: string;
  job_title: string;
  job_id: string | null;
  job_url: string | null;
  status: ApplicationStatus;
  applied_date: string | null;
  reason: 'same_company_job_id' | 'same_job_url' | 'similar_company_role';
}
