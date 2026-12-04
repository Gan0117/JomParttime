---
version: "DESIGN.md Pro"
name: JomParttime Design System
basedOn: "YTL AI Labs / ILMU Web UI (hackathon.ilmu.ai) + JomParttime SRS v2.0"
description: "JomParttime's UI/UX design standard — a crisp, high-trust Malaysian professional platform inspired by YTL AI Labs / ILMU Web UI: pure white canvas, 1px hairline cards, high-contrast obsidian showcase banners, ILMU royal blue & periwinkle accents, glowing emerald live-status timelines, and pill-shaped actions built mobile-first for Next.js + Tailwind CSS + shadcn/ui."

colors:
  # Brand & Accent (YTL / ILMU DNA)
  primary: "#1d4ed8"
  primary-hover: "#1e40af"
  on-primary: "#ffffff"
  accent-indigo: "#6d6ce8"
  accent-indigo-soft: "#eef2ff"
  accent-indigo-border: "#c7d2fe"
  accent-obsidian: "#09090b"
  on-obsidian: "#ffffff"

  # Semantic Status (Timeline, Calendar, Attendance & Reviews)
  status-verified: "#16a34a"
  status-verified-dot: "#22c55e"
  status-verified-halo: "#dcfce7"
  status-verified-ink: "#15803d"
  status-pending: "#d97706"
  status-pending-bg: "#fef3c7"
  status-pending-border: "#fde68a"
  status-pending-ink: "#b45309"
  status-conflict: "#dc2626"
  status-conflict-bg: "#fee2e2"
  status-conflict-border: "#fecaca"
  status-conflict-ink: "#b91c1c"
  status-info: "#2563eb"
  status-info-bg: "#eff6ff"

  # Surfaces & Canvas
  canvas: "#ffffff"
  canvas-subtle: "#fafafa"
  surface: "#ffffff"
  surface-muted: "#f4f5f7"
  surface-pill: "#f3f4f6"
  surface-disabled: "#f3f4f6"
  surface-dark: "#09090b"
  surface-dark-elevated: "#18181b"

  # Borders & Hairlines
  hairline: "#e5e7eb"
  hairline-subtle: "#f0f1f4"
  hairline-strong: "#d1d5db"
  hairline-dark: "#27272a"
  timeline-rail: "#e5e7eb"

  # Text & Ink
  ink: "#111827"
  ink-heading: "#09090b"
  ink-body: "#374151"
  ink-muted: "#6b7280"
  ink-faint: "#9ca3af"
  ink-disabled: "#9ca3af"
  ink-on-dark: "#f9fafb"
  ink-on-dark-muted: "#a1a1aa"

typography:
  display:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -1.32px
  heading-lg:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.8px
  heading:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.48px
  heading-sm:
    fontFamily: "Plus Jakarta Sans, Inter, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.24px
  lead:
    fontFamily: "Inter, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0
  body-strong:
    fontFamily: "Inter, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  nav:
    fontFamily: "Inter, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0
  button:
    fontFamily: "Inter, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  small:
    fontFamily: "Inter, sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0
  caption:
    fontFamily: "Inter, sans-serif"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0
  eyebrow:
    fontFamily: "Inter, sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.88px
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0

rounded:
  none: 0px
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 24px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 80px

components:
  button-primary:
    backgroundColor: "{colors.accent-obsidian}"
    textColor: "{colors.on-obsidian}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    height: 44px
  button-brand:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    height: 44px
  button-outline-pill:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.full}"
    padding: 0px 18px
    height: 38px
  button-disabled-pill:
    backgroundColor: "{colors.surface-disabled}"
    textColor: "{colors.ink-disabled}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    height: 48px
  button-ai:
    backgroundColor: "{colors.accent-indigo}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    height: 44px
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-muted}"
    typography: "{typography.nav}"
    rounded: "{rounded.sm}"
    padding: 6px 10px
    height: 36px
  badge-verified:
    backgroundColor: "{colors.status-verified-halo}"
    textColor: "{colors.status-verified-ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 2px 10px
  badge-pending:
    backgroundColor: "{colors.status-pending-bg}"
    textColor: "{colors.status-pending-ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 2px 10px
  badge-conflict:
    backgroundColor: "{colors.status-conflict-bg}"
    textColor: "{colors.status-conflict-ink}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 2px 10px
  badge-ai:
    backgroundColor: "{colors.accent-indigo-soft}"
    textColor: "{colors.accent-indigo}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 2px 10px
  meta-chip:
    backgroundColor: "{colors.surface-pill}"
    textColor: "{colors.ink-body}"
    typography: "{typography.small}"
    rounded: "{rounded.sm}"
    padding: 8px 12px
  card-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 24px
  card-rail:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 24px
  card-showcase-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.ink-on-dark}"
    rounded: "{rounded.xl}"
    padding: 32px
  timeline-node-active:
    backgroundColor: "{colors.status-verified-dot}"
    ringColor: "{colors.status-verified-halo}"
    size: 10px
  timeline-node-idle:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.hairline-strong}"
    size: 10px
  nav-bar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    height: 64px
  mobile-tab-bar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-muted}"
    activeColor: "{colors.primary}"
    height: 64px
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 10px 14px
    height: 44px
---

## Overview

JomParttime's visual language adapts the **YTL AI Labs / ILMU Web UI** aesthetic (`hackathon.ilmu.ai`) into a trustworthy, mobile-first Malaysian employment and reputation platform.

The interface feels **clean, structured, and institutional-modern** rather than noisy or classified-ad-like. Pages sit on a pure white `{colors.canvas}` canvas with crisp `1px` `{colors.hairline}` borders and generous whitespace. Visual drama is concentrated into selective **high-contrast obsidian showcase cards** (`{colors.surface-dark}` with `{colors.accent-indigo}` highlights) for hero banners, Public Work Passport headers, and live camera attendance viewfinders.

The signature layout pattern is the **2-column Detail + Sticky Timeline Rail**: a spacious primary content column paired with a clean `20px`-radius right-hand status card featuring an uppercase tracked eyebrow (`SCHEDULE`, `SHIFT TIMELINE`, `ATTENDANCE STATUS`), a vertical step timeline with glowing emerald live dots (`{colors.status-verified-dot}` + `{colors.status-verified-halo}`), soft neutral metadata chips (`{colors.surface-pill}`), and a full-width pill CTA button.

**Key Characteristics:**
- **Airy white canvas, zero drop-shadow clutter:** Depth comes from crisp `1px` `{colors.hairline}` borders and generous padding, not heavy shadows.
- **High-contrast obsidian focal blocks:** Pure black/obsidian `{colors.surface-dark}` rounded-`20px` containers frame hero moments, AI showcases, live camera captures, and Public Work Passport identity cards.
- **YTL / ILMU brand accents:** Royal blue (`{colors.primary}`) anchors navigation and primary trust signals; periwinkle indigo (`{colors.accent-indigo}`) highlights ILMU AI extraction, ComCard parsing, and JomParttime Bot interactions.
- **Glowing emerald live-status timeline:** Active shifts, verified attendance, and confirmed commitments use the exact ILMU green-dot-with-halo pattern (`{colors.status-verified-dot}` inside `{colors.status-verified-halo}`).
- **Clear confirmed vs. pending vs. conflicted states:** Workers can distinguish `CONFIRMED`, `PENDING_CONFIRMATION`, and `CONFLICTED` shifts at a glance without ever introducing punitive/red-alert FFK scores.
- **Mobile-first ergonomics:** Every primary action is `44px–48px` tall with pill geometry (`{rounded.full}`), designed for one-handed use at Malaysian event venues (Mid Valley, KLCC, Sunway).

---

## Colors

### Brand & Accent
- **YTL Royal Blue** (`{colors.primary}`): Primary brand mark, active mobile tab indicator, verified links, and primary brand actions (`hover: {colors.primary-hover}`).
- **ILMU Periwinkle Indigo** (`{colors.accent-indigo}`): ILMU AI features — ComCard extraction highlights, JomParttime Bot badges, AI-parsed field indicators, and secondary display accent text on dark showcase cards.
- **ILMU Indigo Tint** (`{colors.accent-indigo-soft}`): Soft background for AI preview callouts and "Extracted by ILMU AI — Review & Confirm" banners (paired with `1px solid {colors.accent-indigo-border}`).
- **Obsidian** (`{colors.accent-obsidian}`): Primary high-contrast CTA buttons, hero showcase banners, Public Work Passport header card, and live camera capture viewport.

### Semantic Status (Domain-Authoritative)
- **Verified / Confirmed / Live** (`{colors.status-verified}`, dot `{colors.status-verified-dot}`, halo `{colors.status-verified-halo}`): `CONFIRMED` shifts, `ACCEPTED` applications, `CHECKED_IN` / `VERIFIED` attendance, active timeline steps.
- **Pending / Provisional** (`{colors.status-pending}`, bg `{colors.status-pending-bg}`, border `{colors.status-pending-border}`): `PENDING_CONFIRMATION` external captures, `PENDING` applications, `CHECKED_OUT` (awaiting PIC verification). Always visually distinct from confirmed commitments.
- **Conflict / Flagged** (`{colors.status-conflict}`, bg `{colors.status-conflict-bg}`, border `{colors.status-conflict-border}`): `CONFLICTED` calendar overlaps and `FLAGGED_FOR_REVIEW` attendance records. Used purely as an informative warning — never as a punitive FFK score.

### Surfaces & Borders
- **Canvas** (`{colors.canvas}`): Pure `#ffffff` page background across landing, marketplace, profile, calendar, and passport pages.
- **Subtle Canvas** (`{colors.canvas-subtle}`): Optional `#fafafa` background for dense dashboard grids or grouped table headers.
- **Muted / Pill Surface** (`{colors.surface-muted}`, `{colors.surface-pill}`): Soft `#f3f4f6` / `#f4f5f7` fills for contact/venue chips (like `hackathon@ytlailabs.com`), disabled pill buttons, filter wells, and endorsement tags.
- **Hairline Border** (`{colors.hairline}`): Crisp `1px solid #e5e7eb` borders for top nav divider, cards, timeline rail container, outline pill buttons, and inputs.

### Text & Ink
- **Heading Ink** (`{colors.ink-heading}`): Near-black `#09090b` for display headlines, page titles, and key metrics.
- **Primary Ink** (`{colors.ink}`): `#111827` for active nav links, card titles, and timeline step titles.
- **Body Ink** (`{colors.ink-body}`): `#374151` for descriptions, job briefs, and review comments.
- **Muted Ink** (`{colors.ink-muted}`): `#6b7280` for subtitles, back links (`← Back`), timestamps, and inactive nav items.
- **Faint / Disabled Ink** (`{colors.ink-faint}`): `#9ca3af` for uppercase eyebrows (`SCHEDULE`), placeholders, and disabled button labels.

---

## Typography

### Font Family
- **Headings:** `Plus Jakarta Sans` (loaded via `next/font/google`), falling back to `Inter` — mirrors the clean, modern geometric character of the ILMU Web UI headlines.
- **UI & Body:** `Inter` (loaded via `next/font/google`) — high legibility at small mobile sizes, crisp numerals (`tabular-nums`) for shift hours, RM pay rates, and ratings.
- **Monospace:** `JetBrains Mono` (loaded via `next/font/google`) — used for server timestamps (`Asia/Kuala_Lumpur`), Evidence IDs, SHA-256 hashes, public passport URLs, and `.ics` / code metadata.

### Hierarchy

| Token | Size | Weight | Line Height | Tracking | Usage |
|---|---|---|---|---|---|
| `{typography.display}` | 44px (32px mobile) | 700 | 48px | -0.03em | Landing hero headline, dark showcase banner title |
| `{typography.heading-lg}` | 32px (24px mobile) | 700 | 38px | -0.025em | Page titles (e.g., Job Detail title, Passport name) |
| `{typography.heading}` | 24px (20px mobile) | 700 | 32px | -0.02em | Dashboard section titles, modal headers |
| `{typography.heading-sm}` | 18px | 600 | 26px | -0.015em | Card titles, job card roles, drawer headers |
| `{typography.lead}` | 16px | 400 | 24px | 0 | Page subtitles (e.g., "Your Work. Your Word. Your Reputation.") |
| `{typography.body}` | 14px | 400 | 22px | 0 | Job descriptions, review text, form helper copy |
| `{typography.body-strong}` | 14px | 600 | 20px | -0.005em | Timeline step titles, KPI labels, active nav links |
| `{typography.nav}` | 14px | 500 | 20px | 0 | Top navigation links, pill outline buttons |
| `{typography.button}` | 14px | 600 | 20px | -0.005em | Primary pill CTAs, check-in/out buttons |
| `{typography.small}` | 13px | 500 | 18px | 0 | Metadata chips, venue/pay pills, endorsement tags |
| `{typography.caption}` | 12px | 400 | 16px | 0 | Timeline timestamps, status badges, helper hints |
| `{typography.eyebrow}` | 11px | 600 | 16px | +0.08em | Uppercase card section kickers (`SCHEDULE`, `VERIFIED STATS`) |
| `{typography.mono}` | 12px | 500 | 18px | 0 | MYT timestamps, Evidence IDs, SHA-256 previews, RM rates |

### Principles
- Always apply `tabular-nums` (`font-variant-numeric: tabular-nums`) on pay rates (`RM13/hr`), shift times (`10:00 – 18:00 MYT`), verified hours (`24.5 hrs`), and ratings (`4.9`).
- Uppercase eyebrows (`{typography.eyebrow}`) are always `{colors.ink-faint}` or `{colors.ink-muted}`, never loud primary colors.

---

## Layout

### Spacing System
- **Tokens:** `4px` (`xxs`) · `8px` (`xs`) · `12px` (`sm`) · `16px` (`md`) · `24px` (`lg`) · `32px` (`xl`) · `48px` (`xxl`) · `80px` (`section`).
- Standard card internal padding is `24px` on desktop and `16px` on mobile (`p-4 sm:p-6`).
- Page container max-width is `1152px` (`max-w-6xl mx-auto px-4 sm:px-6 lg:px-8`).

### Signature Page Grids
1. **Detail + Sticky Timeline Rail (ILMU Pattern):** Used on Job Detail, Attendance Shift Detail, and Public Work Passport.
   - Desktop (`lg+`): `grid-cols-1 lg:grid-cols-[1fr_340px] gap-8`
   - Left column: `← Back` link, `{typography.heading-lg}` title, `{typography.lead}` subtitle, dark showcase card or shift overview, structured sections.
   - Right column: Sticky `card-rail` (`rounded-[20px] border border-[#e5e7eb] p-6`) with `SCHEDULE` / `SHIFT STATUS` vertical timeline, metadata chip (venue / `wa.me` PIC link / share URL), and full-width pill CTA button.
2. **Dashboard Overview:** Clean KPI stat strip (4-column desktop, 2-column mobile) over a 2-column action feed (Upcoming Shifts / Conflict Alerts + Recent Activity).
3. **Marketplace Grid:** Filter bar (search input + pill filters for Location / Date) above a responsive card grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`).

### Responsive Strategy (Mobile-First)

| Breakpoint | Width | Key Layout Changes |
|---|---|---|
| Mobile (Default) | `< 640px` | Single-column stack, `64px` fixed bottom tab bar, full-width `48px` pill CTAs, `16px` page padding |
| Tablet (`sm` / `md`) | `640px – 1023px` | 2-column marketplace/KPI grids, top header navigation appears |
| Desktop (`lg+`) | `≥ 1024px` | 2-column Detail + Sticky Right Timeline Rail (`340px`), 3-column marketplace grid, optional left sidebar (`240px`) in dashboard |

#### Touch Targets
- All interactive buttons, filter pills, and mobile nav items MUST meet a minimum `44px × 44px` tap target on mobile viewports.
- Live Camera Check-In / Check-Out capture shutter button: `64px × 64px` circular button centered at bottom of the obsidian camera frame.

---

## Elevation & Depth

| Level | Treatment | Use |
|---|---|---|
| Flat Canvas | Pure `#ffffff`, no shadow | Page background, content sections |
| Hairline Card | `1px solid #e5e7eb`, `shadow-none` | Job cards, Timeline rail, ComCard preview, Review cards |
| Subtle Hover Lift | `border-color: #d1d5db` + `0 2px 8px rgba(0,0,0,0.04)` | Interactive marketplace job cards on hover |
| Floating Overlay | `1px solid #e5e7eb` + `0 10px 30px rgba(0,0,0,0.08)` | Modals (ReviewModal, Conflict Warning Dialog), dropdown menus, toasts |
| Dark Showcase | Solid `#09090b`, no drop shadow | Hero banner, Live Camera frame, Public Work Passport header |

---

## Shapes

### Border Radius Scale

| Token | Value | Tailwind | Usage |
|---|---|---|---|
| `{rounded.xs}` | `6px` | `rounded-md` | Small inline tags, keyboard/code badges |
| `{rounded.sm}` | `8px` | `rounded-lg` | Metadata chips (email/venue/PIC pill), compact buttons |
| `{rounded.md}` | `12px` | `rounded-xl` | Inputs, textareas, alert banners, calendar event blocks |
| `{rounded.lg}` | `16px` | `rounded-2xl` | Marketplace job cards, KPI cards, ComCard upload dropzone |
| `{rounded.xl}` | `20px` | `rounded-[20px]` | Sticky right-hand Timeline Rail, dark showcase hero/passport banners |
| `{rounded.full}` | `9999px` | `rounded-full` | All primary/secondary/outline buttons, status badges, avatars, filter pills |

---

## Components

### Buttons & Actions
- **`button-primary`**: Solid `{colors.accent-obsidian}` (`#09090b`), white label, `rounded-full`, `h-11` (`44px`). Default primary action (e.g., `Apply for Shift`, `Confirm & Save Profile`, `Submit Review`).
- **`button-brand`**: Solid `{colors.primary}` (`#1d4ed8`), white label, `rounded-full`, `h-11`. Used for primary brand entry points (`Get Started`, `Sign Up`, `Copy Passport Link`).
- **`button-ai`**: Solid `{colors.accent-indigo}` (`#6d6ce8`), white label, `rounded-full`, `h-11`, paired with a `Sparkles` Lucide icon. Reserved strictly for ILMU AI triggers (`Parse ComCard with ILMU AI`, `Extract Shift from Chat`).
- **`button-outline-pill`**: White fill, `1px solid {colors.hairline}`, `{colors.ink}` label, `rounded-full`, `h-[38px]` (matches the `Sign In` button in the ILMU navbar). Used for secondary actions (`Sign In`, `Export .ics`, `Edit Details`).
- **`button-disabled-pill`**: `{colors.surface-disabled}` fill, `{colors.ink-disabled}` label, `rounded-full`, `h-12` (matches `Registration Closed` in the ILMU rail). Used for locked states (`Already Applied`, `Shift Closed`, `Review Locked Until Check-Out`).

### Timeline Rail (Signature ILMU Component)
Used in Job Detail, Attendance Lifecycle, and Schedule Tracking:
- Container: `rounded-[20px] border border-[#e5e7eb] bg-white p-6`.
- Top eyebrow: `11px` uppercase `tracking-[0.08em]` `{colors.ink-faint}` (e.g., `SHIFT SCHEDULE`, `ATTENDANCE TIMELINE`).
- Vertical steps connected by a `1px` `{colors.timeline-rail}` line:
  - **Active / Live / Verified step:** `10px` `{colors.status-verified-dot}` circle with `4px` `{colors.status-verified-halo}` ring (`ring-4 ring-[#dcfce7]`).
  - **Upcoming / Completed-neutral step:** `10px` hollow white circle with `1.5px solid {colors.hairline-strong}`.
  - **Conflicted / Flagged step:** `10px` `{colors.status-conflict}` circle with `ring-4 ring-[#fee2e2]`.
- Bottom metadata chip (`meta-chip`): `bg-[#f3f4f6] border border-[#e5e7eb] rounded-lg px-3 py-2 text-[13px]` with a `14px` Lucide icon (e.g., PIC WhatsApp link, Venue, or Passport URL).
- Bottom CTA: Full-width `h-12 rounded-full` button.

### Status Badges (Zero Ambiguity)
- **`badge-verified`**: `{colors.status-verified-halo}` bg, `{colors.status-verified-ink}` text, leading `6px` green dot — for `CONFIRMED`, `ACCEPTED`, `VERIFIED`, `CHECKED_IN`.
- **`badge-pending`**: `{colors.status-pending-bg}` bg, `{colors.status-pending-ink}` text, leading `6px` amber dot — for `PENDING_CONFIRMATION`, `PENDING`, `CHECKED_OUT`.
- **`badge-conflict`**: `{colors.status-conflict-bg}` bg, `{colors.status-conflict-ink}` text, leading `6px` red dot — for `CONFLICTED`, `FLAGGED_FOR_REVIEW`.
- **`badge-ai`**: `{colors.accent-indigo-soft}` bg, `{colors.accent-indigo}` text, leading `Sparkles` icon — for `ILMU AI Extracted` previews before human confirmation.

### JomParttime Domain-Specific Components

1. **AI Extraction Preview & Confirmation Card (ComCard & JomParttime Bot):**
   - Top bar tinted `{colors.accent-indigo-soft}` with `{colors.accent-indigo}` badge: *"Extracted by ILMU AI — Please review and confirm before saving."*
   - Missing/null fields render cleanly as empty editable inputs with `"Not detected — enter manually"` placeholder (never fake values).
   - For Schedule Change Detection: side-by-side (or stacked on mobile) **Old vs. New Diff Card** highlighting changed fields in `{colors.status-pending-bg}` with explicit `Keep Existing` and `Confirm Update` actions.
2. **Conflict Warning Callout (Calendar & Job Details):**
   - Soft `{colors.status-conflict-bg}` container with `1px solid {colors.status-conflict-border}`, `rounded-xl`, `p-4`.
   - Lists conflicting shift title, date, time range (MYT), venue, and source (`Marketplace` or `External Chat`) — informative tone, never punitive.
3. **Compulsory Live Camera Capture Frame (`LiveCameraCapture.tsx`):**
   - Full-width `rounded-[20px]` `{colors.surface-dark}` container hosting the live `<video>` stream (`getUserMedia`, rear camera preferred).
   - Top HUD bar (translucent dark pill): Event badge (`CHECK-IN` / `CHECK-OUT`), Venue name, and Device-Reported GPS status (`GPS Ready` in green or `GPS Unavailable` in neutral grey — never an error penalty).
   - Bottom shutter bar: `64px` circular white capture button (`ring-4 ring-white/30`). **Zero file-picker or gallery upload buttons.**
4. **Public Work Passport (`/passport/public/[token]`):**
   - Top obsidian hero card (`card-showcase-dark`) featuring worker avatar, full name, headline, verified shift count, verified hours, average star rating, and a `Verified on JomParttime` pill.
   - Below: 2-column layout with **Skills / Languages / Endorsement Tag Chips** (`Punctual · 5`, `Zero FFK · 4`) and **Verified Shift History** timeline. Strictly omits email, phone, GPS, and attendance photos.

### Navigation
- **Desktop Top Bar (`nav-bar`):** `64px` height, `#ffffff` fill, `1px solid #e5e7eb` bottom hairline. Left: JomParttime geometric logo mark (`#1d4ed8`) + bold wordmark + role-aware links (`Home`, `Jobs`, `Calendar`, `Bot`, `Attendance`, `Passport` for Worker; `Dashboard`, `My Jobs`, `Applications`, `Attendance`, `Reviews` for Employer). Right: `button-outline-pill` (`Sign In` or User Profile pill).
- **Mobile Bottom Tab Bar (`mobile-tab-bar`):** Fixed `64px` bottom bar on `< 768px` with `1px solid #e5e7eb` top hairline, `bg-white/95 backdrop-blur`. Shows 5 core icons + `11px` labels (`Jobs`, `Calendar`, `Bot`, `Attendance`, `Passport` for Worker; `Dashboard`, `Jobs`, `Applicants`, `Attendance`, `Reviews` for Employer).

---

## Tailwind CSS & `shadcn/ui` Token Mapping

Use these CSS custom properties in `app/globals.css` so all `shadcn/ui` components automatically inherit the JomParttime / ILMU aesthetic:

```css
:root {
  --background: 0 0% 100%;           /* #ffffff */
  --foreground: 222 47% 11%;         /* #111827 */
  --card: 0 0% 100%;                 /* #ffffff */
  --card-foreground: 222 47% 11%;    /* #111827 */
  --popover: 0 0% 100%;
  --popover-foreground: 222 47% 11%;
  --primary: 224 76% 48%;            /* #1d4ed8 YTL Royal Blue */
  --primary-foreground: 0 0% 100%;   /* #ffffff */
  --secondary: 220 14% 96%;          /* #f3f4f6 */
  --secondary-foreground: 222 47% 11%;
  --muted: 220 14% 96%;              /* #f3f4f6 */
  --muted-foreground: 220 9% 46%;    /* #6b7280 */
  --accent: 241 73% 67%;             /* #6d6ce8 ILMU Periwinkle Indigo */
  --accent-foreground: 0 0% 100%;
  --destructive: 0 72% 51%;          /* #dc2626 */
  --destructive-foreground: 0 0% 100%;
  --border: 220 13% 91%;             /* #e5e7eb */
  --input: 220 13% 91%;              /* #e5e7eb */
  --ring: 224 76% 48%;               /* #1d4ed8 */
  --radius: 0.75rem;                 /* 12px base; override to rounded-full on CTAs */
}
```

---

## Do's and Don'ts

### Do
- Keep pages on pure white `{colors.canvas}` with crisp `1px solid {colors.hairline}` borders and generous breathing room.
- Use the **Detail + Sticky Right Timeline Rail** layout (with glowing green active dots) on Job Detail, Attendance, and Status views.
- Use high-contrast **obsidian (`#09090b`) `20px`-radius cards** selectively for hero showcases, live camera viewfinders, and the Public Work Passport header.
- Reserve `{colors.accent-indigo}` (`#6d6ce8`) for ILMU AI features (`ComCard Parse`, `JomParttime Bot`, AI-extracted badges) so users immediately recognize AI assistance.
- Visually separate `CONFIRMED` (green), `PENDING_CONFIRMATION` (amber), and `CONFLICTED` (red) shifts on every calendar and list view.
- Use `rounded-full` pill buttons (`44px–48px` height) for primary actions and `tabular-nums` for all MYT times, RM rates, and verified hours.
- Design every screen mobile-first (`375px` viewport tested first) so workers can check in, paste WhatsApp messages, and share their Passport on a phone.

### Don't
- Don't add heavy drop shadows (`shadow-lg`, `shadow-xl`) to standard white cards — rely on `1px` hairlines and clean whitespace.
- Don't clutter pages with rainbow gradients or classified-ad banners; keep the palette disciplined (white, obsidian, royal blue, ILMU indigo, emerald live status).
- Don't display a file-picker or gallery upload button inside the Attendance Check-In / Check-Out camera flow.
- Don't design or display FFK penalty meters, red trust scores, or automated suspension warnings anywhere in the UI.
- Don't make pending AI-extracted shifts look identical to confirmed shifts; always require an explicit human confirmation step.
- Don't expose PII (`email`, `phone`), GPS coordinates, or raw/watermarked attendance photos on the Public Work Passport UI.
