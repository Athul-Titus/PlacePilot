# PlacePilot — Testing Strategy

## 1. Test Stack

- **Unit & Domain Logic:** Vitest
- **Component & Integration:** React Testing Library + `@testing-library/user-event`
- **End-to-End & Responsive:** Playwright (Desktop `1280x800` + Mobile `390x844`)
- **Static Checks:** `tsc --noEmit`, ESLint, `vite build`

---

## 2. Test Coverage Matrix

### Credential-Free Automated Tests (Run locally & in CI without live Supabase)
1. **Domain Utilities (`src/utils/`):**
   - URL normalisation & duplicate application detection (company+jobId, normalised URL, fuzzy company+role).
   - Preparation progress calculation (empty state vs active tasks vs cancelled/archived exclusion).
   - Next scheduled round selection & remaining-days timezone math (`Asia/Kolkata`).
   - Historical recruitment funnel aggregation.
   - CSV formula-injection escaping & row validation.
   - ZIP backup manifest validation & path-traversal rejection.
   - DOMPurify HTML sanitization (XSS payload stripping).
2. **Component & Form Tests (with mocked service layer):**
   - Quick Add Application validation, duplicate warning, and submission.
   - RichTextEditor debounced autosave & stale-response guard.
   - Off-Campus Table filtering/sorting & Kanban status change callback.
   - Selection Round failure prompt (suggests Rejected, never auto-rejects).
   - Theme switcher & accessible status badges (colour + text label).
3. **Playwright E2E (with mocked/intercepted Supabase auth & REST/Storage routes in CI):**
   - Unauthorised user screen & redirect to `/login`.
   - Scenario 1–7 & 9 UI workflows across Desktop and Mobile viewports.

### Environment-Dependent Tests (Require Live Supabase + Google OAuth)
Documented clearly in `README.md` and `TESTING.md` for manual/staging verification:
- Real Google OAuth sign-in & callback redirect.
- RLS enforcement: signing in with a non-authorised Google account and attempting direct `supabase.from('applications').select('*')` returns 0 rows / permission denied.
- Private Storage bucket security: unauthenticated `GET` to storage object URL returns `400/403`; signed URL expires after TTL.
- Live `change_application_status` and `purge_application` RPC transactions.
