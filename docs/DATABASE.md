# PlacePilot — Database Architecture (PostgreSQL + Supabase)

## 1. Design Principles

- **Primary Keys:** UUID (`gen_random_uuid()`) on all domain tables.
- **Ownership:** Every user-owned table has `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`.
- **Timestamps:** `timestamptz` everywhere, with `updated_at` maintained by a shared `set_updated_at()` trigger.
- **Cross-User Isolation:** Composite/explicit ownership checks and RLS policies enforce `auth.uid() = user_id AND public.is_authorised_user()` on all operations.
- **No Conflicting Duplication:** `applications` is the canonical source for `job_title`, `job_id`, `location`, `employment_type`, `job_url`. `job_descriptions` holds JD-specific content (`full_description`, `required_skills`, etc.) with a `UNIQUE (application_id)` constraint. `preparation_plans` also enforces `UNIQUE (application_id)`.

---

## 2. Tables & Relationships

### Core Auth & Settings
1. **`profiles`**: `id` (PK, FK `auth.users.id`), `full_name`, `avatar_url`, `created_at`, `updated_at`.
2. **`authorised_users`**: `id` (PK), `email` (unique, lowercase), `user_id` (nullable FK `auth.users.id`), `is_active` (`boolean default true`), `notes`, `created_at`. Read-only for authenticated users checking their own status; no client write policies.
3. **`user_settings`**: `user_id` (PK, FK `auth.users.id`), `theme` (`dark`|`light`|`system`), `timezone` (`Asia/Kolkata`), `date_format`, `default_resume_version_id` (FK `resume_versions.id` `ON DELETE SET NULL`), `default_application_status`, `default_application_source`, `default_campus_type`, `view_preferences` (`jsonb`), `reminder_preferences` (`jsonb`), `created_at`, `updated_at`.

### Companies & Applications
4. **`companies`**: `id`, `user_id`, `name`, `normalised_name`, `website`, `industry`, `headquarters`, `general_description`, `created_at`, `updated_at`. Unique `(user_id, normalised_name)`.
5. **`applications`**: `id`, `user_id`, `company_id` (FK `companies.id`), `campus_type` (`on_campus`|`off_campus`), `job_title`, `job_id`, `job_url`, `normalised_job_url`, `application_source`, `employment_type`, `location`, `work_mode` (`on_site`|`hybrid`|`remote`), `salary_text`, `stipend_text`, `applied_date`, `registration_date`, `registration_deadline`, `application_deadline`, `placement_drive_date`, `follow_up_date`, `status` (17 allowed values), `priority` (`low`|`medium`|`high`|`urgent`), `recruiter_name`, `recruiter_email`, `recruiter_contact`, `confirmation_number`, `general_notes`, `is_favourite`, `archived_at`, `deleted_at`, `created_at`, `updated_at`.
6. **`job_descriptions`**: `id`, `user_id`, `application_id` (unique FK `applications.id` `ON DELETE CASCADE`), `full_description`, `required_skills`, `preferred_skills`, `responsibilities`, `qualifications`, `eligibility`, `experience_requirement`, `graduation_batch`, `created_at`, `updated_at`.
7. **`company_research`**: `id`, `user_id`, `application_id` (unique FK `applications.id` `ON DELETE CASCADE`), `research_content`, `products_services`, `company_culture`, `company_values`, `competitors`, `recent_developments`, `reasons_for_applying`, `interviewer_questions`, `research_links` (`jsonb`), `created_at`, `updated_at`.

### Recruitment Process & Communications
8. **`selection_rounds`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `round_name`, `description`, `display_order`, `scheduled_at`, `timezone`, `duration_minutes`, `venue`, `meeting_url`, `instructions`, `eligibility`, `preparation_topics`, `notes`, `status` (10 allowed values), `result`, `questions_asked`, `personal_experience`, `completed_at`, `created_at`, `updated_at`.
9. **`communications`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `title`, `communication_type`, `sender`, `received_at`, `source`, `content`, `is_pinned`, `created_at`, `updated_at`.

### Preparation & Tasks
10. **`preparation_plans`**: `id`, `user_id`, `application_id` (unique FK `applications.id` `ON DELETE CASCADE`), `plan_content`, `preparation_notes`, `created_at`, `updated_at`.
11. **`tasks`**: `id`, `user_id`, `application_id` (nullable FK `applications.id` `ON DELETE CASCADE`), `round_id` (nullable FK `selection_rounds.id` `ON DELETE SET NULL`), `title`, `description`, `category`, `priority`, `status` (`not_started`|`in_progress`|`completed`|`cancelled`), `start_date`, `due_date`, `estimated_minutes`, `notes`, `display_order`, `completed_at`, `archived_at`, `created_at`, `updated_at`.

### Resume Vault & Immutability
12. **`resumes`**: `id`, `user_id`, `title`, `category`, `target_role`, `description`, `archived_at`, `created_at`, `updated_at`.
13. **`resume_versions`**: `id`, `user_id`, `resume_id` (FK `resumes.id` `ON DELETE RESTRICT`), `version_label`, `file_name`, `storage_path` (unique), `mime_type`, `file_size`, `description`, `created_at`, `archived_at`.
14. **`application_resumes`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `resume_version_id` (FK `resume_versions.id` `ON DELETE RESTRICT`), `purpose` (`submitted`|`interview`|`reference`), `is_submitted`, `submitted_at`, `notes`, `created_at`.
    - `ON DELETE RESTRICT` on `resume_version_id` guarantees that submitted resume versions cannot be hard-deleted while referenced by any application.

### Resources, Experiences, Attachments, Timeline, Calendar & Reminders
15. **`attachments`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `job_description_id` (nullable FK `job_descriptions.id` `ON DELETE CASCADE`), `communication_id` (nullable FK `communications.id` `ON DELETE CASCADE`), `round_id` (nullable FK `selection_rounds.id` `ON DELETE CASCADE`), `file_name`, `storage_path`, `mime_type`, `file_size`, `created_at`.
16. **`resources`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `title`, `resource_type`, `category`, `description`, `url`, `attachment_id` (nullable FK `attachments.id` `ON DELETE SET NULL`), `is_pinned`, `created_at`, `updated_at`.
17. **`interview_experiences`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `round_id` (nullable FK `selection_rounds.id` `ON DELETE SET NULL`), `interview_date`, `interview_type`, `duration_minutes`, `difficulty`, `questions_asked`, `answers_given`, `unanswered_questions`, `coding_questions`, `technical_concepts`, `strengths`, `weaknesses`, `improvement_notes`, `feedback`, `rating`, `additional_notes`, `created_at`, `updated_at`.
18. **`activity_logs`**: `id`, `user_id`, `application_id` (FK `applications.id` `ON DELETE CASCADE`), `event_type`, `description`, `previous_value`, `new_value`, `metadata` (`jsonb`), `created_at`.
19. **`calendar_events`**: `id`, `user_id`, `application_id` (nullable FK `applications.id` `ON DELETE CASCADE`), `title`, `description`, `event_type`, `start_at`, `end_at`, `timezone`, `created_at`, `updated_at`.
20. **`reminders`**: `id`, `user_id`, `application_id` (nullable FK `applications.id` `ON DELETE CASCADE`), `source_type`, `source_id`, `reminder_type`, `title`, `description`, `scheduled_at`, `is_read`, `read_at`, `created_at`. Unique `(user_id, source_type, source_id, reminder_type, scheduled_at)` to prevent duplicate reminders.

---

## 3. Indexing Strategy

- Ownership & active filtering: `(user_id, deleted_at, archived_at, campus_type, status)` on `applications`.
- Duplicate detection: `(user_id, company_id, job_id)` and `(user_id, normalised_job_url)` on `applications`; `(user_id, normalised_name)` on `companies`.
- Dates & scheduling: `(user_id, applied_date DESC)`, `(user_id, follow_up_date)`, `(user_id, scheduled_at)` on `selection_rounds`, `(user_id, due_date)` on `tasks`, `(user_id, scheduled_at, is_read)` on `reminders`.
- Full-text / pattern search: `pg_trgm` GIN indexes on `companies.name`, `applications.job_title`, `job_descriptions.full_description`, `communications.content`.

---

## 4. Derived Metrics Rules

- **Preparation Progress %:** `ROUND(COUNT(*) FILTER (WHERE status = 'completed') * 100.0 / NULLIF(COUNT(*) FILTER (WHERE status != 'cancelled' AND archived_at IS NULL), 0))`. Returns `NULL` when no active tasks exist (rendered as an empty state, never `0%` misleadingly).
- **Next Scheduled Round:** Earliest `selection_rounds` row for the application where `scheduled_at >= now()` and `status NOT IN ('completed', 'cleared', 'failed', 'skipped', 'cancelled')`.
- **Historical Recruitment Funnel:** Derived by combining `applications.status` and `activity_logs` (`new_value`) so an application that reached `Shortlisted` -> `Interview Scheduled` -> `Rejected` counts in Applied, Shortlisted, and Interview stages historically.
