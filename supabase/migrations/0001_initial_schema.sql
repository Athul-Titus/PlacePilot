-- PlacePilot: Initial Relational Schema (20 tables)
-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. authorised_users
CREATE TABLE public.authorised_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT authorised_users_email_lowercase CHECK (email = lower(email))
);

-- 3. companies
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  normalised_name text NOT NULL,
  website text,
  industry text,
  headquarters text,
  general_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT companies_user_normalised_name_uniq UNIQUE (user_id, normalised_name)
);

-- 4. applications
CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  campus_type text NOT NULL CHECK (campus_type IN ('on_campus', 'off_campus')),
  job_title text NOT NULL,
  job_id text,
  job_url text,
  normalised_job_url text,
  application_source text,
  employment_type text,
  location text,
  work_mode text CHECK (work_mode IS NULL OR work_mode IN ('on_site', 'hybrid', 'remote')),
  salary_text text,
  stipend_text text,
  applied_date date,
  registration_date date,
  registration_deadline timestamptz,
  application_deadline timestamptz,
  placement_drive_date timestamptz,
  follow_up_date date,
  status text NOT NULL DEFAULT 'Applied' CHECK (status IN (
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
    'Withdrawn'
  )),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  recruiter_name text,
  recruiter_email text,
  recruiter_contact text,
  confirmation_number text,
  general_notes text,
  is_favourite boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. job_descriptions (1 primary record per application)
CREATE TABLE public.job_descriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  full_description text NOT NULL DEFAULT '',
  required_skills text,
  preferred_skills text,
  responsibilities text,
  qualifications text,
  eligibility text,
  experience_requirement text,
  graduation_batch text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. company_research (1 primary record per application)
CREATE TABLE public.company_research (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  research_content text NOT NULL DEFAULT '',
  products_services text,
  company_culture text,
  company_values text,
  competitors text,
  recent_developments text,
  reasons_for_applying text,
  interviewer_questions text,
  research_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. selection_rounds
CREATE TABLE public.selection_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  round_name text NOT NULL,
  description text,
  display_order integer NOT NULL DEFAULT 0,
  scheduled_at timestamptz,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  duration_minutes integer,
  venue text,
  meeting_url text,
  instructions text,
  eligibility text,
  preparation_topics text,
  notes text,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN (
    'Pending',
    'Upcoming',
    'In Progress',
    'Completed',
    'Awaiting Result',
    'Cleared',
    'Failed',
    'Skipped',
    'Cancelled',
    'Rescheduled'
  )),
  result text,
  questions_asked text,
  personal_experience text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. communications
CREATE TABLE public.communications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  title text NOT NULL,
  communication_type text NOT NULL CHECK (communication_type IN (
    'TNP Announcement',
    'Registration Notice',
    'Shortlist Announcement',
    'Assessment Invitation',
    'Interview Invitation',
    'Result Announcement',
    'Recruiter Email',
    'WhatsApp Message',
    'General Communication'
  )),
  sender text,
  received_at timestamptz NOT NULL DEFAULT now(),
  source text,
  content text NOT NULL DEFAULT '',
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. preparation_plans (1 primary record per application)
CREATE TABLE public.preparation_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL UNIQUE REFERENCES public.applications(id) ON DELETE CASCADE,
  plan_content text NOT NULL DEFAULT '',
  preparation_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. tasks
CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.applications(id) ON DELETE CASCADE,
  round_id uuid REFERENCES public.selection_rounds(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'Other',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'cancelled')),
  start_date date,
  due_date timestamptz,
  estimated_minutes integer,
  notes text,
  display_order integer NOT NULL DEFAULT 0,
  completed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. resumes
CREATE TABLE public.resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Master Resume',
  target_role text,
  description text,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. resume_versions (immutable file versions)
CREATE TABLE public.resume_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id uuid NOT NULL REFERENCES public.resumes(id) ON DELETE RESTRICT,
  version_label text NOT NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size bigint NOT NULL CHECK (file_size > 0),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

-- 13. application_resumes
CREATE TABLE public.application_resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  resume_version_id uuid NOT NULL REFERENCES public.resume_versions(id) ON DELETE RESTRICT,
  purpose text NOT NULL DEFAULT 'submitted' CHECK (purpose IN ('submitted', 'interview', 'reference')),
  is_submitted boolean NOT NULL DEFAULT false,
  submitted_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 14. attachments
CREATE TABLE public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  job_description_id uuid REFERENCES public.job_descriptions(id) ON DELETE CASCADE,
  communication_id uuid REFERENCES public.communications(id) ON DELETE CASCADE,
  round_id uuid REFERENCES public.selection_rounds(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  file_size bigint NOT NULL CHECK (file_size > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 15. resources
CREATE TABLE public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  title text NOT NULL,
  resource_type text NOT NULL CHECK (resource_type IN (
    'Website link', 'PDF', 'DOCX', 'Image', 'Notes', 'Video link', 'Practice questions', 'Previous placement papers', 'Other'
  )),
  category text,
  description text,
  url text,
  attachment_id uuid REFERENCES public.attachments(id) ON DELETE SET NULL,
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 16. interview_experiences
CREATE TABLE public.interview_experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  round_id uuid REFERENCES public.selection_rounds(id) ON DELETE SET NULL,
  interview_date date,
  interview_type text,
  duration_minutes integer,
  difficulty text CHECK (difficulty IS NULL OR difficulty IN ('Easy', 'Medium', 'Hard', 'Very Hard')),
  questions_asked text,
  answers_given text,
  unanswered_questions text,
  coding_questions text,
  technical_concepts text,
  strengths text,
  weaknesses text,
  improvement_notes text,
  feedback text,
  rating integer CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  additional_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 17. activity_logs
CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  description text NOT NULL,
  previous_value text,
  new_value text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 18. calendar_events (manual events)
CREATE TABLE public.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.applications(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  event_type text NOT NULL DEFAULT 'Manual Event',
  start_at timestamptz NOT NULL,
  end_at timestamptz,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 19. reminders
CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.applications(id) ON DELETE CASCADE,
  source_type text NOT NULL,
  source_id uuid NOT NULL,
  reminder_type text NOT NULL,
  title text NOT NULL,
  description text,
  scheduled_at timestamptz NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reminders_dedup_uniq UNIQUE (user_id, source_type, source_id, reminder_type, scheduled_at)
);

-- 20. user_settings
CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light', 'system')),
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  date_format text NOT NULL DEFAULT 'dd MMM yyyy',
  default_resume_version_id uuid REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  default_application_status text NOT NULL DEFAULT 'Applied',
  default_application_source text,
  default_campus_type text NOT NULL DEFAULT 'off_campus' CHECK (default_campus_type IN ('on_campus', 'off_campus')),
  view_preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  reminder_preferences jsonb NOT NULL DEFAULT '{"intervals":["same_day","1_day","3_days"]}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_companies_user_name ON public.companies (user_id, name);
CREATE INDEX idx_companies_name_trgm ON public.companies USING gin (name gin_trgm_ops);

CREATE INDEX idx_applications_user_active ON public.applications (user_id, deleted_at, archived_at, campus_type, status);
CREATE INDEX idx_applications_user_applied ON public.applications (user_id, applied_date DESC);
CREATE INDEX idx_applications_user_followup ON public.applications (user_id, follow_up_date) WHERE follow_up_date IS NOT NULL;
CREATE INDEX idx_applications_dup_jobid ON public.applications (user_id, company_id, job_id) WHERE job_id IS NOT NULL;
CREATE INDEX idx_applications_dup_url ON public.applications (user_id, normalised_job_url) WHERE normalised_job_url IS NOT NULL;
CREATE INDEX idx_applications_title_trgm ON public.applications USING gin (job_title gin_trgm_ops);

CREATE INDEX idx_jd_desc_trgm ON public.job_descriptions USING gin (full_description gin_trgm_ops);
CREATE INDEX idx_rounds_app_order ON public.selection_rounds (application_id, display_order);
CREATE INDEX idx_rounds_user_sched ON public.selection_rounds (user_id, scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX idx_comms_app_received ON public.communications (application_id, received_at DESC);
CREATE INDEX idx_comms_content_trgm ON public.communications USING gin (content gin_trgm_ops);
CREATE INDEX idx_tasks_user_due ON public.tasks (user_id, status, due_date);
CREATE INDEX idx_tasks_app ON public.tasks (application_id, display_order);
CREATE INDEX idx_app_resumes_app ON public.application_resumes (application_id, created_at DESC);
CREATE INDEX idx_app_resumes_ver ON public.application_resumes (resume_version_id);
CREATE INDEX idx_activity_logs_app ON public.activity_logs (application_id, created_at DESC);
CREATE INDEX idx_calendar_events_user_start ON public.calendar_events (user_id, start_at);
CREATE INDEX idx_reminders_user_unread ON public.reminders (user_id, is_read, scheduled_at);

-- updated_at triggers
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_job_descriptions_updated_at BEFORE UPDATE ON public.job_descriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_company_research_updated_at BEFORE UPDATE ON public.company_research FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_selection_rounds_updated_at BEFORE UPDATE ON public.selection_rounds FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_communications_updated_at BEFORE UPDATE ON public.communications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_preparation_plans_updated_at BEFORE UPDATE ON public.preparation_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_resumes_updated_at BEFORE UPDATE ON public.resumes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_resources_updated_at BEFORE UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_interview_experiences_updated_at BEFORE UPDATE ON public.interview_experiences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_calendar_events_updated_at BEFORE UPDATE ON public.calendar_events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_user_settings_updated_at BEFORE UPDATE ON public.user_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
