# PlacePilot — Development Plan & Checklist

## Phase 1 — Project Planning (Current)
- [x] Review complete specification
- [x] Create `docs/PRD.md`
- [x] Create `docs/DESIGN_SYSTEM.md`
- [x] Create `docs/ARCHITECTURE.md`
- [x] Create `docs/DATABASE.md`
- [x] Create `docs/DEVELOPMENT_PLAN.md`
- [x] Create `docs/TESTING.md`
- [x] Create `docs/DEPLOYMENT.md`
- [x] User sign-off on Phase 1 documentation

## Phase 2 — Project Foundation
- [x] Initialise Vite + React + TypeScript (strict)
- [x] Configure Tailwind CSS, CSS design tokens (Dark/Light), Geist/Inter fonts
- [x] Configure shadcn/ui base components + Sonner
- [x] Configure React Router, TanStack Query, ThemeProvider
- [x] Build AppShell (collapsible sidebar, mobile drawer, topbar, breadcrumbs)
- [x] Configure ESLint, Prettier/formatting, Vitest
- [x] **Gate:** `tsc --noEmit`, `npm run lint`, `npm run build` pass

## Phase 3 — Supabase & Authentication
- [x] Create Supabase client (`src/lib/supabase.ts`) and `.env.example`
- [x] Write ordered SQL migrations (`supabase/migrations/0001_initial_schema.sql`, `0002_rls_and_functions.sql`, `0003_storage_buckets.sql`)
- [x] Write `supabase/seed.sql` template for `authorised_users`
- [x] Implement Google OAuth login, callback, sign-out, session persistence
- [x] Implement `AuthGuard` + `UnauthorisedPage`
- [x] **Gate:** Auth unit/component tests + `tsc` + `build` pass

## Phase 4 — Core Applications (Off-Campus & On-Campus)
- [x] Companies service & reusable company selector/creator
- [x] Quick Add Application modal with duplicate detection
- [x] Off-Campus TanStack Table (search, sort, filter, pagination, configurable columns, bulk actions)
- [x] Off-Campus dnd-kit Kanban board with atomic status + timeline RPC
- [x] On-Campus card grid + compact table + On-Campus creation modal + filters
- [x] Application Workspace shell (`/applications/:id`) with 10-tab navigation & Overview tab
- [x] Timeline tab (`activity_logs`) + manual timeline entry
- [x] **Gate:** Unit & component tests for duplicate detection, status transitions, table/Kanban

## Phase 5 — Job Descriptions & Company Research
- [x] Reusable TipTap RichTextEditor with DOMPurify, debounced autosave, fullscreen mode
- [x] Dedicated Job Description tab + structured fields + private JD attachments
- [x] Company Research tab + research links
- [x] **Gate:** Autosave race-condition & sanitization tests pass

## Phase 6 — Resume Vault
- [x] Resume collections & immutable `resume_versions` upload (PDF/DOCX to private `resumes` bucket)
- [x] PDF inline preview (signed URL) + download + default resume + archive/restore
- [x] Application-specific Resume tab (link from vault, upload company-specific, mark submitted, history)
- [x] Hard-delete protection for referenced versions
- [x] **Gate:** Immutability & storage-path tests pass

## Phase 7 — Recruitment Preparation
- [x] Custom Selection Rounds tab (CRUD, dnd-kit reorder, 10 statuses, fail/clear prompts)
- [x] TNP Messages / Communication tab (rich text, pin, search, attachments)
- [x] Preparation tab (progress bar, Plan editor, Tasks CRUD/reorder/round-link, Notes editor)
- [x] Resources tab (links + private file uploads)
- [x] Interview Experience tab (structured post-round entries)
- [x] **Gate:** Progress math & round ordering tests pass

## Phase 8 — Productivity (Dashboard, Calendar, Tasks, Reminders, Search)
- [x] Global Calendar (FullCalendar Month/Week/Day/Agenda + manual events + timezone)
- [x] Global Tasks page (Today, Upcoming, Overdue, All, Completed, By Company, By Priority)
- [x] In-app Reminders & Notifications panel (configurable intervals, deduplication, read/unread)
- [x] Global Search (`Ctrl+K` / `Cmd+K`) across all entities
- [x] Dashboard (KPIs, Upcoming Events, Today's Prep, Recent Apps, Active On-Campus, Follow-ups)
- [x] **Gate:** Calendar aggregation & search tests pass

## Phase 9 — Analytics, Archive/Trash, Import/Export, Backup/Restore, Settings
- [x] Analytics module (KPIs, Recharts charts, historical funnel, resume performance, filters)
- [x] Archive & Trash views (restore, safe permanent purge)
- [x] CSV Import wizard (template, mapping, validation, duplicate check, per-row errors)
- [x] CSV Export (formula-injection safe)
- [x] Full ZIP Backup & Restore (manifest, schema check, path safety, relationship preservation)
- [x] Settings module (Profile, Appearance, Preferences, Data Management, Security)
- [x] **Gate:** CSV formula-escape, ZIP path-traversal, and backup/restore round-trip tests pass

## Phase 10 — Testing & Refinement
- [x] Unit & component tests (24 tests across 12 files via Vitest + React Testing Library)
- [x] Playwright E2E suite (6/6 Desktop + Mobile tests passing via `npm run test:e2e`)
- [x] Accessibility & reduced-motion audit (`prefers-reduced-motion`, ARIA labels, colour+text status badges)
- [x] Performance check (route-level `React.lazy()` code splitting)
- [x] **Gate:** Full `tsc`, `lint`, `vitest`, `playwright`, `build` green

## Phase 11 — Deployment
- [x] `vercel.json` SPA rewrites & `README.md`
- [x] Deployment documentation (`docs/DEPLOYMENT.md`)
