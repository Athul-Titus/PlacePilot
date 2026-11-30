# PlacePilot — System Architecture

## 1. Technology Stack & Compatibility

- **Frontend:** React 18+, TypeScript (strict mode), Vite, Tailwind CSS, shadcn/ui (Radix primitives), React Router v6/v7, Lucide React.
- **State & Data:** TanStack Query v5 (server state, caching, optimistic updates), TanStack Table v8 (virtualized/paginated Off-Campus table), React Hook Form + Zod (validation).
- **Rich Features:** TipTap v2 + DOMPurify (sanitised rich text), Recharts (analytics), FullCalendar v6 (Month/Week/Day/Agenda), `@dnd-kit/core` + `@dnd-kit/sortable` (Kanban + round/task reordering), `date-fns` + `date-fns-tz` (timezone handling, default `Asia/Kolkata`), Sonner (toasts), `papaparse` (CSV), `jszip` (backup/restore).
- **Backend:** Supabase (PostgreSQL, Auth with Google OAuth, Private Storage, Row Level Security, PostgreSQL RPC functions).
- **Testing:** Vitest, React Testing Library, Playwright.
- **Deployment:** Vercel (SPA with `vercel.json` rewrites) + GitHub.

---

## 2. Source Code Structure

```
c:\PlacePilot\
├── docs/                        # Project documentation (PRD, Design, Arch, DB, Plan, Testing, Deployment)
├── public/                      # Static assets & favicon
├── src/
│   ├── app/                     # Router, QueryClientProvider, ThemeProvider, AuthProvider, AppShell
│   ├── components/
│   │   ├── ui/                  # shadcn/ui primitives
│   │   ├── layout/              # Sidebar, Topbar, MobileDrawer, PageHeader
│   │   ├── common/              # StatusBadge, ConfirmDialog, EmptyState, Skeletons, FileDropzone
│   │   └── forms/               # RichTextEditor (TipTap), DateTimePicker, FormField wrappers
│   ├── features/
│   │   ├── auth/                # LoginPage, UnauthorisedPage, AuthCallback, AuthGuard
│   │   ├── dashboard/           # KPIs, UpcomingEvents, TodaysPrep, RecentApps, ActiveOnCampus, FollowUps
│   │   ├── applications/        # Workspace shell, OverviewTab, DuplicateDetector, QuickAddModal
│   │   ├── on-campus/           # Card grid, compact table, On-Campus creation modal, filters
│   │   ├── off-campus/          # TanStack Table, dnd-kit Kanban, bulk actions, column config
│   │   ├── job-descriptions/    # Dedicated JD tab, autosave editor, structured fields, attachments
│   │   ├── company-research/    # Company research tab & links
│   │   ├── selection-rounds/    # Custom rounds list, reorder, round detail drawer/modal
│   │   ├── communications/      # TNP Messages / Communication entries & search
│   │   ├── preparation/         # Prep overview, Plan editor, Tasks list, Prep notes editor
│   │   ├── resumes/             # Resume Vault, version history, PDF preview, app-resume linker
│   │   ├── resources/           # Application resources & file previews
│   │   ├── interview-experiences/ # Post-round interview reflection entries
│   │   ├── timeline/            # Vertical activity_logs viewer + manual entry
│   │   ├── calendar/            # FullCalendar unified view + manual event modal
│   │   ├── tasks/               # Global Tasks views (Today, Upcoming, Overdue, Company, Priority)
│   │   ├── reminders/           # In-app notification panel & reminder generator/sync
│   │   ├── analytics/           # KPIs, Recharts charts, historical funnel, filters
│   │   ├── search/              # Global Ctrl+K command palette
│   │   ├── import-export/       # CSV import wizard, CSV export, ZIP backup & restore
│   │   └── settings/            # Profile, Appearance, Preferences, Data Management, Security
│   ├── hooks/                   # Shared hooks (useDebounce, useAutosave, useTimezone, etc.)
│   ├── lib/                     # supabase.ts, queryClient.ts, sanitize.ts, csv.ts, zipBackup.ts
│   ├── services/                # Typed Supabase data-access functions per domain
│   ├── types/                   # Database types, domain enums, Zod schemas
│   └── utils/                   # Date formatting, URL normalisation, duplicate matching, progress math
├── supabase/
│   ├── migrations/              # Ordered SQL migrations (schema, RLS, functions, storage)
│   └── seed.sql                 # Template for initial authorised user setup
├── tests/                       # Unit, component, and Playwright E2E tests
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
└── README.md
```

---

## 3. Data Flow & State Management

1. **Server State (TanStack Query):** All persisted data flows through `src/services/*.ts` -> Supabase JS client -> PostgreSQL/Storage. Query keys are structured hierarchically (e.g., `['applications', 'list', filters]`, `['application', id]`, `['resumes', 'vault']`).
2. **Local UI State:** Only non-sensitive UI preferences (theme, sidebar collapsed state, Off-Campus table vs Kanban preference, visible table columns) are cached locally in `localStorage` and synced with `user_settings` when authenticated.
3. **Atomic Operations via PostgreSQL RPCs:**
   - `change_application_status(p_application_id, p_new_status, p_note)`: Updates `applications.status` and inserts an `activity_logs` row in one transaction.
   - `soft_delete_application(p_application_id)` / `restore_application(p_application_id)`: Sets/clears `deleted_at` and logs timeline event.
   - `purge_application(p_application_id)`: Safely deletes application-owned records and returns non-shared attachment storage paths for cleanup while preserving shared `resume_versions`.

---

## 4. Security Architecture

1. **Authentication & Authorisation:**
   - Google OAuth via Supabase Auth.
   - `public.authorised_users` stores allowed email addresses/user IDs. RLS on `authorised_users` prevents users from inserting/updating/deleting rows themselves.
   - Helper function `public.is_authorised_user()` (`SECURITY DEFINER`, `SET search_path = public`) checks `auth.uid()` / `auth.jwt() ->> 'email'` against `authorised_users` where `is_active = true`.
   - Every table's RLS policy requires **both** `auth.uid() = user_id` **and** `public.is_authorised_user()`.
2. **Private Storage:**
   - Buckets `resumes`, `attachments`, and `resources` are **private** (`public = false`).
   - Storage RLS restricts `SELECT`, `INSERT`, `UPDATE`, `DELETE` to objects whose path starts with `{auth.uid()}/` AND `public.is_authorised_user()`.
   - Previews and downloads use short-lived signed URLs (`createSignedUrl(path, 300)`).
3. **Client-Side Hardening:**
   - Rich text is sanitised with **DOMPurify** before rendering and before saving.
   - CSV exports escape leading `=`, `+`, `-`, `@`, `\t`, `\r` to prevent spreadsheet formula injection.
   - ZIP restore validates manifest schema version, rejects path traversal (`..`, absolute paths), enforces allowed MIME types and file size limits, and processes records in controlled batches.
   - Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are exposed to Vite; service-role keys are never used in frontend code.
