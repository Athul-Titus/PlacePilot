# PlacePilot — Design System

## 1. Visual Identity & Aesthetic Direction

- **Theme:** Midnight Black × Frost White × Neon Lime Green.
- **Inspiration:** Minimalist, high-density productivity tools (Linear, Notion, Raycast, Vercel dashboards) — fast, purposeful, crisp borders, zero clutter, no generic gradients or excessive glow.
- **Default Theme:** Dark mode, with persisted user preference (`dark` | `light` | `system`).

---

## 2. Colour Tokens

### 2.1 Dark Theme (Default)
| Token | Hex | Usage |
|---|---|---|
| `--bg-main` | `#09090B` | Main application canvas |
| `--bg-sidebar` | `#0D0D0F` | Left navigation sidebar |
| `--bg-card` | `#111113` | Cards, panels, table containers |
| `--bg-elevated` | `#18181B` | Modals, popovers, dropdowns, active surfaces |
| `--bg-hover` | `#202024` | Row hover, interactive surface hover |
| `--text-primary` | `#F5F7FA` | Headings, primary content |
| `--text-secondary` | `#A1A1AA` | Subtitles, metadata, table headers |
| `--text-muted` | `#71717A` | Placeholders, timestamps, disabled labels |
| `--border` | `#27272A` | 1px subtle borders and dividers |
| `--accent` | `#C5F82A` | Primary CTA, active nav indicator, selected state |
| `--accent-fg` | `#09090B` | Text/icon colour on `--accent` |

### 2.2 Light Theme
| Token | Hex | Usage |
|---|---|---|
| `--bg-main` | `#F5F7FA` | Main application canvas |
| `--bg-sidebar` | `#FFFFFF` | Left navigation sidebar |
| `--bg-card` | `#FFFFFF` | Cards and panels |
| `--bg-elevated` | `#EEF0F3` | Elevated surfaces, subtle pills |
| `--bg-hover` | `#E4E4E7` | Hover states |
| `--text-primary` | `#09090B` | Headings, primary content |
| `--text-secondary` | `#52525B` | Subtitles, metadata |
| `--text-muted` | `#71717A` | Placeholders, timestamps |
| `--border` | `#E4E4E7` | 1px subtle borders |
| `--accent` | `#C5F82A` | Brand accent fill (paired with `#09090B` text) |
| `--accent-accessible` | `#4D7C0F` | Accessible dark-lime text/icon accent on light backgrounds (WCAG AA) |
| `--accent-fg` | `#09090B` | Text on `#C5F82A` buttons |

---

## 3. Semantic Status Colours

Every status badge **must** pair colour with a readable text label (never colour alone).

| Status Group | Statuses | Dark / Light Badge Tone |
|---|---|---|
| **Applied / Review** | `Applied`, `Application Under Review` | Blue (`blue-500/15` bg, `blue-400`/`blue-700` text) |
| **Shortlisted** | `Shortlisted` | Cyan (`cyan-500/15` bg, `cyan-400`/`cyan-700` text) |
| **In Progress / Hold** | `In Progress`, `On Hold` | Amber (`amber-500/15` bg, `amber-400`/`amber-700` text) |
| **Assessment** | `Assessment Scheduled`, `Assessment Completed` | Purple (`purple-500/15` bg, `purple-400`/`purple-700` text) |
| **Interview** | `Interview Scheduled`, `Interview Completed` | Orange (`orange-500/15` bg, `orange-400`/`orange-700` text) |
| **Success / Offer** | `Selected`, `Offered`, `Offer Accepted` | Green (`emerald-500/15` bg, `emerald-400`/`emerald-700` text) |
| **Rejected / Declined** | `Rejected`, `Offer Declined` | Red (`red-500/15` bg, `red-400`/`red-700` text) |
| **Withdrawn / Saved** | `Withdrawn`, `Saved / Not Applied` | Grey (`zinc-500/15` bg, `zinc-400`/`zinc-600` text) |
| **No Response** | `No Response` | Muted Grey (`zinc-500/10` bg, `zinc-500` text) |

---

## 4. Typography

- **Font Family:** `Inter` (loaded cleanly with system sans fallback; `Geist Mono` / `JetBrains Mono` for job IDs, dates, counts).
- **Scale:**
  - Page Headings: `28px–32px` (`text-2xl` / `text-3xl`, `font-semibold`, `tracking-tight`)
  - Section Headings: `18px–22px` (`text-lg` / `text-xl`, `font-semibold`)
  - Card Headings: `16px–18px` (`text-base` / `text-lg`, `font-medium`)
  - Body Text: `14px–16px` (`text-sm` / `text-base`)
  - Secondary / Meta Labels: `12px–13px` (`text-xs`)

---

## 5. Reusable UI Patterns & Rules

1. **AppShell:** Collapsible left sidebar (`240px` expanded, `64px` collapsed) with PlacePilot logo; top bar with Global Search trigger (`Ctrl+K`), Quick Add (`+`), Reminders bell with unread badge, Theme toggle, and User menu. On mobile (`< 768px`), sidebar becomes a slide-over drawer and tables switch to responsive application cards.
2. **Icons:** Exclusively `lucide-react` icons — no emojis in UI chrome.
3. **Borders & Radius:** `1px solid var(--border)`, moderate radius (`rounded-md` / `rounded-lg`), minimal shadows (only on floating popovers/dialogs).
4. **Feedback & Safety:**
   - Skeleton loaders on initial data fetch.
   - Helpful empty states with direct CTA.
   - Confirmation dialogs (`AlertDialog`) for delete, purge, empty trash, and destructive status overrides.
   - Sonner toast notifications on save, update, delete, or error.
5. **RichTextEditor (TipTap):** Toolbar (Headings, Bold, Italic, Lists, Link, Clear Formatting, Undo/Redo, Copy All, Expand/Full-Screen), debounced autosave (`1200ms`) with `Saving...` / `Saved` / `Save failed` indicator and sequence guard so stale responses never overwrite newer edits.
6. **Accessibility & Motion:** Keyboard-navigable menus/dialogs/tables, visible focus rings (`ring-2 ring-accent`), `prefers-reduced-motion` respected on all transitions.
