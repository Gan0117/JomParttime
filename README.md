# JomParttime

<p align="center">
  <img src="public/jomparttime-logo.svg" alt="JomParttime logo" width="260">
</p>

<p align="center">
  <b>"Your Work. Your Word. Your Reputation."</b> — <i>LinkedIn for Part-Timers in Malaysia.</i><br>
  Built for the <b>YTL AI Labs ILMU AI Hackathon</b>: ILMU AI turns messy WhatsApp / Telegram job blasts and talent ComCards into confirmed shifts, a conflict-free calendar and a verified, portable Work Passport.
</p>

<p align="center">
  <img alt="ILMU AI" src="https://img.shields.io/badge/AI-YTL%20AI%20Labs%20ILMU%20AI-1D4ED8?style=for-the-badge">
  <img alt="Next.js" src="https://img.shields.io/badge/Framework-Next.js%2016%20App%20Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/UI-React%2019%20%7C%20Tailwind%20v4-61DAFB?style=for-the-badge&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/Language-TypeScript%20strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Auth%20%26%20Storage-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/ORM-Prisma%20%2B%20PostgreSQL-2D3748?style=for-the-badge&logo=prisma&logoColor=white">
  <img alt="Telegram" src="https://img.shields.io/badge/Bot-%40JomParttimeBot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white">
</p>

**Live Demo:** [https://jom-parttime.vercel.app](https://jom-parttime.vercel.app)

JomParttime turns informal event, promoter, and part-time gig work into a verified, portable career record. Built as a **Next.js App Router Modular Monolith** powered by **YTL AI Labs ILMU AI**, **Supabase**, **Prisma**, and server-side **`sharp`** watermarking.

---

## Table of Contents

- [Track & Problem Statement](#track--problem-statement)
- [Introduction](#introduction)
- [Live Deployment & Verification Status](#live-deployment--verification-status)
- [System Flow](#system-flow)
- [System Architecture](#system-architecture)
- [ILMU AI Integration](#ilmu-ai-integration)
- [Core Features](#core-features)
- [User Roles & Workflows](#user-roles--workflows)
- [Automation & Decision Logic](#automation--decision-logic)
- [Technical Stack](#technical-stack)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Demo Accounts](#demo-accounts)
- [Testing & Verification](#testing--verification)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Project Materials](#project-materials)
- [Future Improvements](#future-improvements)
- [Team Contributions](#team-contributions)
- [Notes for Evaluators & Judges](#notes-for-evaluators--judges)

---

## Track & Problem Statement

**Competition:** YTL AI Labs **ILMU AI** Hackathon
**Domain:** Future of Work · Gig Economy · Trust & Verified Reputation for Malaysian Part-Timers
**Solution Type:** Full-Stack Web App + ILMU AI Extraction Pipeline + Telegram Bot + Live-Camera Attendance Evidence + Public Work Passport

Malaysia's event crew, promoter, usher and brand-ambassador workforce runs on WhatsApp groups and Telegram channels. That creates five daily problems:

1. **Fragmented Job Discovery:** Shifts are scattered across dozens of chat groups, in English, Bahasa Melayu, Manglish and Chinese, with no structured search or filters.
2. **Unstructured Job Commitments:** "esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee" is a real job offer, but nobody turns it into a calendar entry. Dates, pay units (hourly / daily / total), dress codes and venues get lost.
3. **Double-Booking & Silent Schedule Changes:** Workers juggle marketplace shifts and chat offers with no unified calendar; last-minute "shift moved to 2pm" messages are easy to miss.
4. **No Proof of Attendance:** Payment disputes and "FFK" (no-show) accusations are settled by memory and screenshots that can be faked or reused from the gallery.
5. **No Portable Reputation:** Years of reliable work leave no verifiable record. Each new employer starts from zero, and talent ComCards must be retyped by hand.

**JomParttime** solves these with one closed loop, with **ILMU AI at the centre of every unstructured-input step**:
- **ILMU AI Job Capture:** Paste or forward a chat message or screenshot (web `/bot` or Telegram `@JomParttimeBot`) and ILMU AI extracts dates, MYT times, venue, pay rate and unit, dress code and reporting instructions into editable cards.
- **ILMU AI Schedule-Change Detection:** Follow-up messages are compared against the confirmed commitment to flag `RESCHEDULE`, `CANCELLATION`, `VENUE_CHANGE`, `PAY_CHANGE` or `INSTRUCTION_CHANGE`.
- **ILMU AI ComCard Parsing:** Upload a talent Composite Card (image or text) and ILMU AI fills name, headline, skills, languages, experience and optional measurements for the worker to confirm.
- **ILMU AI Employer Drafting:** Employers paste their own shift post and ILMU AI produces a `DRAFT` marketplace listing that is never auto-published.
- **Verified Evidence, Not Guesswork:** Live-camera check-in/out with server-side MYT watermark + SHA-256, PIC verification, mutual reviews, and a privacy-controlled public Work Passport.

---

## Introduction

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

### Role-Tailored Experiences
- **Worker:** Marketplace, ILMU AI job capture (`/bot`), unified calendar, live-camera attendance, reviews, ComCard-powered profile and a shareable Work Passport.
- **Employer / PIC:** Post and manage shifts, accept or reject applicants (with capacity and conflict guards), verify attendance evidence, review workers, and draft listings with ILMU AI.
- **Moderator:** Review the reported-review queue (`MODERATOR_EMAILS`) and uphold or remove reports.
- **Public visitor:** View a worker's Work Passport through a private share token; no account needed.

---

## Live Deployment & Verification Status

| Resource | Scope / Access | Status |
|---|---|---|
| **Production Web App** | [https://jom-parttime.vercel.app](https://jom-parttime.vercel.app) (Vercel, `hnd1` region co-located with Supabase) | Live |
| **Public Work Passport (demo)** | [`/passport/public/demo-aina-sofea`](https://jom-parttime.vercel.app/passport/public/demo-aina-sofea) | Live, no login required |
| **Telegram Bot** | `@JomParttimeBot` → `POST /api/webhooks/telegram` (secret-token verified) | Live (optional capture channel) |
| **ILMU AI** | `ILMU_API_BASE_URL/chat/completions`, model `ilmu-text`, server-side only | Primary AI provider |
| **Database** | Supabase PostgreSQL via Prisma (pooled `DATABASE_URL` + `DIRECT_URL` for migrations) | Migrations up to date |
| **Storage** | Supabase private buckets `comcards`, `attendance` (signed URLs only) | Live |
| **Automated tests** | `npm test` — 87 unit tests across 12 suites | **PASS** |
| **Static checks** | `npx tsc --noEmit`, `npm run lint`, `npm run build` | **PASS** |

---

## System Flow

```mermaid
flowchart TD
    subgraph INPUT["1. Unstructured Input"]
        WA["WhatsApp / Telegram job blast<br/>(EN · BM · Manglish · 中文)"]
        SS["Job screenshot"]
        CC["Talent ComCard / resume"]
        EP["Employer shift post"]
    end

    subgraph CHANNEL["2. Capture Channels"]
        WEB["Web /bot workspace"]
        TG["@JomParttimeBot<br/>Telegram webhook"]
        PROF["/profile ComCard upload"]
    end

    subgraph AI["3. ILMU AI (backend/services/ilmu.service.ts)"]
        EXT["extractExternalJobWithIlmu<br/>dates · MYT times · venue · pay · dress code"]
        CHG["detectScheduleChangeWithIlmu<br/>reschedule · cancel · venue · pay"]
        CMC["extractComCardWithIlmu<br/>skills · languages · experience"]
        ZOD["Zod schema validation<br/>+ timeout + optional Gemini fallback"]
    end

    subgraph HUMAN["4. Human Confirmation"]
        CONF["Worker edits & confirms<br/>PENDING_CONFIRMATION → CONFIRMED"]
        DRAFT["Employer reviews DRAFT listing"]
        PCONF["Worker confirms profile fields"]
    end

    subgraph CORE["5. Platform Core"]
        CAL["Conflict-free MYT calendar<br/>+ .ics export"]
        MKT["Marketplace · applications<br/>capacity & overlap guards"]
        ATT["Live-camera attendance<br/>sharp watermark + SHA-256"]
        PIC["PIC verify / flag"]
        REV["Bidirectional reviews"]
        PASS["Public Work Passport"]
    end

    WA --> WEB & TG
    SS --> WEB & TG
    CC --> PROF
    EP --> WEB & TG
    WEB & TG --> EXT
    TG --> CHG
    WEB --> CHG
    PROF --> CMC
    EXT & CHG & CMC --> ZOD
    ZOD --> CONF & DRAFT & PCONF
    CONF --> CAL
    DRAFT --> MKT
    PCONF --> PASS
    MKT --> CAL --> ATT --> PIC --> REV --> PASS
```

---

## System Architecture

```mermaid
flowchart LR
    subgraph CLIENT["Browser / Telegram"]
        UI["Next.js App Router pages<br/>(frontend/components)"]
        BOT["Telegram client"]
    end

    subgraph APP["Next.js on Vercel (Node runtime)"]
        RH["app/api/** route handlers<br/>thin: auth guard + Zod parse"]
        SVC["backend/services/*<br/>domain logic (server-only)"]
        ILMU["ilmu.service.ts<br/>ILMU AI client"]
        SHARP["sharp watermark + SHA-256"]
    end

    subgraph EXT["External Services"]
        ILMUAPI["YTL AI Labs ILMU AI<br/>/chat/completions"]
        GEM["Google Gemini<br/>(optional fallback)"]
        SUPA["Supabase Auth"]
        PG["Supabase PostgreSQL<br/>(Prisma)"]
        ST["Supabase Storage<br/>comcards · attendance"]
        TGAPI["Telegram Bot API"]
    end

    UI --> RH
    BOT --> TGAPI --> RH
    RH --> SVC
    SVC --> ILMU --> ILMUAPI
    ILMU -. on error/timeout .-> GEM
    SVC --> SHARP --> ST
    SVC --> PG
    RH --> SUPA
    SVC --> TGAPI
```

### Architecture Layers

| Layer | Folder | Responsibility |
|---|---|---|
| **Presentation** | `app/(dashboard)`, `app/(auth)`, `app/passport`, `frontend/components` | Server-rendered pages with streaming skeletons; client components never import Prisma or secrets |
| **API** | `app/api/**/route.ts` | Thin REST handlers: `requireRole`, Zod parsing, uniform `{ success, data / error }` envelope |
| **Domain services** | `backend/services` | Jobs, applications, captures, calendar, attendance, reviews, passport, notifications, Telegram, ILMU AI |
| **Shared rules** | `shared/validations`, `shared/lib`, `shared/constants` | Isomorphic Zod schemas, pure business rules (overlap, transitions, redaction), MYT helpers |
| **Persistence** | `prisma/` | Schema, migrations, SQL CHECK constraints, idempotent demo seed |

---

## ILMU AI Integration

ILMU AI is the **only primary AI provider** in JomParttime. Every place where the system turns free-form human input into structured data goes through ILMU AI, and every result is reviewed by a human before it changes anything.

### Where ILMU AI is called

| # | Capability | ILMU function (`backend/services/ilmu.service.ts`) | Called from (service) | Entry points (API / UI) | Output (Zod-validated) |
|---|---|---|---|---|---|
| 1 | **External job extraction** (text or screenshot) | `extractExternalJobWithIlmu` | `capture.service.ts` | `POST /api/ai/job-extraction`, `POST /api/captures`, `POST /api/captures/batch`, `POST /api/captures/[id]/extract` · UI: `/bot` (`ChatCaptureInput`, `ExtractionPreviewCard`) | Title, MYT dates & times (multi-day ranges), venue/address, `HOURLY` / `DAILY` / `TOTAL` pay, dress code, reporting instructions, confidence |
| 2 | **Telegram job capture** | `extractExternalJobWithIlmu` | `telegram.service.ts` | `POST /api/webhooks/telegram` · `@JomParttimeBot` (worker mode) | Grouped `PENDING_CONFIRMATION` captures, shown back in Telegram and on `/bot` |
| 3 | **Schedule-change detection** | `detectScheduleChangeWithIlmu` | `capture.service.ts`, `telegram.service.ts` | `POST /api/ai/change-detection`, follow-up messages on the bot · UI: `ScheduleDiffCard` | `changeType` (`RESCHEDULE`, `CANCELLATION`, `VENUE_CHANGE`, `PAY_CHANGE`, `INSTRUCTION_CHANGE`, `NO_CHANGE`, `UNKNOWN`) plus before/after diff |
| 4 | **ComCard / resume parsing** | `extractComCardWithIlmu` | `comcard.service.ts` | `POST /api/ai/comcard` (file stored first via `POST /api/profile/worker/comcard`) · UI: `/profile` (`ComCardUpload`, `ComCardReviewForm`) | Full name, headline, skills, languages, experience list, optional height/weight, introduction, portfolio references |
| 5 | **Employer shift drafting** | `extractExternalJobWithIlmu` | `employer-bot.service.ts`, `telegram.service.ts` | `POST /api/bot/employer`, `@JomParttimeBot` employer mode (`/start emp_<id>`) · UI: `/bot` (`EmployerBotWorkspace`) | A `DRAFT` job listing (never auto-published) |

### How a request flows through ILMU AI

```text
User text / image
   │
   ▼
optimizeUserContent()      → images resized with sharp to keep token usage low
   │
   ▼
callIlmuJson()             → POST {ILMU_API_BASE_URL}/chat/completions
   │                         model = ILMU_MODEL (default "ilmu-text"), temperature 0.1,
   │                         system prompt per task + multimodal user content
   │                         AbortController timeout (15 s per task; ILMU_TIMEOUT_MS override)
   ▼
JSON parse + schema.safeParse()  → reject anything that doesn't match the Zod contract
   │
   ├── success → typed result → saved as PENDING_CONFIRMATION / DRAFT / profile preview
   └── failure → IlmuServiceError
                 ├── GOOGLE_API_KEY set → Gemini fallback (same prompt + same Zod schema)
                 └── otherwise          → friendly "enter your details manually" message
```

### Prompting rules (enforced in the system prompts)

- Understand **English, Bahasa Melayu, Manglish and Chinese**, and Malaysian shorthand such as "esok", "lusa", "confirm ah", "RM13/hr".
- Resolve relative dates against a **reference time in `Asia/Kuala_Lumpur` (MYT, UTC+8)** passed in by the server.
- **Extract only what is stated.** Missing fields stay `null` / `[]`; the model must not invent height, weight, languages, pay or venues.
- A ComCard is always treated as a **worker profile, never a job ad**.
- Every response sets `requiresUserConfirmation: true`; nothing is written to the calendar, profile or marketplace until a human confirms.

### Safety, cost and reliability controls

| Control | Where | Why |
|---|---|---|
| Server-side only API key | `ILMU_API_KEY` read only in `backend/` | The key never reaches the browser |
| Strict Zod output contracts | `shared/validations/*`, `schema.safeParse` in `callIlmuJson` | Malformed AI output can't corrupt data |
| Per-call timeout | `AbortController` (15 s per task, configurable) | Meets the NFR-04 target of under 15 s for ordinary inputs |
| Image down-scaling | `optimizeDataUrlForAi` (sharp → JPEG) | Faster responses and fewer tokens |
| Optional fallback | Gemini, only when ILMU errors or times out | Demo keeps working if the ILMU endpoint is slow |
| Mock mode | `ILMU_USE_MOCK=true` (local only) | Deterministic local development without spending tokens; **must be `false` in production/demo** |
| Human confirmation | `PENDING_CONFIRMATION` → `CONFIRMED`, `DRAFT` → `OPEN`, profile review form | AI suggests, people decide |
| Source retention | `JobCapture.originalText` / source reference kept with each capture | Traceability for FR-04.11 |

### Requirement coverage delivered by ILMU AI

| Requirement | Description | Delivered by |
|---|---|---|
| FR-02.3 – FR-02.7 | ComCard extraction with worker review and confirmation | `extractComCardWithIlmu` + `/profile` |
| FR-04.1 – FR-04.10 | Paste / screenshot capture, dates, venue, pay, dress code, schedule changes, edit + confirm | `extractExternalJobWithIlmu`, `detectScheduleChangeWithIlmu` + `/bot`, Telegram |
| FR-04.11 | Retain source references | Captures store the original message |
| NFR-04 | AI extraction under 15 s for ordinary inputs | Per-call timeout + image optimisation |

---

## Core Features

## Key Features

- **ComCard AI Parsing (`/profile`):** Upload a talent Composite Card (PDF/image) and let ILMU AI extract skills, languages, bio, and optional measurements for worker confirmation.
- **Dual-Role `@JomParttimeBot` & `/bot`:**
  - **Worker Mode:** Forward English, Bahasa Melayu, Manglish, or Chinese job chats/screenshots (including multi-day ranges & `HOURLY`/`DAILY`/`TOTAL` pay cues) → grouped `PENDING_CONFIRMATION` cards with inline editing and schedule-diff detection.
  - **Employer / PIC Mode:** Link via `/start emp_<id>` to turn pasted shift posts into `DRAFT` listings (never auto-published) and check `/roster` on Telegram.
- **Conflict-Free Unified Calendar (`/calendar`):** Merges accepted marketplace shifts and external bot commitments in `Asia/Kuala_Lumpur` (MYT, UTC+8) using half-open interval overlap checks, 60-minute travel buffer warnings, and RFC 5545 `.ics` export.
- **Compulsory Live Camera Attendance (`/attendance/[applicationId]`):** Live `getUserMedia` camera capture only (no gallery upload fallback), server MYT timestamp, `sharp` + SVG watermark overlay, raw SHA-256 hash, private Supabase Storage, and PIC `VERIFIED` / `FLAGGED_FOR_REVIEW` inspection.
- **Bidirectional Reviews & Moderation (`/reviews`):** Unlocked post-checkout (`CHECKED_OUT` / `VERIFIED`), with recipient-only reporting (`FR-07.10`) and a `MODERATOR_EMAILS`-gated moderation queue (`FR-07.11`) supporting `UPHELD` and `REMOVED`.
- **Privacy-First Public Work Passport (`/passport` & `/passport/public/[token]`):** Aggregated strictly from PIC-verified shifts and published employer reviews, with master public toggle and per-section visibility switches (`Skills & Languages`, `Reviews & Endorsements`, `Verified Shift History`) enforced server-side (`FR-08.8`), zero PII/GPS/photos exposed.

### Additional Platform Features

- **Marketplace with Advanced Filters (`/marketplace`):** Search text, location, category, single date or date range, pay range and sort. Job detail pages show seats left, overlap warnings and an acknowledgement checkbox before applying.
- **Capacity-Safe Hiring (`/employer/jobs/[id]`):** Employers cannot accept more workers than `requiredWorkers` (`JOB_FULL`) or accept after a shift has ended (`JOB_ENDED`); ownership is checked on every job and applicant action.
- **Application Journey Tracking (`/applications`):** Applied → Selected → Checked in → Checked out → Verified, with filters, withdraw, and a mutual cancellation request for accepted shifts.
- **Role Dashboards (`/dashboard`):**
  - *Worker:* passport completion, rating and hit-rate rings, next-14-days timeline, verified-hours chart, application journeys, upcoming conflicts.
  - *Employer:* seat fill, attendance verification rate, worker rating, hiring funnel, applications-per-day chart, rating distribution, pending verifications.
- **In-App Notifications:** Application status changes, shift reminders, schedule conflicts and attendance updates (FR-10.1 – FR-10.4).
- **Experience Network & Charts:** Interactive passport graph of employers and roles, monthly verified-hours bars, endorsement and rating breakdowns.
- **Private Review Data:** Worker reviews are only visible to the worker, employers they applied to, or the public when the passport and reviews section are public.

---

## User Roles & Workflows

| Role | Can do | Cannot do |
|---|---|---|
| **Worker** | Browse/apply, capture external jobs with ILMU AI, manage calendar, check in/out with live camera, review employers, manage passport visibility | Post jobs, verify their own attendance, see other workers' private data |
| **Employer / PIC** | Create/edit/close jobs, ILMU AI shift drafting, accept/reject applicants, verify or flag attendance, review workers | Accept beyond capacity, edit other employers' jobs, auto-penalise workers |
| **Moderator** | Uphold or remove reported reviews | Edit review content |
| **Public** | View a shared Work Passport | See contact details, GPS, photos or hidden sections |

### 1. Worker Workflow
1. Register → upload ComCard → **ILMU AI** pre-fills the profile → confirm.
2. Find shifts in `/marketplace` **or** paste a chat offer into `/bot` / forward it to `@JomParttimeBot` → **ILMU AI** extracts → edit & confirm.
3. `/calendar` shows marketplace and external shifts together and warns on overlaps; **ILMU AI** flags later schedule changes.
4. On shift day: `/attendance/[applicationId]` live-camera check-in and check-out.
5. After PIC verification: review the employer; verified hours and ratings appear on the Work Passport.

### 2. Employer / PIC Workflow
1. Set up the company profile at `/employer/profile`.
2. Post a shift at `/employer/jobs/new` **or** paste a shift post into `/bot` → **ILMU AI** creates a `DRAFT` → review → publish.
3. Review applicants (ratings, verified shifts, ComCard, WhatsApp link) → accept / reject.
4. Verify or flag attendance evidence at `/employer/jobs/[id]/attendance`.
5. Review each worker after the shift.

### 3. Moderator Workflow
1. Recipients report unfair reviews from `/reviews`.
2. Moderators (emails in `MODERATOR_EMAILS`) open the queue and choose `UPHELD` or `REMOVED`.

---

## Automation & Decision Logic

### 1. Capture Confirmation Lifecycle

| Step | Status | Who acts | Effect |
|---|---|---|---|
| Message / screenshot received | — | Worker / Telegram | Sent to ILMU AI |
| ILMU AI returns valid JSON | `PENDING_CONFIRMATION` | System | Card shown for review, nothing on calendar yet |
| Worker edits & confirms | `CONFIRMED` | Worker | Added to calendar, conflict check runs |
| Worker discards | `CANCELLED` | Worker | Hidden |
| Follow-up message changes schedule | diff card | ILMU AI + Worker | Worker accepts or ignores the change |

### 2. Application Decision Guards

| Condition | Result |
|---|---|
| Job not OPEN or already started | Apply rejected |
| Duplicate application | Rejected (`@@unique([jobId, workerId])`) |
| Overlap with another commitment | Requires explicit acknowledgement |
| Accept when accepted count ≥ `requiredWorkers` | `409 JOB_FULL` |
| Accept after shift end | `409 JOB_ENDED` |
| Reject / withdraw an accepted shift | Mutual cancellation request required |

### 3. Attendance & Review Unlock

| Attendance state | Reviews | Passport |
|---|---|---|
| `NOT_STARTED` / `CHECKED_IN` | Locked | Not counted |
| `CHECKED_OUT` | Unlocked (both directions) | Not counted yet |
| `VERIFIED` by PIC | Unlocked | Counts toward shifts, hours, ratings |
| `FLAGGED_FOR_REVIEW` | Unlocked | Not counted |

---

## Technical Stack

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

### Backend
- Next.js Route Handlers (Node runtime) with role guards from `backend/auth`
- Prisma 6 (`relationJoins` preview) on Supabase PostgreSQL with SQL CHECK constraints
- Zod 4 validation on every request body and every ILMU AI response

### Frontend
- React 19 Server Components with Suspense streaming and per-route `loading.tsx` skeletons
- Tailwind CSS v4 design tokens from `DESIGN.md`, `sonner` toasts, `next-themes`
- Accessible 44 px touch targets, `aria-label`s on charts and rating controls

### AI & Media
- **YTL AI Labs ILMU AI** (`ilmu-text`) via OpenAI-compatible `/chat/completions`, multimodal text + image
- Optional Google Gemini (`gemini-2.5-flash`) fallback with the same prompts and schemas
- `sharp` for image optimisation and attendance watermarking, Node `crypto` SHA-256 evidence hashing

### Integrations
- Telegram Bot API webhook (`@JomParttimeBot`) for worker and employer capture
- Supabase Auth (email + password) and private Storage with signed URLs
- RFC 5545 `.ics` calendar export

---

## Installation & Setup

### Prerequisites
- Node.js 20+ and npm
- A Supabase project (PostgreSQL, Auth, Storage buckets `comcards` and `attendance`)
- A YTL AI Labs **ILMU AI** API key
- Optional: Telegram bot token, Google AI key for fallback

## Local Setup & Verification

```sh
cp .env.example .env.local
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Then open `http://localhost:3000`.

> Demo dates are relative to the day the seed runs (e.g. "tomorrow's" shift). Re-run `npx prisma db seed` shortly before a live demo.

### Telegram webhook (optional)

```sh
curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  --form-string "url=https://<your-domain>/api/webhooks/telegram" \
  --form-string "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL used for links (e.g. passport share URL) |
| `MODERATOR_EMAILS` | Yes | Comma-separated emails allowed to moderate reviews |
| `DATABASE_URL` / `DIRECT_URL` | Yes | Supabase pooled and direct PostgreSQL URLs for Prisma |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase client |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-side storage and seed (never exposed to the browser) |
| `ILMU_API_BASE_URL` | Yes | ILMU AI endpoint, e.g. `https://api.ilmu.ai/v1` |
| `ILMU_API_KEY` | Yes | ILMU AI key (server-side only) |
| `ILMU_MODEL` | No | Defaults to `ilmu-text` |
| `ILMU_TIMEOUT_MS` | No | Override the AI timeout |
| `ILMU_USE_MOCK` | No | `true` only for local token-free development; `false` in production/demo |
| `GOOGLE_API_KEY` / `GEMINI_MODEL` | No | Optional fallback when ILMU AI errors or times out |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_WEBHOOK_SECRET` / `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | No | Telegram capture bot |

See `.env.example` for the full template.

---

## Demo Accounts

Run `npx prisma db seed` to provision both Supabase Auth and Prisma database records for the demo accounts below (along with verified shifts, reviews, bot captures, and marketplace listings in `Asia/Kuala_Lumpur` time):

| Role | Email | Password | Profile / Showcase Highlight |
| :--- | :--- | :--- | :--- |
| **Demo Worker (Showcase)** | `demo-worker@jomparttime.my` | `DemoWorker123!` | Aina Sofea binti Ahmad — 50.5 verified hrs, 7 shifts, 4.6★, Public Passport [`/passport/public/demo-aina-sofea`](https://jom-parttime.vercel.app/passport/public/demo-aina-sofea) |
| **Demo Employer / PIC (Showcase)** | `demo-employer@jomparttime.my` | `DemoEmployer123!` | Hafiz Rahman — KL Experiential Events Sdn Bhd (PIC verify, mutual review, applicant review, draft bot job) |
| **Supporting Crew** | `demo-crew@jomparttime.my` | `DemoWorker123!` | Marcus Lim Jun Jie — Pending applicant on tomorrow's Mid Valley shift and the TTDI fun run |
| **Worker (Legacy)** | `worker@jomparttime.my` | `worker123` | Daniel Tan Wei Ming (Bilingual Event Crew & Brand Ambassador) |
| **Employer / PIC (Legacy)** | `employer@jomparttime.my` | `employer123` | Aina Razak — KL Events & Experiential Sdn Bhd |

Sign in at `/login` or create a new account at `/register`.

The seed also creates verified history from July to December with mixed 2–5★ reviews in both directions, applications spread over the last two weeks, and upcoming shifts with partially filled seats, so every dashboard chart has data.

### Live Showcase Walkthrough
- **Worker Flow (`demo-worker@jomparttime.my`):**
  1. `/dashboard` & `/passport/public/demo-aina-sofea` — Rich verified hours chart, 4.6★ rating, Experience Network, and per-section privacy toggles.
  2. `/marketplace` — *One Utama Fashion Roadshow Promoter* triggers a live **Calendar Conflict Warning** against tomorrow's confirmed *Mid Valley* shift; *Suria KLCC Brand Ambassador* is conflict-free for live **Apply**.
  3. `/calendar` — Shows both `Marketplace` and `External Chat` (*TRX Mall*) shifts side-by-side + `.ics` export.
  4. `/bot` — Pending Manglish Telegram capture (`"esok 2pm-9pm Bukit Bintang confirm ah..."`) ready for **Edit / Confirm / Conflict Alert**. *(ILMU AI)*
  5. `/attendance` — Tomorrow's *Mid Valley Megamall Event Crew* ready for live camera Check-In; `/reviews` has *Pavilion KL* ready for **To review**.
  6. `/profile` — Upload a ComCard image and watch **ILMU AI** pre-fill skills and languages for confirmation. *(ILMU AI)*
- **Employer / PIC Flow (`demo-employer@jomparttime.my`):**
  1. `/employer/jobs/[id]/attendance` — Verify *Pavilion KL Weekend Pop-Up Crew* (`CHECKED_OUT`, `PENDING`).
  2. `/employer/jobs/[id]` — Review *Marcus Lim* (`PENDING`) on *Mid Valley Megamall Event Crew* with `wa.me` PM + Accept/Reject.
  3. `/reviews` — Submit mutual review for *Pavilion KL*.
  4. `/bot` — Edit & publish *IOI City Mall Weekend Booth Crew* (`DRAFT` → `OPEN`), or paste a new shift post for **ILMU AI** to draft. *(ILMU AI)*

### Suggested 3-minute ILMU AI demo script
1. Worker `/bot` → paste `esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee` → ILMU AI card appears with date, time, venue, pay and dress code → **Confirm**.
2. Paste `sorry shift tukar 2pm-9pm` → ILMU AI flags a `RESCHEDULE` diff → accept the change.
3. `/calendar` → the shift is there, with a conflict warning if it overlaps.
4. Employer `/bot` → paste a shift post → ILMU AI creates a `DRAFT` → publish to the marketplace.

---

## Testing & Verification

### Verification Suite (87/87 tests passing)

```sh
npm test && npx tsc --noEmit && npm run lint && npm run build
```

| Suite (`tests/`) | Covers |
|---|---|
| `capture-dates`, `capture-grouping`, `pay-utils`, `telegram` | ILMU AI capture post-processing: MYT dates, multi-day grouping, pay units, Telegram parsing |
| `calendar` | Half-open overlap checks, travel buffers, `.ics` export |
| `attendance` | Check-in/out rules, verified-hour calculation |
| `job-rules` | Job status transitions, apply/decide guards |
| `review`, `review-rules` | Unlock rules, one review per shift, reporting |
| `passport`, `passport-rules` | Aggregation from verified data, section redaction |
| `viz-math` | Dashboard chart bucketing in MYT |

Manual QA in the running app covers sign in/out, apply (with overlap acknowledgement), withdraw, filters, notifications, passport toggles, search, review submission, post/edit/delete a draft job, accept/reject, and PIC verification, checked at 375 / 768 / 1024 / 1280 px.

---

## API Reference

All endpoints return `{ success: true, data }` or `{ success: false, error: { code, message } }`.

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create a Worker or Employer account |
| POST | `/api/auth/login` · `/api/auth/logout` | Session sign in / out |
| GET | `/api/auth/session` | Current user |

### ILMU AI
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/job-extraction` | **ILMU AI** — extract a job from text or a screenshot |
| POST | `/api/ai/change-detection` | **ILMU AI** — detect schedule changes against a commitment |
| POST | `/api/ai/comcard` | **ILMU AI** — parse a ComCard / resume |
| POST | `/api/captures` · `/api/captures/batch` | Create captures and run **ILMU AI** extraction |
| POST | `/api/captures/[id]/extract` | Re-run **ILMU AI** on a capture |
| POST | `/api/captures/[id]/confirm` · `/cancel` | Human confirmation / discard |
| POST | `/api/bot/employer` | **ILMU AI** employer shift drafting |
| POST | `/api/webhooks/telegram` | Telegram updates → **ILMU AI** capture |

### Jobs & Applications
| Method | Endpoint | Description |
|---|---|---|
| GET / POST | `/api/jobs` | List open jobs (filters) / create job |
| GET / PUT / DELETE | `/api/jobs/[id]` | Job detail / update / close or delete draft |
| POST | `/api/jobs/[id]/apply` | Apply (with conflict acknowledgement) |
| GET | `/api/jobs/[id]/applications` | Applicants (owner only) |
| PATCH | `/api/applications/[id]/status` | Accept / reject / withdraw |
| POST | `/api/applications/[id]/cancel-request` | Mutual cancellation |
| GET | `/api/applications/my` | Worker's applications |

### Calendar, Attendance & Notifications
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/calendar` · `/api/calendar/export` | Unified calendar / `.ics` |
| POST | `/api/calendar/check-conflict` | Overlap check |
| POST | `/api/attendance/[id]/check-in` · `/check-out` | Live-camera evidence upload |
| POST | `/api/attendance/[id]/verify` · `/flag` | PIC decision |
| GET | `/api/notifications` | In-app notifications |

### Reviews & Passport
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/reviews` | Submit review |
| GET | `/api/reviews/eligibility/[attendanceId]` | Can the caller review this shift? |
| GET | `/api/reviews/worker/[workerId]` · `/employer/[employerId]` | Published reviews (visibility-checked) |
| POST | `/api/reviews/[id]/report` · `/moderate` | Report / moderate |
| GET | `/api/passport/me` · `/api/passport/public/[token]` | Own / public passport |
| PATCH | `/api/passport/settings` | Visibility toggles |

---

## Project Structure

```text
JomParttime/
├── app/
│   ├── (auth)/                 # /login, /register
│   ├── (dashboard)/            # dashboard, marketplace, applications, calendar, bot,
│   │                           # attendance, reviews, passport, profile, employer/*
│   ├── passport/public/[token] # Public Work Passport (no login)
│   └── api/                    # REST route handlers (ai, captures, jobs, reviews, ...)
├── backend/
│   ├── auth/                   # Session + role guards
│   ├── db/                     # Prisma client
│   ├── supabase/               # Server / admin clients
│   └── services/
│       ├── ilmu.service.ts     # ILMU AI client, prompts, schemas, fallback
│       ├── capture.service.ts  # Job capture + schedule changes (ILMU AI)
│       ├── comcard.service.ts  # ComCard parsing (ILMU AI)
│       ├── employer-bot.service.ts # Employer drafting (ILMU AI)
│       ├── telegram.service.ts # @JomParttimeBot (ILMU AI)
│       └── job / review / passport / attendance / calendar / dashboard ...
├── frontend/components/        # bot, calendar, attendance, marketplace, reviews,
│                               # passport, profile, layout, viz, ui
├── shared/                     # Zod validations, pure rules, constants, types
├── prisma/                     # schema.prisma, migrations, sql, seed.ts
├── tests/                      # tsx --test unit suites
├── docs/                       # REQUIREMENTS.md (SRS), IMPLEMENTATION.md
├── DESIGN.md                   # Design tokens & UI rules
├── AGENTS.md · CONTRIBUTING.md # Architecture boundaries & PR checks
└── team_log.md                 # Per-task engineering log
```

---

## Project Materials

- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) — full SRS: problem statement, personas, FR-01 – FR-10, NFRs
- [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md) — implementation blueprint
- [DESIGN.md](DESIGN.md) — colours, typography, components
- [team_log.md](team_log.md) — dated record of every task, files touched and validation results

---

## Future Improvements

### 1. WhatsApp Business Capture
Add a WhatsApp Business API channel next to Telegram so the most common Malaysian job-blast source feeds ILMU AI directly.

### 2. ILMU AI Shift Matching
Use ILMU AI to rank marketplace shifts against a worker's ComCard skills, languages and verified history, with explanations the worker can read.

### 3. Voice-Note Capture
Transcribe voice notes from PICs ("tomorrow change to 2pm ya") and route them through the same extraction and change-detection pipeline.

### 4. Payment Tracking
Record promised vs. received pay per verified shift, building on the same evidence trail to resolve late-payment disputes.

### 5. Offline-Friendly PWA
Cache the day's shift, venue and check-in screen so workers in basement halls can still open their attendance flow.

### 6. Multi-PIC Teams (FR-09.7)
Let one employer assign several PICs per event, each verifying their own crew.

---

## Team Contributions

| Member | Role | Main areas |
|---|---|---|
| **P1** | Core infrastructure, AI & attendance | Auth & onboarding, Prisma schema & migrations, **ILMU AI service** (`ilmu.service.ts`), ComCard parsing, `/bot` capture & Telegram bot, calendar, live-camera attendance & watermarking, shared rules |
| **P2** | Marketplace, reputation & experience | Landing page & layout, dashboards, marketplace & applications, employer jobs & profile, reviews & moderation, Work Passport & public page, demo data, FR/NFR audit & QA |

See [team_log.md](team_log.md) for the detailed, dated contribution record.

---

## Notes for Evaluators & Judges

1. **ILMU AI is load-bearing, not decorative.** Five product flows (job capture, Telegram capture, schedule-change detection, ComCard parsing, employer drafting) depend on ILMU AI, all through one audited client in `backend/services/ilmu.service.ts`.
2. **Malaysian-first language handling.** Prompts are written for English, Bahasa Melayu, Manglish and Chinese, with MYT-anchored date resolution for words like "esok" and "lusa".
3. **AI suggests, people decide.** Every ILMU AI result is Zod-validated and lands in a confirmation state; nothing reaches the calendar, profile or marketplace without a human click.
4. **Evidence over accusations.** Attendance is proven with live-camera photos, server timestamps, watermarks and SHA-256 hashes, and the platform never auto-punishes workers.
5. **Privacy by default.** The public Work Passport shows only PIC-verified data, hides sections server-side, and never exposes contact details, GPS or photos.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for architecture boundaries and pre-PR checks.
