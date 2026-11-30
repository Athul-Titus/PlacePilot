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
- [ ] User sign-off on Phase 1 documentation

## Phase 2 — Project Foundation
- [ ] Initialise Vite + React + TypeScript (strict)
- [ ] Configure Tailwind CSS, CSS design tokens (Dark/Light), Geist/Inter fonts
- [ ] Configure shadcn/ui base components + Sonner
- [ ] Configure React Router, TanStack Query, ThemeProvider
- [ ] Build AppShell (collapsible sidebar, mobile drawer, topbar, breadcrumbs)
- [ ] Configure ESLint, Prettier/formatting, Vitest
- [ ] **Gate:** `tsc --noEmit`, `npm run lint`, `npm run build` pass

## Phase 3 — Supabase & Authentication
- [ ] Create Supabase client (`src/lib/supabase.ts`) and `.env.example`
- [ ] Write ordered SQL migrations (`supabase/migrations/0001_initial_schema.sql`, `0002_rls_and_functions.sql`, `0003_storage_buckets.sql`)
- [ ] Write `supabase/seed.sql` template for `authorised_users`
- [ ] Implement Google OAuth login, callback, sign-out, session persistence
- [ ] Implement `AuthGuard` + `UnauthorisedPage`
- [ ] **Gate:** Auth unit/component tests + `tsc` + `build` pass

## Phase 4 — Core Applications (Off-Campus & On-Campus)
- [ ] Companies service & reusable company selector/creator
- [ ] Quick Add Application modal with duplicate detection
- [ ] Off-Campus TanStack Table (search, sort, filter, pagination, configurable columns, bulk actions)
- [ ] Off-Campus dnd-kit Kanban board with atomic status + timeline RPC
- [ ] On-Campus card grid + compact table + On-Campus creation modal + filters
- [ ] Application Workspace shell (`/applications/:id`) with 10-tab navigation & Overview tab
- [ ] Timeline tab (`activity_logs`) + manual timeline entry
- [ ] **Gate:** Unit & component tests for duplicate detection, status transitions, table/Kanban

## Phase 5 — Job Descriptions & Company Research
- [ ] Reusable TipTap RichTextEditor with DOMPurify, debounced autosave, fullscreen mode
- [ ] Dedicated Job Description tab + structured fields + private JD attachments
- [ ] Company Research tab + research links
- [ ] **Gate:** Autosave race-condition & sanitization tests pass

## Phase 6 — Resume Vault
- [ ] Resume collections & immutable `resume_versions` upload (PDF/DOCX to private `resumes` bucket)
- [ ] PDF inline preview (signed URL) + download + default resume + archive/restore
- [ ] Application-specific Resume tab (link from vault, upload company-specific, mark submitted, history)
- [ ] Hard-delete protection for referenced versions
- [ ] **Gate:** Immutability & storage-path tests pass

## Phase 7 — Recruitment Preparation
- [ ] Custom Selection Rounds tab (CRUD, dnd-kit reorder, 10 statuses, fail/clear prompts)
- [ ] TNP Messages / Communication tab (rich text, pin, search, attachments)
- [ ] Preparation tab (progress bar, Plan editor, Tasks CRUD/reorder/round-link, Notes editor)
- [ ] Resources tab (links + private file uploads)
- [ ] Interview Experience tab (structured post-round entries)
- [ ] **Gate:** Progress math & round ordering tests pass

## Phase 8 — Productivity (Dashboard, Calendar, Tasks, Reminders, Search)
- [ ] Global Calendar (FullCalendar Month/Week/Day/Agenda + manual events + timezone)
- [ ] Global Tasks page (Today, Upcoming, Overdue, All, Completed, By Company, By Priority)
- [ ] In-app Reminders & Notifications panel (configurable intervals, deduplication, read/unread)
- [ ] Global Search (`Ctrl+K` / `Cmd+K`) across all entities
- [ ] Dashboard (KPIs, Upcoming Events, Today's Prep, Recent Apps, Active On-Campus, Follow-ups)
- [ ] **Gate:** Calendar aggregation & search tests pass

## Phase 9 — Analytics, Archive/Trash, Import/Export, Backup/Restore, Settings
- [ ] Analytics module (KPIs, Recharts charts, historical funnel, resume performance, filters)
- [ ] Archive & Trash views (restore, safe permanent purge)
- [ ] CSV Import wizard (template, mapping, validation, duplicate check, per-row errors)
- [ ] CSV Export (formula-injection safe)
- [ ] Full ZIP Backup & Restore (manifest, schema check, path safety, relationship preservation)
- [ ] Settings module (Profile, Appearance, Preferences, Data Management, Security)
- [ ] **Gate:** CSV formula-escape, ZIP path-traversal, and backup/restore round-trip tests pass

## Phase 10 — Testing & Refinement
- [ ] Playwright E2E suite (core flows + mobile viewport)
- [ ] Accessibility & reduced-motion audit
- [ ] Performance check (lazy routes, PDF lazy-load, pagination)
- [ ] **Gate:** Full `tsc`, `lint`, `vitest`, `playwright`, `build` green

## Phase 11 — Deployment
- [ ] `vercel.json` SPA rewrites & `README.md`
- [ ] Final deployment verification checklist
