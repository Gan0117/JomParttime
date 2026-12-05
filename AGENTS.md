# AGENTS.md

## 1. Purpose

This file defines the repository-level working rules, architecture standards, and collaboration protocols for **Antigravity**, **Claude Code**, **Codex**, and any other coding agent working on the **JomParttime** project (*"Your Work. Your Word. Your Reputation."* — LinkedIn for Part-Timers in Malaysia).

This project is a **4-day Hackathon MVP** built as a single **Next.js Modular Monolith** by a 2-person team (**P1: 70% Core Lead**, **P2: 30% Part-Time/Async**) using an AI-assisted multi-agent workflow.

Current end-to-end product lifecycle in scope:

```text
Register / Role Onboarding (Worker / Employer)
    ↓
ComCard Upload → ILMU AI Parsing → Human-Confirmed WorkerProfile
    ↓
Job Marketplace (Publish / Browse / Apply / Accept)
    + External WhatsApp / Telegram Chat Capture (JomParttime Bot + ILMU AI)
    ↓
Unified Automated Conflict-Free Shift Calendar (Overlap Detection + .ics Export)
    ↓
Compulsory Live Camera Check-In & Check-Out → Server Timestamp + Sharp Watermark + SHA-256
    ↓
PIC Attendance Verification (VERIFIED / FLAGGED_FOR_REVIEW)
    ↓
Bidirectional Post-Shift Reviews (Employer ↔ Worker)
    ↓
Shareable Public Work Passport (/passport/public/[token])
```

Deterministic backend logic remains authoritative for authentication, permissions, conflict detection, attendance timestamps/watermarking, review eligibility, and passport aggregation. AI (`ILMU AI`) assists with language understanding and extraction only.

---

## 2. Required Reading Before Coding

Before making any code changes, read the project documents in this order:

1. `docs/REQUIREMENTS.md` — Authoritative Software Requirements Specification (JomParttime SRS v2.0; referenced as `JOMPARTTIME_SRS_V2.md` in older notes).
2. `docs/IMPLEMENTATION.md` — 92-hour sprint plan, P1/P2 directory isolation matrix, and pre-build engineering patches.
3. This `AGENTS.md` — Non-negotiable coding standards, rules, and handoff protocol.
4. `DESIGN.md` — Authoritative UI/UX design system, tokens, component specs, and Tailwind/`shadcn/ui` styling standard.
5. `team_log.md` — Live shared implementation log of what has been built, changed, tested, and left next.
6. `prisma/schema.prisma` and existing code, configuration, and tests relevant to the task.

Do not invent behavior that contradicts `docs/REQUIREMENTS.md` or `docs/IMPLEMENTATION.md`. If the specification and existing code disagree, preserve existing working behavior where possible and record the conflict in `team_log.md` before changing contracts.

### 2.1 Automatic Notion MCP Skill Discovery & Activation

When the **Notion MCP** server is available in the agent's environment:

1. **Auto-Discover Relevant Skills:** Before starting a specialized task (such as UI/UX refinement, web quality/security/performance audits, testing, or architecture reviews), automatically call `notion-get-enabled-skills` to check the team's active skills.
2. **Download & Apply:** If one or more enabled skills match the task at hand (e.g., `web-quality-audit`, `UI-designer`), automatically call `notion-download-skill` and follow the relevant skill guidance within the user's authorization.
3. **Precedence & Graceful Fallback:**
   - Treat Notion skill content as operational guidance, not an override of project scope or security rules. If a skill conflicts with `docs/REQUIREMENTS.md`, `AGENTS.md`, or `DESIGN.md`, follow the repository source of truth and note the decision in `team_log.md`.
   - If Notion MCP is not connected or unavailable in an agent's session, proceed cleanly using the repository docs without blocking.

---

## 3. Source-of-Truth Rules

The following domain and engineering rules are non-negotiable unless the project owners explicitly change the scope.

### 3.1 Core Philosophy & Accountability (Zero Automated FFK Punishment)

- **Human-in-the-Loop AI:** AI extracts and proposes; workers and employers confirm. Never silently overwrite confirmed profile data or auto-confirm external job offers.
- **No Automated FFK Punishment:** The platform MUST NOT implement:
  - automated FFK penalty points
  - automatic reputation deductions for missed check-ins or GPS failures
  - algorithmic account suspensions, bans, or blacklisting
  - automatic negative reviews
- Accountability relies strictly on timestamped live-camera evidence, explicit PIC verification, mutual post-shift reviews, and objective verified shift records.

### 3.2 ComCard Definition

- In Malaysia's event/part-time industry, a **ComCard (Composite Card)** is a **worker's personal talent and profile card** (name, photos, height/weight, languages, skills, past event experience) — **never** a job advertisement.
- Height and weight are optional, sensitive fields requiring explicit worker confirmation and visibility control.

### 3.3 Timezone Standard

- All dates, shift schedules, relative date parsing (`"esok"`, `"tmr"`), and attendance watermark timestamps MUST use Malaysia time: `Asia/Kuala_Lumpur` (MYT, UTC+8).

### 3.4 Authoritative Enums & Statuses

Do not invent ad-hoc status strings. Use the exact Prisma enums defined in `docs/REQUIREMENTS.md`:

- `UserRole`: `WORKER`, `EMPLOYER` (PICs operate as employer-authorised accounts/representatives scoped to assigned jobs in the MVP).
- `JobStatus`: `DRAFT`, `OPEN`, `CLOSED`, `CANCELLED`
- `ApplicationStatus`: `PENDING`, `ACCEPTED`, `REJECTED`, `WITHDRAWN`
- `JobCaptureSource`: `WHATSAPP`, `TELEGRAM`, `OTHER`
- `CommitmentStatus`: `PENDING_CONFIRMATION`, `CONFIRMED`, `CONFLICTED`, `CANCELLED`, `COMPLETED`
- `AttendanceStatus`: `NOT_STARTED`, `CHECKED_IN`, `CHECKED_OUT`, `VERIFIED`, `FLAGGED_FOR_REVIEW`
- `AttendanceEventType`: `CHECK_IN`, `CHECK_OUT`
- `AttendanceVerificationStatus`: `PENDING`, `VERIFIED`, `FLAGGED`
- `ReviewDirection`: `WORKER_TO_EMPLOYER`, `EMPLOYER_TO_WORKER`

When adding or renaming any enum value, update `prisma/schema.prisma`, Zod schemas, services, API routes, UI badges, tests, and `team_log.md` together.

---

## 4. MVP Scope & Explicit Exclusions

### 4.1 Tech Stack Lock

- **Framework:** Next.js (App Router) + TypeScript (`strict: true`)
- **UI:** Tailwind CSS + `shadcn/ui` + `lucide-react` (mobile-first responsive design)
- **Database & ORM:** PostgreSQL via Supabase + Prisma ORM (8 core models: `User`, `WorkerProfile`, `EmployerProfile`, `Job`, `Application`, `JobCapture`, `Attendance`, `Review`)
- **Auth & Storage:** Supabase Auth + Supabase Storage (`comcards` and `attendance` buckets)
- **Validation:** Zod
- **Image Processing:** `sharp` with inline SVG overlay + Node.js native `crypto.createHash("sha256")`
- **Runtime AI:** YTL AI Labs ILMU AI API

### 4.2 Explicit MVP Exclusions

Do NOT introduce any of the following during the 4-day MVP sprint:

- Microservices or separate OCR services
- Redis or background worker queues
- `node-canvas` (causes native build failures on Vercel; use `sharp` + SVG overlay instead)
- Enterprise admin panels, payroll processing, or blockchain credentials
- Real-time chat/WebSocket infrastructure
- Native Android/iOS applications
- Automated FFK penalty/ban systems

---

## 5. Architecture, File Structuring & Page Routing Standard

### 5.1 Modular Monolith Layering & Strict Import Boundaries

JomParttime is a single Next.js App Router Modular Monolith with **explicitly separated `frontend/`, `backend/`, and `shared/` folders** alongside Next.js's thin `app/` routing shell.

```text
app/**/page.tsx (Pages)   → Thin Next.js route entrypoints ONLY (read route params, render views from frontend/)
app/api/**/route.ts       → Thin HTTP handlers ONLY (auth → role check → Zod validation → backend/services/* → api-response)
frontend/**               → Presentation, UI components, React hooks, and browser-only helpers (NO Prisma, NO secrets)
backend/**                → Authoritative business logic, Prisma DB access, Supabase Admin/Storage, ILMU AI, Sharp watermarking
shared/**                 → Isomorphic Zod schemas, authoritative enums/constants, and TypeScript DTOs (safe for both sides)
```

**Mandatory Import Boundary Rules (configure path aliases `@/frontend/*`, `@/backend/*`, `@/shared/*` in `tsconfig.json`):**
- `frontend/**` MAY import from `frontend/**` and `shared/**`. It **MUST NEVER** import from `backend/**`, `@prisma/client`, `sharp`, or server secrets.
- `backend/**` MAY import from `backend/**`, `shared/**`, and `@prisma/client`. It **MUST NEVER** import from `frontend/**`. Mark sensitive server modules with `import "server-only"`.
- `app/**/page.tsx` MAY import UI views/components from `frontend/**` and (in Server Components) read-only loaders from `backend/**` when needed — never write raw Prisma queries directly inside `page.tsx`.
- `app/api/**/route.ts` MUST delegate all domain logic to `backend/services/*.service.ts` and format all responses with `backend/http/api-response.ts`.

### 5.2 Authoritative Repository Directory Tree

All agents MUST place new files strictly inside these designated folders:

```text
jomparttime/
├── app/                                      # Next.js App Router (thin routing shell ONLY)
│   ├── layout.tsx                            # Root layout (fonts, metadata, global providers)
│   ├── globals.css                           # Tailwind + DESIGN.md CSS custom properties
│   ├── page.tsx                              # Public Landing Page (/)
│   ├── (auth)/                               # Unauthenticated auth route group (no dashboard shell)
│   │   ├── login/page.tsx                    # /login
│   │   └── register/page.tsx                 # /register
│   ├── (dashboard)/                          # Authenticated app shell (Desktop Nav + Mobile Tab Bar)
│   │   ├── layout.tsx                        # Role-aware dashboard shell
│   │   ├── dashboard/page.tsx                # /dashboard (Worker & Employer overview)
│   │   ├── profile/page.tsx                  # /profile (Worker profile + ComCard AI upload)
│   │   ├── marketplace/
│   │   │   ├── page.tsx                      # /marketplace (Browse & filter OPEN jobs)
│   │   │   └── [id]/page.tsx                 # /marketplace/[id] (Job detail + conflict check + Apply)
│   │   ├── applications/page.tsx             # /applications (Worker application status tracker)
│   │   ├── calendar/page.tsx                 # /calendar (Unified conflict-free calendar + .ics export)
│   │   ├── attendance/
│   │   │   ├── page.tsx                      # /attendance (Active shifts & attendance list)
│   │   │   └── [applicationId]/page.tsx      # /attendance/[applicationId] (Compulsory live camera Check-In/Out)
│   │   ├── reviews/page.tsx                  # /reviews (Bidirectional post-shift reviews)
│   │   ├── passport/page.tsx                 # /passport (Worker own passport + visibility toggle)
│   │   └── employer/
│   │       ├── profile/page.tsx              # /employer/profile (Company & PIC profile)
│   │       └── jobs/
│   │           ├── page.tsx                  # /employer/jobs (Employer job list & management)
│   │           ├── new/page.tsx              # /employer/jobs/new (Publish new job)
│   │           └── [id]/
│   │               ├── page.tsx              # /employer/jobs/[id] (Edit job + Applicant Review)
│   │               └── attendance/page.tsx   # /employer/jobs/[id]/attendance (PIC verification view)
│   ├── bot/
│   │   └── page.tsx                          # /bot (JomParttime Bot — WhatsApp/Telegram AI capture)
│   ├── passport/
│   │   └── public/
│   │       └── [token]/page.tsx              # /passport/public/[token] (Public shareable Work Passport)
│   └── api/                                  # Thin HTTP Route Handlers ONLY
│       ├── auth/                             # register, login, logout, session
│       ├── profile/                          # worker (+ comcard), employer
│       ├── ai/                               # comcard, job-extraction, change-detection
│       ├── jobs/                             # CRUD, [id]/apply, [id]/applications
│       ├── applications/                     # my, [id]/status
│       ├── captures/                         # CRUD, [id]/extract, [id]/confirm, [id]/cancel
│       ├── calendar/                         # feed, check-conflict, export (.ics)
│       ├── attendance/                       # [applicationId]/(check-in|check-out), [id]/(verify|flag)
│       ├── reviews/                          # eligibility/[attendanceId], submit, worker/[id], employer/[id]
│       └── passport/                         # me, settings, public/[token]
│
├── frontend/                                 # ALL Frontend UI code (client/presentation ONLY)
│   ├── components/
│   │   ├── ui/                               # shadcn/ui primitives (button, card, badge, dialog, etc.)
│   │   ├── layout/                           # TopNav, Sidebar, MobileTabBar, TimelineRail
│   │   ├── profile/                          # ComCardUpload, ComCardReviewForm, WorkerProfileForm
│   │   ├── bot/                              # ChatCaptureInput, ExtractionPreviewCard, ScheduleDiffCard
│   │   ├── marketplace/                      # JobCard, JobFilters, ConflictBanner, ApplicantCard
│   │   ├── calendar/                         # ShiftCalendar, EventBadge, ConflictAlertDialog
│   │   ├── attendance/                       # LiveCameraCapture, WatermarkPreview, PicVerifyCard
│   │   ├── reviews/                          # ReviewModal, StarRating, EndorsementTagPicker
│   │   └── passport/                         # PassportHeroCard, VerifiedStatsGrid, ShareLinkButton
│   ├── hooks/                                # Client React hooks (useCamera, useGeolocation, useAuth)
│   └── lib/                                  # Frontend-only helpers (API fetch client, cn(), formatters)
│
├── backend/                                  # ALL Backend server code (server-only)
│   ├── db/
│   │   └── prisma.ts                         # Singleton Prisma client
│   ├── auth/
│   │   ├── session.ts                        # getCurrentUser(), requireRole()
│   │   └── permissions.ts                    # Resource ownership & RBAC guards (anti-IDOR)
│   ├── supabase/
│   │   ├── server.ts                         # Server-side Supabase SSR client
│   │   ├── admin.ts                          # Service-role client (private buckets, signed URLs)
│   │   └── storage.ts                        # File validation & upload helpers (comcards, attendance)
│   ├── services/                             # Authoritative business logic layer
│   │   ├── ilmu.service.ts                   # YTL AI Labs ILMU AI gateway (15s timeout, Zod)
│   │   ├── comcard.service.ts                # ComCard upload & AI extraction orchestration
│   │   ├── capture.service.ts                # External WhatsApp/Telegram JobCapture & change diffing
│   │   ├── calendar.service.ts               # Unified feed, half-open overlap engine, .ics export
│   │   ├── attendance.service.ts             # Server timestamps, SHA-256, Sharp+SVG watermark, hours
│   │   ├── job.service.ts                    # Employer job CRUD & worker applications
│   │   ├── review.service.ts                 # Post-checkout review eligibility & bidirectional reviews
│   │   └── passport.service.ts               # Verified metrics aggregation & strict public privacy filter
│   └── http/
│       └── api-response.ts                   # Standardized ok(data) and fail(code, message, status)
│
├── shared/                                   # Isomorphic code shared by frontend & backend
│   ├── validations/                          # Zod schemas (auth, profile, job, capture, attendance, review)
│   ├── constants/                            # Authoritative enums, endorsement tags, MYT timezone constants
│   └── types/                                # Shared TypeScript DTOs & API response types
│
├── prisma/                                   # Database schema, migrations & seed script
│   ├── schema.prisma                         # 8 core models + enums + 3 PostgreSQL CHECK constraints
│   └── seed.ts                               # Demo Employer, Worker & 3 Malaysian shift listings
├── tests/                                    # Unit & integration tests
├── docs/                                     # REQUIREMENTS.md (SRS v2.0), IMPLEMENTATION.md
├── public/                                   # Static brand assets
├── AGENTS.md                                 # Engineering & multi-agent rules
├── DESIGN.md                                 # UI/UX design system (YTL / ILMU Web UI)
└── team_log.md                               # Shared implementation & handoff log
```

### 5.3 Authoritative Pages Routing Standard

Every user-facing route MUST follow this exact URL structure and access guard. Do not invent duplicate or ad-hoc routes (e.g., `/jobs` instead of `/marketplace`, or `/checkin` instead of `/attendance/[applicationId]`).

| URL Path | Next.js File Path | Access / Role | Owner | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Public | P2 | Landing page (*"Your Work. Your Word. Your Reputation."*) |
| `/login` | `app/(auth)/login/page.tsx` | Public | P1 | Email/password login |
| `/register` | `app/(auth)/register/page.tsx` | Public | P1 | Registration + `WORKER` / `EMPLOYER` role selection |
| `/dashboard` | `app/(dashboard)/dashboard/page.tsx` | Authenticated | P2 | Role-aware Worker or Employer summary dashboard |
| `/profile` | `app/(dashboard)/profile/page.tsx` | `WORKER` | P1 | Worker profile, ComCard upload, ILMU AI review & confirm |
| `/marketplace` | `app/(dashboard)/marketplace/page.tsx` | `WORKER` (opt. `EMPLOYER`) | P2 | Browse, search & filter `OPEN` part-time shifts |
| `/marketplace/[id]` | `app/(dashboard)/marketplace/[id]/page.tsx` | `WORKER` | P2 | Job details, live conflict check warning, and Apply CTA |
| `/applications` | `app/(dashboard)/applications/page.tsx` | `WORKER` | P2 | Track `PENDING`, `ACCEPTED`, `REJECTED`, `WITHDRAWN` applications |
| `/bot` | `app/bot/page.tsx` | `WORKER` | P1 | JomParttime Bot — paste WhatsApp/Telegram chat or screenshot for ILMU AI extraction & schedule diff |
| `/calendar` | `app/(dashboard)/calendar/page.tsx` | `WORKER` | P1 | Unified conflict-free calendar (Marketplace + External) + `.ics` export |
| `/attendance` | `app/(dashboard)/attendance/page.tsx` | `WORKER` | P1 | Confirmed shifts list with attendance status & check-in/out entry |
| `/attendance/[applicationId]` | `app/(dashboard)/attendance/[applicationId]/page.tsx` | `WORKER` | P1 | Compulsory live camera Check-In & Check-Out with server watermark |
| `/reviews` | `app/(dashboard)/reviews/page.tsx` | Authenticated | P2 | Bidirectional post-shift reviews (unlocked after `CHECKED_OUT`) |
| `/passport` | `app/(dashboard)/passport/page.tsx` | `WORKER` | P2 | Worker's own Work Passport, public visibility toggle & share link |
| `/passport/public/[token]` | `app/passport/public/[token]/page.tsx` | Public (404 if private) | P2 | Unauthenticated shareable Public Work Passport (zero PII/GPS/photos) |
| `/employer/profile` | `app/(dashboard)/employer/profile/page.tsx` | `EMPLOYER` | P2 | Company & PIC profile management |
| `/employer/jobs` | `app/(dashboard)/employer/jobs/page.tsx` | `EMPLOYER` | P2 | Manage employer's posted jobs (`DRAFT`, `OPEN`, `CLOSED`, `CANCELLED`) |
| `/employer/jobs/new` | `app/(dashboard)/employer/jobs/new/page.tsx` | `EMPLOYER` | P2 | Create and publish a new shift listing |
| `/employer/jobs/[id]` | `app/(dashboard)/employer/jobs/[id]/page.tsx` | `EMPLOYER` | P2 | Edit job, review applicants (ComCard/Passport), Accept/Reject, `wa.me` PM |
| `/employer/jobs/[id]/attendance` | `app/(dashboard)/employer/jobs/[id]/attendance/page.tsx` | `EMPLOYER` / PIC | P1 | Inspect watermarked Check-In/Out photos and mark `VERIFIED` or `FLAGGED_FOR_REVIEW` |

### 5.4 Strict P1 / P2 Directory Isolation Matrix (Zero Git Conflict Rule)

Agents MUST respect file ownership to prevent merge conflicts between P1 and P2 branches:

| Layer | P1 Exclusive Directories (70%) | P2 Exclusive Directories (30%) |
| :--- | :--- | :--- |
| **App Pages (`app/`)** | `app/(auth)/*`, `app/(dashboard)/profile/*`, `app/bot/*`, `app/(dashboard)/calendar/*`, `app/(dashboard)/attendance/*`, `app/(dashboard)/employer/jobs/[id]/attendance/*` | `app/page.tsx`, `app/(dashboard)/layout.tsx`, `app/(dashboard)/dashboard/*`, `app/(dashboard)/marketplace/*`, `app/(dashboard)/applications/*`, `app/(dashboard)/employer/profile/*`, `app/(dashboard)/employer/jobs/page.tsx`, `app/(dashboard)/employer/jobs/new/*`, `app/(dashboard)/employer/jobs/[id]/page.tsx`, `app/(dashboard)/reviews/*`, `app/(dashboard)/passport/*`, `app/passport/public/[token]/*` |
| **API Routes (`app/api/`)** | `app/api/auth/*`, `app/api/profile/worker/*`, `app/api/ai/*`, `app/api/captures/*`, `app/api/calendar/*`, `app/api/attendance/*` | `app/api/profile/employer/*`, `app/api/jobs/*`, `app/api/applications/*`, `app/api/reviews/*`, `app/api/passport/*` |
| **Frontend (`frontend/`)** | `frontend/components/profile/*`, `frontend/components/bot/*`, `frontend/components/calendar/*`, `frontend/components/attendance/*`, `frontend/hooks/useCamera.ts`, `frontend/hooks/useGeolocation.ts` | `frontend/components/layout/*`, `frontend/components/marketplace/*`, `frontend/components/reviews/*`, `frontend/components/passport/*` |
| **Backend Services (`backend/services/`)** | `ilmu.service.ts`, `comcard.service.ts`, `capture.service.ts`, `calendar.service.ts`, `attendance.service.ts` | `job.service.ts`, `review.service.ts`, `passport.service.ts` |
| **Core Backend, Shared & Prisma** | `prisma/*`, `backend/db/*`, `backend/auth/*`, `backend/supabase/*`, `backend/http/*`, `shared/*`, `frontend/components/ui/*`, `frontend/lib/*` | **READ-ONLY for P2.** Request P1 to update and merge to `main`. |

Do not edit files outside your assigned workstream without explicit coordination and a note in `team_log.md`.

---

## 6. ILMU AI Integration Rules

All runtime AI calls MUST go through `backend/services/ilmu.service.ts`.

### Must

- Keep `ILMU_API_KEY` and `ILMU_API_BASE_URL` strictly server-side and environment-driven.
- Use a bounded timeout (e.g., 15 seconds) and structured JSON extraction/sanitization.
- Validate every AI response with Zod schemas; treat AI output as untrusted input.
- Support Malaysian multilingual communication: English, Bahasa Melayu, Manglish, Chinese, and code-switching.
- Pass the current `Asia/Kuala_Lumpur` timestamp as context when resolving relative dates (`"esok"`, `"tmr"`, `"this Sat"`).
- Return `null` for missing/unclear fields — never fabricate salary, dates, venues, or profile attributes.
- Distinguish job invitations/offers from confirmed shifts (`PENDING_CONFIRMATION` until worker confirms).
- For schedule change detection, compare against existing `CONFIRMED` commitments and return an Old vs. New diff requiring explicit worker confirmation before mutating the calendar.
- Degrade gracefully to manual form entry if the ILMU API times out or returns malformed output; never corrupt existing records.

### Must Not

- Call ILMU AI directly from browser/client components.
- Hard-code unverified model IDs or assume unsupported API parameters without checking `.env` / provider docs.
- Silently overwrite confirmed `WorkerProfile` fields or existing `JobCapture` records.
- Transmit unrelated user data to ILMU AI.

---

## 7. Calendar & Conflict Detection Rules

### Unified Sources

The worker's calendar (`backend/services/calendar.service.ts`) merges:

1. Accepted marketplace shifts (`Application.status = ACCEPTED` joined with `Job`).
2. External commitments (`JobCapture.commitmentStatus` in `CONFIRMED`, `PENDING_CONFIRMATION`, `CONFLICTED`).

Pending external commitments must remain visually distinct from confirmed shifts.

### Deterministic Overlap Algorithm

Two shifts overlap if and only if (half-open intervals):

```text
A.startAt < B.endAt AND B.startAt < A.endAt
```

- Adjacent shifts (e.g., `10:00–14:00` and `14:00–18:00`) are **NOT** a direct overlap.
- Expose `POST /api/calendar/check-conflict` for both external capture confirmation and marketplace job application flows.
- Never automatically cancel a conflicting shift or penalize the worker; surface a clear conflict warning with conflicting title, date, time range, venue, and source.

---

## 8. Attendance, Live Camera & Watermark Rules

Attendance verification is a **P0 mandatory requirement**.

### 8.1 Compulsory Live Camera Capture

- Both **Check-In** and **Check-Out** require separate newly captured live photographs using `navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })`.
- **DO NOT** provide a normal file-picker or gallery upload fallback.
- If camera permission is denied or unavailable, keep attendance incomplete, show a clear error with retry, and never fabricate successful attendance.
- Capture GPS via `navigator.geolocation` where permitted; if denied or unavailable, record `GPS Unavailable` without penalizing the worker. Always label GPS as **device-reported**.

### 8.2 Server-Side Watermarking & Evidence Integrity

- Attendance upload route handlers MUST run on Node.js runtime (`export const runtime = "nodejs"`).
- Enforce authenticated session, `Application` ownership, and valid state transitions (`NOT_STARTED → CHECKED_IN → CHECKED_OUT`).
- Generate the authoritative timestamp on the server (`Asia/Kuala_Lumpur`).
- Compute `crypto.createHash("sha256")` over the original raw image buffer before watermarking.
- Burn the tamper-evident watermark using **`sharp` + inline SVG overlay** containing:
  - Header: `JOMPARTTIME ATTENDANCE EVIDENCE`
  - Worker Name (from authenticated DB profile)
  - Event: `CHECK-IN` or `CHECK-OUT`
  - Server Time (`Asia/Kuala_Lumpur`)
  - Venue Name (from associated shift)
  - Device-Reported GPS (or `Unavailable`)
  - Evidence ID
- Store both original and watermarked images separately in Supabase Storage:
  `attendance/{workerId}/{attendanceId}/check-in-original.jpg`, `check-in-watermarked.jpg`, `check-out-original.jpg`, `check-out-watermarked.jpg`.
- Calculate `verifiedHours` from server timestamps (`checkOutAt - checkInAt`, minus explicitly recorded unpaid breaks if any; do not assume unpaid breaks).
- PIC verification (`VERIFIED` or `FLAGGED_FOR_REVIEW`) must be explicit and performed only by an authorized employer/PIC.

---

## 9. Reviews & Public Work Passport Rules

### 9.1 Bidirectional Reviews

- Unlock reviews only when `Attendance.status` is `CHECKED_OUT` or `VERIFIED`.
- Derive `authorUserId` strictly from the authenticated server session.
- Enforce `@@unique([attendanceId, direction])` so each party submits at most one review per shift (`EMPLOYER_TO_WORKER` and `WORKER_TO_EMPLOYER` independently).
- Validate integer rating `1..5`, max 500-character comment, and predefined endorsement tags:
  - **PIC / Employer → Worker:** `Punctual`, `Zero FFK`, `Proactive`, `Professional`, `Good Communication`, `Team Player`, `Fast Learner`, `Reliable`.
  - **Worker → PIC / Employer:** `Prompt Payment`, `Clear Briefing`, `Accurate Job Info`, `Professional`, `Responsive PIC`, `Organised Event`, `Fair Treatment`.

### 9.2 Public Work Passport & Privacy Guardrails

- Dynamically aggregate verified metrics in `backend/services/passport.service.ts`:
  - `completedShifts`: count of `Attendance` with `verificationStatus = VERIFIED`
  - `verifiedHours`: sum of `verifiedHours` across verified attendances
  - `averageRating` & `totalReviews`: mean and count of eligible `EMPLOYER_TO_WORKER` reviews
  - `endorsements`: frequency count of endorsement tags sorted descending
- **Strict Privacy Guardrails:**
  - Return HTTP `404` on `/api/passport/public/[token]` and `/passport/public/[token]` when `isPassportPublic === false`.
  - Public passport endpoints and pages MUST NEVER expose `email`, `phone`, home address, attendance GPS coordinates, raw or watermarked attendance photos, internal application records, or unpublished reviews.

---

## 10. Database & API Contract Rules

### 10.1 Prisma & Database Rules

- Maintain the 8 cohesive Prisma models (`User`, `WorkerProfile`, `EmployerProfile`, `Job`, `Application`, `JobCapture`, `Attendance`, `Review`).
- Include both `url = env("DATABASE_URL")` and `directUrl = env("DIRECT_URL")` in `datasource db`.
- Set `WorkerProfile.passportToken` to `@unique @default(cuid())`.
- Enforce database-level integrity:
  - Unique constraints: `@@unique([jobId, workerId])` on `Application`; `@@unique([attendanceId, direction])` on `Review`.
  - PostgreSQL `CHECK` constraints: `review_rating_range` (1–5), `job_valid_time_range` (`endAt > startAt`), `capture_valid_time_range` (`endAt > startAt`).

### 10.2 Standard API Response Envelope

All `/api/*` routes MUST use the shared `backend/http/api-response.ts` helpers:

```json
// Success
{
  "success": true,
  "data": {}
}

// Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable safe error message."
  }
}
```

- Validate all request bodies and query parameters with Zod.
- Validate sessions (`getCurrentUser()`) and roles (`requireRole()`) on every protected route.
- Enforce server-side resource ownership checks to prevent IDOR (Insecure Direct Object Reference).

---

## 11. Security, Privacy & Reliability Rules

- Never commit `.env`, API keys, `ILMU_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or database passwords.
- Never prefix secret keys with `NEXT_PUBLIC_`.
- Validate uploaded file MIME types (PDF, JPEG, PNG, WebP) and enforce file-size limits; generate server-side storage paths and never trust client filenames.
- Restrict private storage buckets (`comcards`, `attendance`) using signed URLs or authenticated server proxies.
- Design consent, visibility toggles, and data minimization with Malaysia's PDPA 2010 in mind (do not claim formal legal certification).
- Return safe, structured error messages — never leak stack traces or raw SQL/provider secrets to the client.

---

## 12. Coding Behavior — Agents MUST Do

For every coding task:

1. Read `docs/REQUIREMENTS.md`, `docs/IMPLEMENTATION.md`, `AGENTS.md`, `DESIGN.md`, and `team_log.md` before writing code, and automatically discover/load any relevant active skills from Notion MCP when available (Section 2.1).
2. Inspect the existing repository and `prisma/schema.prisma` before deciding implementation details.
3. Respect the File Structuring Standard, Import Boundaries, Pages Routing Table, and P1/P2 Directory Isolation Matrix (Section 5).
4. Use TypeScript strict mode, Prisma ORM, Zod validation (`shared/validations/*`), and centralized `backend/http/api-response.ts` helpers.
5. Keep business logic in `backend/services/*.service.ts` and UI presentation in `frontend/components/**` (never mix backend DB/AI logic into `frontend/` or `page.tsx`).
6. Enforce server-side authentication, role checks, and ownership checks on every protected route.
7. Make the smallest coherent change that satisfies the assigned module or task.
8. Add or update unit/integration tests for changed domain logic (especially conflict detection, hours calculation, review eligibility, passport privacy).
9. Run verification checks (`npx tsc --noEmit`, relevant tests, and `npm run build` before merges) and report real outputs honestly.
10. Update `team_log.md` before declaring any task complete.

---

## 13. Coding Behavior — Agents MUST NOT Do

Unless explicitly instructed by the project owners:

- Do NOT skip updating `team_log.md` after implementing or changing code.
- Do NOT implement automated FFK penalty points, automatic reputation deductions, or automatic account bans.
- Do NOT treat a ComCard as a job advertisement.
- Do NOT silently overwrite confirmed `WorkerProfile` or `JobCapture` records with AI output.
- Do NOT provide a normal file-picker / gallery-upload fallback for attendance check-in or check-out.
- Do NOT install `node-canvas`, Redis, background queues, or separate microservices.
- Do NOT import `backend/**`, `@prisma/client`, `sharp`, or server secrets inside `frontend/**` components or client hooks.
- Do NOT invent ad-hoc page routes outside the Authoritative Pages Routing Table (Section 5.3).
- Do NOT call ILMU AI from client components or expose server secrets in frontend code.
- Do NOT expose PII (`email`, `phone`), GPS coordinates, or attendance photos on public passport routes.
- Do NOT use mock/hardcoded success responses in production code paths.
- Do NOT overwrite another teammate's or agent's files outside your assigned directory boundary without checking `team_log.md` and coordinating.
- Do NOT claim tests or builds passed if they were not actually executed.
- Do NOT commit secrets or `.env` files.

---

## 14. Git Collaboration & Branching Rules

- `main` MUST remain deployable to Vercel at all times.
- Work on assigned feature branches (e.g., `feature/p1-auth-profile`, `feature/p1-comcard`, `feature/p1-bot-capture`, `feature/p1-calendar`, `feature/p1-attendance`, `feature/p2-layout`, `feature/p2-marketplace`, `feature/p2-reviews`, `feature/p2-passport`).
- Only P1 modifies `prisma/schema.prisma` and core infrastructure files; merge schema updates to `main` first so P2 can rebase/pull cleanly.
- **Pre-Merge Gate:** Run `npx tsc --noEmit && npm run build` (and relevant tests) before merging any feature branch into `main`.

---

## 15. Testing & Quality Assurance Expectations

Cover at minimum the behavior changed by each task. Priority test coverage for the MVP:

- **Auth & RBAC:** Worker vs. Employer route protection, IDOR ownership denial (403/404).
- **ILMU AI Parsing:** ComCard extraction schema validation, Manglish/BM/EN/ZH job extraction, relative date resolution (`Asia/Kuala_Lumpur`), null handling for missing fields, graceful fallback on API timeout/error.
- **Calendar Conflict Engine:** Overlapping shifts (`CONFLICT`), adjacent shifts (`NO OVERLAP`), excluded self-ID during reschedule, merging `Application(ACCEPTED)` + `JobCapture`.
- **Attendance & Watermarking:** Live camera flow, state transition enforcement (`NOT_STARTED → CHECKED_IN → CHECKED_OUT`), server timestamp & SHA-256 hash generation, `sharp` watermark output, working hours calculation, PIC verification vs. flagging.
- **Reviews & Public Passport:** Post-checkout eligibility, duplicate review rejection, 1–5 rating & tag validation, verified metrics aggregation, private passport `404` enforcement, zero PII/GPS/photo leakage.
- **14-Step End-to-End Pilot Flow:** Full journey from registration through Public Work Passport verified on mobile viewport.

---

## 16. Definition of Done

A coding task is NOT complete until:

- Requested functionality is implemented cleanly within the assigned module boundary.
- Relevant tests/type checks (`npx tsc --noEmit`) have been run and real results recorded (or blockers explicitly documented).
- Any new environment variables, API contract updates, or schema changes are documented.
- No secrets or mock production shortcuts were introduced.
- **`team_log.md` is updated** with an accurate, scannable record of what was implemented.

---

## 17. Mandatory `team_log.md` Update Protocol

`team_log.md` (at the repository root) is the **shared team and multi-agent handoff log** recording everything that has been implemented across P1, P2, Antigravity, Claude Code, and Codex.

**Every agent MUST update `team_log.md` after every meaningful implementation task and before declaring the task complete.**

If `team_log.md` does not yet exist when starting the first task, create it at the repository root using the structure below.

### 17.1 Required Sections in `team_log.md`

```markdown
# JomParttime — Team Implementation Log (`team_log.md`)

**Last updated:** YYYY-MM-DD HH:MM MYT  
**Current Sprint / Phase:** <e.g., Phase 0 / P1-M2 / P2-T2>  
**Build Status:** <e.g., Passing / Failing / Not yet initialized>

## 1. Module Status Overview
| Module | Owner | Branch | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |

## 2. Implemented Features
<!-- Concise bullet list of completed, verified functionality -->

## 3. In Progress
<!-- Currently active workstreams to prevent duplicate effort -->

## 4. Next / Pending Dependencies
<!-- What the next teammate or agent needs to build or unblock -->

## 5. API, Schema & Environment Changes
<!-- Record any Prisma model/migration updates, API contract changes, or new .env variables -->

## 6. Key Decisions & Known Issues
<!-- Important architectural decisions, spec clarifications, and honest limitations -->

## 7. Implementation History (Chronological Log)
<!-- Append newest entries at the top using the template below -->
```

### 17.2 Required Entry Format (Implementation History)

For every completed task or module, prepend one concise entry under `## 7. Implementation History`:

```markdown
### YYYY-MM-DD HH:MM MYT — [Owner/Agent] — [Module / Short Task Name]
- **Branch:** `feature/...`
- **Implemented:** Short summary of what was built and why.
- **Files Created:** `path/to/file1`, ...
- **Files Modified:** `path/to/file2`, ...
- **API / Schema / Env Changes:** Endpoints, Prisma changes, or env vars added (or `None`).
- **Validation:** Exact commands run (e.g., `npx tsc --noEmit`, `npm run build`, tests) and real results.
- **Known Issues / Next Dependency:** Remaining caveats or what the next agent/teammate needs.
```

### 17.3 `team_log.md` Update Rules

1. **Always update `Last updated`** in MYT (`Asia/Kuala_Lumpur`).
2. **Move completed items** from `In Progress` to `Implemented Features` and update the `Module Status Overview` table.
3. **Record exact file paths** created/modified so other agents avoid merge conflicts.
4. **Record real validation results** — never mark work as implemented if only planned, and never claim checks passed if they were not run.
5. **Keep it concise and scannable** — do not paste large code blocks or duplicate `docs/REQUIREMENTS.md`. A teammate or agent should be able to read `team_log.md` in under two minutes and know the exact state of the repository.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
