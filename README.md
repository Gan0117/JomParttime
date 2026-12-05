# JomParttime

**"Your Work. Your Word. Your Reputation."** — *LinkedIn for Part-Timers in Malaysia.*

**Live Demo:** [https://jom-parttime.vercel.app](https://jom-parttime.vercel.app)

JomParttime turns informal event, promoter, and part-time gig work into a verified, portable career record. Built as a **Next.js App Router Modular Monolith** powered by **YTL AI Labs ILMU AI**, **Supabase**, **Prisma**, and server-side **`sharp`** watermarking.

---

## Core 4-Pillar Lifecycle

```text
1. Discover        → Browse Malaysian part-time shifts & apply with live conflict checks
        ↓
2. Capture         → Forward WhatsApp/Telegram job texts or ComCards → ILMU AI extracts → Human confirms
        ↓
3. Live Verify     → Compulsory live camera Check-In/Out → Server MYT watermark + SHA-256 → PIC verify
        ↓
4. Work Passport   → Bidirectional reviews + privacy-controlled public Work Passport (/passport/public/[token])
```

### Trust & Safety Philosophy
- **Human-in-the-Loop AI:** ILMU AI extracts structured shifts, schedule changes, and ComCard profiles — workers and employers always review and confirm before anything mutates the calendar or marketplace.
- **Zero Automated FFK Punishment:** JomParttime **never** deducts automated penalty points, auto-bans accounts, or posts automatic negative reviews. Accountability comes strictly from timestamped live-camera evidence, explicit PIC verification, and moderated mutual reviews.

---

## Key Features

- **ComCard AI Parsing (`/profile`):** Upload a talent Composite Card (PDF/image) and let ILMU AI extract skills, languages, bio, and optional measurements for worker confirmation.
- **Dual-Role `@JomParttimeBot` & `/bot`:**
  - **Worker Mode:** Forward English, Bahasa Melayu, Manglish, or Chinese job chats/screenshots (including multi-day ranges & `HOURLY`/`DAILY`/`TOTAL` pay cues) → grouped `PENDING_CONFIRMATION` cards with inline editing and schedule-diff detection.
  - **Employer / PIC Mode:** Link via `/start emp_<id>` to turn pasted shift posts into `DRAFT` listings (never auto-published) and check `/roster` on Telegram.
- **Conflict-Free Unified Calendar (`/calendar`):** Merges accepted marketplace shifts and external bot commitments in `Asia/Kuala_Lumpur` (MYT, UTC+8) using half-open interval overlap checks, 60-minute travel buffer warnings, and RFC 5545 `.ics` export.
- **Compulsory Live Camera Attendance (`/attendance/[applicationId]`):** Live `getUserMedia` camera capture only (no gallery upload fallback), server MYT timestamp, `sharp` + SVG watermark overlay, raw SHA-256 hash, private Supabase Storage, and PIC `VERIFIED` / `FLAGGED_FOR_REVIEW` inspection.
- **Bidirectional Reviews & Moderation (`/reviews`):** Unlocked post-checkout (`CHECKED_OUT` / `VERIFIED`), with recipient-only reporting (`FR-07.10`) and a `MODERATOR_EMAILS`-gated moderation queue (`FR-07.11`) supporting `UPHELD` and `REMOVED`.
- **Privacy-First Public Work Passport (`/passport` & `/passport/public/[token]`):** Aggregated strictly from PIC-verified shifts and published employer reviews, with master public toggle and per-section visibility switches (`Skills & Languages`, `Reviews & Endorsements`, `Verified Shift History`) enforced server-side (`FR-08.8`), zero PII/GPS/photos exposed.

---

## Tech Stack & Architecture

- **Framework & UI:** Next.js 16.5 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, `shadcn/ui`, `lucide-react`
- **Database & Storage:** PostgreSQL (Supabase) + Prisma ORM (`8` models), Supabase Auth & Private Storage (`comcards`, `attendance`)
- **AI & Media:** YTL AI Labs ILMU AI (15s timeout, Zod-validated JSON), `sharp` + SVG overlay, Node `crypto` SHA-256

```text
jomparttime/
├── app/         # Thin Next.js App Router pages & REST API route handlers
├── frontend/    # Client components, hooks, and UI helpers (zero Prisma/secrets)
├── backend/     # Server-only domain services, auth guards, Supabase & ILMU AI clients
├── shared/      # Isomorphic Zod schemas, pure domain rules, and shared DTOs
├── prisma/      # Schema, Supabase migrations, CHECK constraints & seed script
└── tests/       # Unit tests (tsx --test)
```

---

## Demo Accounts

Run `npx prisma db seed` to provision both Supabase Auth and Prisma database records for the demo accounts below (along with verified shifts, reviews, bot captures, and marketplace listings in `Asia/Kuala_Lumpur` time):

| Role | Email | Password | Profile / Showcase Highlight |
| :--- | :--- | :--- | :--- |
| **Demo Worker (Showcase)** | `demo-worker@jomparttime.my` | `DemoWorker123!` | Aina Sofea binti Ahmad — 22.5 verified hrs, 3 shifts, 4.7★, Public Passport [`/passport/public/demo-aina-sofea`](https://jom-parttime.vercel.app/passport/public/demo-aina-sofea) |
| **Demo Employer / PIC (Showcase)** | `demo-employer@jomparttime.my` | `DemoEmployer123!` | Hafiz Rahman — KL Experiential Events Sdn Bhd (PIC verify, mutual review, applicant review, draft bot job) |
| **Supporting Crew** | `demo-crew@jomparttime.my` | `DemoWorker123!` | Marcus Lim Jun Jie — Pending applicant on tomorrow's Mid Valley shift |
| **Worker (Legacy)** | `worker@jomparttime.my` | `worker123` | Daniel Tan Wei Ming (Bilingual Event Crew & Brand Ambassador) |
| **Employer / PIC (Legacy)** | `employer@jomparttime.my` | `employer123` | Aina Razak — KL Events & Experiential Sdn Bhd |

Sign in at `/login` or create a new account at `/register`.

### Live Showcase Walkthrough
- **Worker Flow (`demo-worker@jomparttime.my`):**
  1. `/dashboard` & `/passport/public/demo-aina-sofea` — Rich verified hours chart (`22.5 hrs`), 4.7★ rating, Experience Network, and per-section privacy toggles.
  2. `/marketplace` — *One Utama Fashion Roadshow Promoter* triggers a live **Calendar Conflict Warning** against tomorrow's confirmed *Mid Valley* shift; *Suria KLCC Brand Ambassador* is conflict-free for live **Apply**.
  3. `/calendar` — Shows both `Marketplace` and `External Chat` (*TRX Mall*) shifts side-by-side + `.ics` export.
  4. `/bot` — Pending Manglish Telegram capture (`"esok 2pm-9pm Bukit Bintang confirm ah..."`) ready for **Edit / Confirm / Conflict Alert**.
  5. `/attendance` — Tomorrow's *Mid Valley Megamall Event Crew* ready for live camera Check-In; `/reviews` has *Pavilion KL* ready for **To review**.
- **Employer / PIC Flow (`demo-employer@jomparttime.my`):**
  1. `/employer/jobs/[id]/attendance` — Verify *Pavilion KL Weekend Pop-Up Crew* (`CHECKED_OUT`, `PENDING`).
  2. `/employer/jobs/[id]` — Review *Marcus Lim* (`PENDING`) on *Mid Valley Megamall Event Crew* with `wa.me` PM + Accept/Reject.
  3. `/reviews` — Submit mutual review for *Pavilion KL*.
  4. `/bot` — Edit & publish *IOI City Mall Weekend Booth Crew* (`DRAFT` → `OPEN`).

---

## Local Setup & Verification

```sh
cp .env.example .env.local
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

### Verification Suite (81/81 tests passing)

```sh
npm test && npx tsc --noEmit && npm run lint && npm run build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for architecture boundaries and pre-PR checks.
