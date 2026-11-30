# PlacePilot — Setup & Deployment Guide

This guide lists every manual step you need to complete in **Supabase**, **Google Cloud**, and **Vercel** to run PlacePilot with live authentication, database persistence, and private file storage.

---

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project (choose a region close to you, e.g. Mumbai `ap-south-1`).
2. Once provisioned, open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **Anon / Publishable Key** (`anon` / `sb_publishable_...`) → `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Never copy the `service_role` key into `.env` or frontend code.

---

## 2. Configure Google OAuth Credentials

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**.
2. Configure the **OAuth consent screen** (External or Internal, add your email as a Test User if in Testing mode).
3. Click **Create Credentials → OAuth client ID → Web application**:
   - **Authorized JavaScript origins:**
     - `http://localhost:5173`
     - `https://<your-vercel-domain>.vercel.app`
   - **Authorized redirect URIs:**
     - `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client Secret**.
5. In **Supabase Dashboard → Authentication → Providers → Google**:
   - Enable Google.
   - Paste the **Client ID** and **Client Secret**.
6. In **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL:** `https://<your-vercel-domain>.vercel.app` (or `http://localhost:5173` during local dev)
   - **Redirect URLs:** add both:
     - `http://localhost:5173/auth/callback`
     - `https://<your-vercel-domain>.vercel.app/auth/callback`

---

## 3. Apply Database Migrations & Private Storage

1. In **Supabase Dashboard → SQL Editor** (or via Supabase CLI `supabase db push`), run the SQL files in `supabase/migrations/` in numeric order:
   - `0001_initial_schema.sql`
   - `0002_rls_and_functions.sql`
   - `0003_storage_buckets.sql`
2. Verify in **Storage** that three **private** buckets exist (`public = false`):
   - `resumes`
   - `attachments`
   - `resources`

---

## 4. Authorise Your Google Account

PlacePilot enforces an allowlist at the database layer (`public.authorised_users`). Run this in **Supabase SQL Editor**, replacing with your actual Google email:

```sql
INSERT INTO public.authorised_users (email, is_active, notes)
VALUES ('your.email@gmail.com', true, 'Primary owner')
ON CONFLICT (email) DO UPDATE SET is_active = true;
```

Any other Google account signing in will be shown the **Unauthorised Access** screen and blocked from all tables and storage buckets by RLS.

---

## 5. Local Development Environment

Create `c:\PlacePilot\.env.local` (git-ignored):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-or-publishable-key
```

Then run:
```bash
npm install
npm run dev
```

---

## 6. Deploy to Vercel

1. Push the repository to GitHub (`.env.local` is ignored by `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com).
3. Framework Preset: **Vite**. Build Command: `npm run build`. Output Directory: `dist`.
4. Add Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Deploy. `vercel.json` handles SPA rewrites so refreshing nested routes like `/applications/<id>` works without 404s.
6. Verify in production: Sign in with your authorised Google account, create a test application, upload a resume, and confirm another Google account is rejected.
