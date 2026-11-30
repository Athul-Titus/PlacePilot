<div align="center">

# PlacePilot

**Organise applications. Prepare effectively. Track progress. Secure an offer.**

A private, high-craft personal placement & job application operating system built for final-year engineering students managing hundreds of **On-Campus** and **Off-Campus** opportunities—without AI fluff, clutter, or spreadsheets.

![React](https://img.shields.io/badge/React-18-09090B?style=flat-square&logo=react&logoColor=C5F82A)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-09090B?style=flat-square&logo=typescript&logoColor=C5F82A)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-09090B?style=flat-square&logo=tailwindcss&logoColor=C5F82A)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS_%2B_Storage-09090B?style=flat-square&logo=supabase&logoColor=C5F82A)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-09090B?style=flat-square&logo=vercel&logoColor=C5F82A)

**Live App:** [placepilot-ashen.vercel.app](https://placepilot-ashen.vercel.app/)

<br />

![PlacePilot Dashboard Preview](docs/assets/placepilot-dashboard.png)

</div>

---

## Core Philosophy

> **Off-Campus is optimised for application volume. On-Campus is optimised for preparation and recruitment progress.**

Applying to 200+ companies across college Training & Placement (TNP) drives and external job boards breaks generic spreadsheets and bloated trackers. **PlacePilot** gives each track the exact workflow it needs—backed by a relational PostgreSQL database, private document storage, and strict database-level security.

---

## What Makes PlacePilot Different

- **30-Second Quick Add + Smart Duplicate Detection:** Record any external application in seconds. Automatically warns on matching `Company + Job ID`, normalised job URL (stripping `utm_*` tracking params), or similar role—while allowing legitimate multiple roles at the same company (e.g., *Amazon SDE Intern*, *AI Engineer Intern*, *Data Science Intern*).
- **Dual-Mode Off-Campus Workspace:** Switch seamlessly between a high-density **TanStack Table** (configurable columns, sorting, pagination, bulk status updates, mobile card fallback) and a **`dnd-kit` Kanban Board** with atomic status + timeline updates.
- **Dedicated 10-Tab Application Workspace:** Every application has its own isolated workspace:
  1. **Overview** — Roles, salary/CTC, recruiter contacts, follow-up dates, general notes.
  2. **Job Description** — Full-screen-capable TipTap rich text editor with debounced autosave, DOMPurify sanitization, and private PDF/DOCX/image attachments so JDs survive deleted postings.
  3. **Company Research** — Products, culture, values, competitors, interviewer questions, and saved links.
  4. **Selection Rounds** — Unlimited custom rounds, ordering, 10 round statuses, venue/meeting links, and non-destructive fail prompts.
  5. **TNP Messages / Communication** — Preserve complete college TNP notices, recruiter emails, and WhatsApp announcements with pinning and search.
  6. **Preparation** — Live progress bar (`completed / active tasks`), manual Preparation Plan editor, round-linked task checklist, and separate Revision Notes.
  7. **Resume** — Link from Resume Vault or upload company-specific tailored versions with full submission history.
  8. **Resources** — Links, PDFs, previous placement papers, and practice questions.
  9. **Interview Experience** — Post-round reflections, coding questions, difficulty, and self-ratings.
  10. **Timeline** — Vertical chronological audit log of status changes, rounds, resumes, and manual notes.
- **Immutable Resume Vault:** Upload master and role-specific PDF/DOCX resumes to private Supabase Storage. Uploading `Master Resume V2` **never** overwrites `V1` on earlier applications—every submission preserves its exact immutable version and tracks observed shortlist/offer rates.
- **Unified Productivity:** Live **Dashboard** KPIs, **FullCalendar** (Month/Week/Day/Agenda in `Asia/Kolkata`), **Global Tasks** synced with applications, deduplicated **In-App Reminders**, and **`Ctrl+K` Global Search** across every entity.
- **Zero-Trust Personal Security:** Google OAuth + PostgreSQL Row Level Security (`is_authorised_user()` allowlist) + private Storage buckets with short-lived signed URLs.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript (strict), Vite, Tailwind CSS, shadcn/ui (Radix), React Router, Lucide React |
| **State & Forms** | TanStack Query v5, TanStack Table v8, React Hook Form, Zod |
| **Rich UI** | TipTap (DOMPurify-sanitised), FullCalendar v6, `dnd-kit`, Recharts, `date-fns`, Sonner |
| **Backend** | Supabase (PostgreSQL, Google OAuth, Private Storage, Row Level Security, Atomic PL/pgSQL RPCs) |
| **Quality** | Vitest, React Testing Library, Playwright, ESLint, Vercel SPA Deployment |

---

## Project Structure

```text
c:\PlacePilot\
├── docs/                  # PRD, Design System, Architecture, Database, Plan, Testing, Deployment
├── public/                # Static assets & favicon
├── src/
│   ├── app/               # Router, QueryClient, ThemeProvider (Midnight Black / Frost White / Neon Lime)
│   ├── components/        # AppShell, Sidebar, Topbar, RichTextEditor, StatusBadge, UI primitives
│   ├── features/          # Feature modules (auth, dashboard, on-campus, off-campus, resumes, calendar, tasks, ...)
│   ├── hooks/             # TanStack Query hooks & debounced autosave
│   ├── lib/               # Supabase client, DOMPurify sanitizer, QueryClient
│   ├── services/          # Typed Supabase data-access layer
│   ├── types/             # Domain enums & relational TypeScript models
│   └── utils/             # URL/company normalisation, duplicate detection, preparation math
├── supabase/
│   ├── migrations/        # Ordered SQL migrations (20 tables, RLS, RPCs, private buckets)
│   └── seed.sql           # Authorised user allowlist template
└── vercel.json            # SPA route rewrites
```

---

## Quickstart

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase & Google OAuth
Follow the complete step-by-step guide in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md):
1. Create a Supabase project and run the SQL files in `supabase/migrations/` in order (`0001` → `0002` → `0003`), followed by `supabase/seed.sql` with your lowercase Gmail address.
2. Enable **Google** in **Supabase → Authentication → Sign In / Providers** and configure `http://localhost:5173/auth/callback` in **URL Configuration**.
3. Create `.env.local` from `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
   ```

### 3. Run Locally
```bash
npm run dev
```

### 4. Verify Checks
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## Documentation

- [Product Requirements (PRD)](docs/PRD.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema & RLS](docs/DATABASE.md)
- [Development Plan](docs/DEVELOPMENT_PLAN.md)
- [Testing Strategy](docs/TESTING.md)
- [Setup & Deployment Guide](docs/DEPLOYMENT.md)
