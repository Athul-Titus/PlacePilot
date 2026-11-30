# PlacePilot — Product Requirements Document (PRD)

## 1. Product Overview

**PlacePilot** is a private, personal job application and campus placement management system built for a final-year engineering student applying to hundreds of companies across both college **On-Campus** (Training & Placement Cell) drives and **Off-Campus** external job applications.

- **Initial Mode:** Single-user private workspace restricted to an authorised Google account.
- **Future Extensibility:** All domain records are scoped by `user_id` (UUID) with PostgreSQL Row Level Security (RLS), allowing multi-user expansion without schema redesign.
- **Core Design Philosophy:**
  > **Off-Campus is optimised for application volume. On-Campus is optimised for preparation and recruitment progress.**

---

## 2. Explicit Non-Goals (Out of Scope for v1)

The following must **not** be implemented in this release:
- AI resume tailoring, AI resume generation, AI preparation plans/tasks, or AI chatbots.
- Automated job applications or automated job scraping.
- Gmail or WhatsApp live integrations (architecture remains extensible for future phases).
- Subscription plans, payment gateways, public social features, or multi-user collaboration.

All company details, job descriptions, recruitment rounds, communications, and preparation plans/tasks are entered manually by the user.

---

## 3. Core Modules & Functional Requirements

### 3.1 Authentication & Access Control
- Supabase Auth with **Google OAuth** sign-in and sign-out.
- Persistent authenticated sessions with automatic redirect to `/login` when unauthenticated.
- Authorised-user gating via `authorised_users` table enforced at the **PostgreSQL RLS and Storage layers** (never frontend-only).
- Clear **Unauthorised Access** screen if an unapproved Google account signs in.

### 3.2 Navigation & Global Controls
- **Primary Sidebar:** Dashboard, On-Campus, Off-Campus, Resume Vault, Calendar, Tasks, Analytics, Settings.
- **Global Controls:** Global Search (`Ctrl+K` / `Cmd+K`), Quick Add Application modal, In-app Notifications/Reminders popover, Theme Switcher (Dark default / Light / System), User Profile Menu, Collapsible Sidebar (drawer on mobile).

### 3.3 Dashboard
- **Dynamic KPI Cards:** Total, On-Campus, Off-Campus, Active, Shortlisted, Upcoming Assessments, Upcoming Interviews, Rejected, Awaiting Response, Offers Received. Clicking any card navigates to the corresponding filtered view.
- **Upcoming Events:** Aptitude tests, coding assessments, technical/HR interviews, application/registration deadlines, follow-up dates, and task deadlines with remaining days and overdue/soon highlights.
- **Today's Preparation:** Tasks due today, overdue tasks, and upcoming tasks with company/round context and direct completion checkboxes.
- **Recent Applications:** Recently added/updated applications with inline quick status updates.
- **Active On-Campus Preparation:** Cards showing current round, next round date, preparation progress %, remaining tasks, and workspace link.
- **Follow-Up Reminders:** Applications whose manually configured follow-up date has arrived (never auto-marked as rejected).

### 3.4 Off-Campus Application Management
- **Views:** Table view (default, TanStack Table) and Kanban board view (dnd-kit), with persisted view preference.
- **Table Capabilities:** Configurable columns, search, multi-column sorting, pagination, filters (date range, status, priority, job role, employment type, source, resume), inline status updates, bulk status updates, bulk archive, bulk CSV export, favourites, archive/restore.
- **Kanban Board:** Columns for `Saved`, `Applied`, `Assessment`, `Shortlisted`, `Interview`, `Offered`, `Rejected`, `No Response`. Drag-and-drop updates database status atomically and writes an `activity_logs` timeline entry.
- **Quick Add Application:** Global modal enabling 15–30 second entry (Company, Job Role, Campus Type, URL, Job ID, Applied Date, Status, Submitted Resume with default preselected, Full Job Description).
- **Duplicate Detection:** Non-blocking warning when matching (1) same company + job ID, (2) same normalised job URL, or (3) potentially matching company + role. Users can review the existing record or intentionally proceed.

### 3.5 On-Campus Application Management
- **Views:** Company/application cards (default) and compact table view.
- **Card Details:** Company, role, salary/CTC or stipend, overall status, current round, next round date & remaining days, preparation progress %, completed/remaining tasks, priority, favourite toggle, quick status update.
- **Filters:** Active, Upcoming, Shortlisted, Assessment Scheduled, Interview Scheduled, Selected, Offered, Rejected, Archived, Preparation Incomplete, Upcoming Deadline.
- **Creation Fields:** Company, role, optional Job ID, CTC/stipend, employment type, location, registration date/deadline, drive date, applied date, eligibility, JD, status, priority, registration URL, placement coordinator info, submitted resume.

### 3.6 Individual Application Workspace (`/applications/:id`)
Each application is independent (supporting multiple roles at the same company) and includes:
- **Header:** Company, role, On-Campus/Off-Campus badge, status selector, priority, applied date, next event, favourite, edit, archive, delete.
- **10 Workspace Tabs:**
  1. **Overview:** Core fields, recruiter contact, confirmation number, current/next round, general notes.
  2. **Job Description:** Dedicated TipTap rich text editor with formatting, expandable/full-screen mode, debounced autosave, save status indicator, copy full JD, last updated timestamp, optional structured fields (skills, responsibilities, qualifications, eligibility, batch), and private attachments (PDF, DOCX, PNG, JPG).
  3. **Company Research:** Structured fields + rich text for overview, industry, HQ, website, career page, products, culture, values, competitors, recent developments, reasons for applying, questions for interviewer, research links.
  4. **Selection Rounds:** Unlimited custom rounds with drag-and-drop/manual reordering, full schedule/venue/meeting link/instructions/topics/notes/result/questions/experience/attachments, and 10 round statuses. Failing a round prompts (never forces) updating overall status to Rejected; clearing final round never auto-creates an offer.
  5. **TNP Messages / Communication:** Unlimited rich text entries (labelled *TNP Messages* for On-Campus, *Communication* for Off-Campus) with type, sender, date/time, source, pinning, search, copy, and attachments.
  6. **Preparation:** Live progress bar (`completed / active tasks`), manual Preparation Plan rich text editor, Task checklist (linked optionally to rounds, categories, priorities, due dates, overdue flags), and separate Preparation Notes rich text editor.
  7. **Resume:** Select from Resume Vault or upload company-specific version, mark as Submitted with date, mark version intended for interview, preview/download, view immutable submission history.
  8. **Resources:** Links, PDFs, DOCX, images, notes, videos, practice questions, previous papers with search, filter, pin, preview/download.
  9. **Interview Experience:** Multiple entries linked to rounds, capturing difficulty, questions asked, answers given, unanswered questions, coding questions, concepts, strengths/weaknesses, improvements, feedback, rating.
  10. **Timeline:** Vertical chronological `activity_logs` combining automatic system events (status changes, round changes, resume submissions, archive/restore) and manual timeline entries.

### 3.7 Resume Vault
- Central collection of logical resumes (`Master Resume`, `AI Engineer`, etc.) and immutable `resume_versions` (PDF, DOCX).
- Private Storage with short-lived signed URLs for PDF preview and download.
- Default resume selection, archiving/restoring, version creation.
- **Immutability Guarantee:** Updating a master resume creates a new `resume_versions` row and unique storage path; previously submitted applications retain their exact submitted version. Hard deletion of versions referenced by `application_resumes` is blocked.
- **Resume Analytics:** Applications using version, shortlisted, interviews, rejected, offers, awaiting response, and clearly defined shortlist/offer rates.

### 3.8 Global Calendar, Tasks, Reminders & Search
- **Calendar:** FullCalendar with Monthly, Weekly, Daily, and Upcoming Agenda views; aggregates round dates, assessment/interview dates, deadlines, task due dates, follow-up dates, and manual `calendar_events`. Default timezone `Asia/Kolkata` (configurable in Settings).
- **Tasks:** Global view across Today, Upcoming, Overdue, All, Completed, By Company, By Priority; edits sync with the application's Preparation tab.
- **Reminders:** In-app notification panel for upcoming rounds, interviews, assessments, deadlines, follow-ups, and overdue tasks with configurable intervals (same day, 1d, 3d, 7d), read/unread state, and deduplication.
- **Global Search (`Ctrl+K` / `Cmd+K`):** Debounced search across companies, roles, job IDs, JDs, research, communications, prep notes, tasks, resumes, and resources, grouped by category with direct deep-links.

### 3.9 Analytics
- Real-time KPIs (counts + response/shortlist/interview/offer rates with explicit denominators).
- Recharts visualizations: applications over time, weekly/monthly activity, by status, On-Campus vs Off-Campus, by role, by employment type, by source, **historical recruitment funnel** (based on stages reached historically, not just current status), resume version performance, preparation completion progress.
- Filters: date range, campus type, role, employment type, source, resume version.

### 3.10 Archive, Trash, Import/Export, Backup & Restore, Settings
- **Archive:** Independent `archived_at` flag; hidden from default views, filterable, restorable.
- **Trash:** Soft delete (`deleted_at`); view, restore, permanently delete, or empty trash with confirmation and shared-resume protection.
- **CSV Import:** Template download, upload, column mapping, preview, row-level validation, duplicate detection, non-atomic per-row error reporting, summary.
- **CSV Export:** Export all, On-Campus, Off-Campus, filtered, or selected rows with formula-injection neutralization.
- **Full ZIP Backup & Restore:** Structured JSON + manifest/schema version + private files from Storage (never secrets/tokens). Restore validates paths/schema, previews, handles duplicates, preserves relationships, and reports per-item results.
- **Settings:** Profile, Appearance (theme, default views, sidebar), Application Preferences (default resume, status, source, campus type, timezone, date format, table columns, reminder intervals), Data Management, Account Security info.

---

## 4. Acceptance Criteria Summary

All 9 real-world scenarios from Specification Section 36 must pass:
1. Record external application via Quick Add and inspect in Off-Campus + Workspace.
2. End-to-end On-Campus placement management (rounds, TNP message, prep plan/tasks, calendar/dashboard, interview experience).
3. Immutable submitted resume history across master resume version updates.
4. Multiple independent applications at the same company.
5. Rejection, analytics/timeline update, archive/restore, soft-delete/recover.
6. Full ZIP backup and relationship-preserving restore.
7. Mobile-responsive workflows.
8. Strict unauthorised-user rejection at DB and Storage layers.
9. Full cross-session / cross-device persistence in Supabase.

---

## 5. Recorded Assumptions

1. **Single-user bootstrap:** The first authorised user is seeded into `authorised_users` via SQL during Supabase setup (`docs/DEPLOYMENT.md`).
2. **Rich text storage format:** TipTap HTML (sanitised via DOMPurify before render and persistence) is stored as `text` alongside optional plain-text extraction for full-text search.
3. **DOCX preview:** PDFs render inline via signed URLs; DOCX files are downloadable and optionally previewed via metadata/filename.
4. **In-app reminders:** Generated and evaluated client/DB-side for active sessions; no background push/email daemon is promised in v1.
