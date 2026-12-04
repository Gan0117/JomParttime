# JomParttime — Full Implementation Plan (`IMPLEMENTATION.md`)

* **Baseline Specification:** `docs/JOMPARTTIME_SRS_V2.md`
* **Sprint Window:** Friday, December 4, 2026 (16:15 MYT) — Tuesday, December 8, 2026 (12:00 PM MYT) (**~92 Hours**)
* **Team Allocation:** **P1 (70% Core Lead: Infrastructure, ILMU AI, Conflict-Free Calendar, Server-Side Watermarked Attendance)** + **P2 (30% Part-Time/Async: Layout, Marketplace, Bidirectional Reviews, Public Work Passport)**
* **Development Model:** Next.js Modular Monolith + Multi-Agent AI Workflow (Antigravity, Claude Code, Codex, + lightweight validation/testing via ILMUcode)

---

## 1. Architecture Lock & Conflict-Prevention Rules

### 1.1 Tech Stack & Pre-Build SRS v2.0 Engineering Patches
1. **Unified Stack:** Next.js (App Router) + TypeScript (`strict: true`) + Tailwind CSS + shadcn/ui + Supabase (PostgreSQL + Auth + Storage) + Prisma ORM + Zod + `sharp` + YTL AI Labs ILMU AI API.
2. **Prisma Schema Patches:**
   * Ensure `datasource db` in `prisma/schema.prisma` includes `url = env("DATABASE_URL")` and `directUrl = env("DIRECT_URL")`.
   * Set `WorkerProfile.passportToken` to `@unique @default(cuid())` so every worker profile automatically receives a shareable public token upon onboarding.
3. **Server-Side Watermark Engine:**
   * **DO NOT** install `node-canvas` (causes native dependency build failures on Vercel).
   * Use **`sharp` with inline SVG text overlay** inside a Node.js runtime Route Handler (`export const runtime = "nodejs"`), paired with Node's native `crypto.createHash("sha256")` to hash the original immutable image.

### 1.2 Strict Directory Isolation Matrix (Zero Git Conflict Rule)

| Layer | **P1 Exclusive Directories (70%)** | **P2 Exclusive Directories (30%)** |
| :--- | :--- | :--- |
| **Frontend Pages (`app/`)** | `app/(auth)/*`<br>`app/(dashboard)/profile/*`<br>`app/bot/*`<br>`app/(dashboard)/calendar/*`<br>`app/(dashboard)/attendance/*` | `app/page.tsx`<br>`app/(dashboard)/dashboard/*`<br>`app/(dashboard)/marketplace/*`<br>`app/(dashboard)/applications/*`<br>`app/(dashboard)/employer/*`<br>`app/(dashboard)/reviews/*`<br>`app/(dashboard)/passport/*`<br>`app/passport/public/[token]/*` |
| **API Routes (`app/api/`)** | `app/api/auth/*`<br>`app/api/profile/worker/*`<br>`app/api/ai/*`<br>`app/api/captures/*`<br>`app/api/calendar/*`<br>`app/api/attendance/*` | `app/api/profile/employer/*`<br>`app/api/jobs/*`<br>`app/api/applications/*`<br>`app/api/reviews/*`<br>`app/api/passport/*` |
| **Services (`lib/services/`)** | `ilmu.service.ts`<br>`comcard.service.ts`<br>`calendar.service.ts`<br>`attendance.service.ts` | `job.service.ts`<br>`review.service.ts`<br>`passport.service.ts` |
| **Components (`components/`)** | `components/profile/*`<br>`components/calendar/*`<br>`components/attendance/*` | `components/layout/*`<br>`components/marketplace/*`<br>`components/reviews/*`<br>`components/passport/*` |
| **Core Infrastructure (P1 Only)** | `prisma/schema.prisma`, `prisma/seed.ts`, `lib/prisma.ts`, `lib/auth.ts`, `lib/supabase/*`, `lib/constants/*` | **READ-ONLY.** Never modify directly (request P1 to update and push to `main`). |

---

## 2. 92-Hour Parallel Sprint Schedule

| Time Window (MYT) | **P1 Tasks (70% Core Engine)** | **P2 Tasks (30% Modular & Async-Friendly)** | **Sync & Merge Checkpoints** |
| :--- | :--- | :--- | :--- |
| **Fri, Dec 4**<br>16:15 – 18:30 | **Phase 0 Foundation Lock:** Initialize repo, configure Supabase/Prisma (8 models + CHECK constraints), configure Auth (disable email confirmation), create Storage buckets (`comcards`, `attendance`), write `seed.ts` & shared helpers, push `main` & link Vercel. | Set up local dev environment, `.env` template, and review SRS v2.0 API contracts. | **18:30 Checkpoint 1:** P1 pushes `main`. P2 pulls `main`, runs `npm run dev`, and both branch off independently. |
| **Fri, Dec 4**<br>19:30 – 23:30 | **P1-M1:** Build registration, login, and role-based onboarding.<br>**P1-M2:** Build `ilmu.service.ts` and ComCard upload → ILMU extraction → human-confirmed `WorkerProfile` save flow. | **P2-T1:** Build Mobile-First Navigation (role-aware Worker/Employer menus) and Landing Page (`app/page.tsx`). | **23:30 Checkpoint 2:** Merge `feature/p2-layout` & `feature/p1-comcard`. Users can register, parse ComCards, and navigate live on Vercel. |
| **Sat, Dec 5**<br>10:00 – 18:00 | **P1-M3:** Build **JomParttime Bot** (`app/bot`) for WhatsApp/Telegram text & screenshot capture → ILMU Malaysian/Manglish extraction + schedule change diffing → confirmation into `JobCapture`. | **P2-T2:** Build Employer Profile, Job CRUD (create/edit/close), Marketplace listing & filters, and Worker job application flow (with duplicate prevention). | **18:00 Checkpoint 3:** Merge `feature/p2-marketplace`. Job posting and worker applications are live. |
| **Sat, Dec 5**<br>19:30 – 23:30 | **P1-M4:** Build **Unified Calendar & Conflict Engine** (merge `Application(ACCEPTED)` + `JobCapture`, half-open interval overlap detection, conflict alerts, and `.ics` export). | **P2-T2 Wrap-Up:** Build Employer Applicant Review page (view worker ComCard/skills, `Accept`/`Reject` applicants, and one-click `wa.me` PM deep-link). | **23:30 Checkpoint 4:** Merge `feature/p1-calendar`. End-to-end **Dual-Channel Shift Capture → Unified Calendar → Conflict Detection** works. |
| **Sun, Dec 6**<br>10:00 – 17:00 | **P1-M5:** Build **Compulsory Live Camera Attendance** (`getUserMedia`, no gallery fallback, GPS capture) + server-side `sharp` watermarking + SHA-256 original hashing + hours calculation + PIC verification page. | **P2-T3:** Bidirectional post-shift reviews (unlocked after `CHECKED_OUT`, 1–5 stars + predefined tags + comment).<br>**P2-T4:** Public Work Passport (`/passport/public/[token]`) aggregation & privacy controls. | **17:00 Feature Freeze:** Merge all PRs into `main`, deploy production build to Vercel, and halt new feature additions. |
| **Sun, Dec 6**<br>19:00 – 23:00 | **Real-World Pilot & Evidence Collection:** Run the full 14-step user journey with a real friend/PIC (ComCard → Apply → Manglish Capture → Conflict Warning → Live Watermarked Check-In/Out → Mutual Reviews → Public Passport). Capture screenshots, live photos, and user quote. | Polish mobile responsiveness bugs found during pilot testing; complete Worker/Employer dashboard summary cards; write `README.md`. | **23:00 Checkpoint 5:** All pilot proof (screenshots, photos, user quote) collected and verified. |
| **Mon, Dec 7**<br>10:00 – 21:00 | 1. Record & edit the **2-minute Demo Video**.<br>2. Run unit tests (conflict algorithm, hours calculation, review aggregation) and minor UI refinements via **ILMUcode** to log official platform usage. | Audit key security/acceptance test cases (unauthorized access, private passport blocking, duplicate reviews); verify GitHub commit history (Dec 1–7) and public repo visibility. | **21:00 Checkpoint 6:** Clean production build (`0` errors) and all submission assets finalized. |
| **Tue, Dec 8**<br>09:30 – 11:00 | Final smoke test of live Vercel URL and submit official entry (Live Link + GitHub Repo + 2-min Video + One-liner & Proof of Use). | On standby for urgent copy or screenshot adjustments. | **12:00 PM Deadline:** Submit at least 1 hour early. |

---

## 3. Module-by-Module Implementation Tasks

### Phase 0: Foundation & Shared Contracts (P1 — Fri 16:15–18:30)
* **Branch:** `main`
* **Tasks:**
  1. Initialize Next.js App Router project (`npx create-next-app@latest jomparttime --typescript --tailwind --app`) and configure `shadcn/ui` (`button`, `card`, `input`, `textarea`, `badge`, `dialog`, `tabs`, `select`, `toast`, `switch`, `skeleton`).
  2. Install core dependencies: `prisma @prisma/client @supabase/supabase-js @supabase/ssr zod sharp lucide-react`.
  3. Apply the 8-model schema in `prisma/schema.prisma` (`User`, `WorkerProfile`, `EmployerProfile`, `Job`, `Application`, `JobCapture`, `Attendance`, `Review`), run `npx prisma migrate dev --name init`, and append the 3 PostgreSQL `CHECK` constraints (`review_rating_range`, `job_valid_time_range`, `capture_valid_time_range`).
  4. In Supabase Dashboard: disable Email Confirmation (instant login after sign-up) and create 2 Storage buckets: `comcards` and `attendance`.
  5. Implement 3 shared utilities for both P1 and P2:
     * `lib/prisma.ts`: Singleton Prisma client.
     * `lib/auth.ts`: `getCurrentUser()` (resolves Supabase session to Prisma `User` + profiles) and `requireRole(role)`.
     * `lib/api-response.ts`: Standardized `ok(data)` and `fail(code, message, status)` JSON helpers.
  6. Create `prisma/seed.ts` with 1 demo Employer, 1 demo Worker, and 3 Malaysian part-time listings (Mid Valley Event Crew, KLCC Brand Promoter, Sunway Expo Usher).

---

### P1 Workstream (Core Engine — 70%)

#### P1-M1: Authentication & Role Onboarding
* **Branch:** `feature/p1-auth-profile`
* **Files:** `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`, `app/api/auth/register/route.ts`
* **Specs:** Support `WORKER` and `EMPLOYER` role selection on sign-up. Atomically create the Supabase Auth user, Prisma `User`, and initial `WorkerProfile` (with auto-generated `passportToken`) or `EmployerProfile`.

#### P1-M2: ILMU AI Gateway & ComCard Profile Parsing
* **Branch:** `feature/p1-comcard`
* **Files:** `lib/services/ilmu.service.ts`, `lib/services/comcard.service.ts`, `app/api/profile/worker/route.ts`, `app/api/profile/worker/comcard/route.ts`, `app/api/ai/comcard/route.ts`, `app/(dashboard)/profile/page.tsx`
* **Specs:**
  1. `ilmu.service.ts`: Server-side wrapper for `ILMU_API_BASE_URL` with 15s timeout, JSON extraction/sanitization, Zod schema validation, and graceful fallback to manual entry on API errors.
  2. ComCard Parser: Upload PDF/Image to Supabase `comcards` bucket → send to ILMU AI using SRS Section 11.5 prompt (strictly treating ComCard as a **worker's personal talent card**, never a job ad) → return structured preview.
  3. **Human-in-the-Loop:** Display extracted `fullName`, `headline`, `languages`, `skills`, `heightCm`, `weightKg`, and `experience` in editable fields. Save to `WorkerProfile` **only after explicit worker confirmation**.

#### P1-M3: JomParttime Bot (External Chat Capture & Change Detection)
* **Branch:** `feature/p1-bot-capture`
* **Files:** `app/bot/page.tsx`, `app/api/captures/route.ts`, `app/api/captures/[id]/route.ts`, `app/api/captures/[id]/confirm/route.ts`, `app/api/ai/job-extraction/route.ts`, `app/api/ai/change-detection/route.ts`
* **Specs:**
  1. Allow workers to paste multilingual WhatsApp/Telegram messages (English, BM, Manglish, Chinese, e.g., *"esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee"*) or upload chat screenshots.
  2. Pass current `Asia/Kuala_Lumpur` timestamp as context to resolve relative dates ("esok", "tmr").
  3. Run `change-detection` against existing `CONFIRMED` shifts; if a reschedule/cancellation is detected, display an Old vs. New diff card requiring explicit confirmation before updating.
  4. Save newly extracted opportunities as `PENDING_CONFIRMATION`; upon worker confirmation, run conflict detection and transition to `CONFIRMED` (or `CONFLICTED` with warning).

#### P1-M4: Automated Conflict-Free Shift Calendar
* **Branch:** `feature/p1-calendar`
* **Files:** `lib/services/calendar.service.ts`, `app/api/calendar/route.ts`, `app/api/calendar/check-conflict/route.ts`, `app/api/calendar/export/route.ts`, `app/(dashboard)/calendar/page.tsx`, `components/calendar/*`
* **Specs:**
  1. **Unified Data Aggregation:** Merge `Application` (`status = ACCEPTED` joined with `Job`) and `JobCapture` (`commitmentStatus IN [CONFIRMED, PENDING_CONFIRMATION, CONFLICTED]`) into a unified `CalendarEvent[]` feed.
  2. **Deterministic Conflict Engine:** Implement `detectConflicts(workerId, startAt, endAt, excludeId?)` using half-open intervals (`A.startAt < B.endAt && B.startAt < A.startAt`). Expose `POST /api/calendar/check-conflict` for P2's job application flow.
  3. **UI & Export:** Mobile-first daily/weekly schedule view with distinct badges for `Confirmed`, `Pending`, and `Conflicted` shifts, plus one-click `.ics` calendar file download.

#### P1-M5: Compulsory Live Camera & Server-Side Watermarked Attendance
* **Branch:** `feature/p1-attendance`
* **Files:** `lib/services/attendance.service.ts`, `app/api/attendance/[applicationId]/check-in/route.ts`, `app/api/attendance/[applicationId]/check-out/route.ts`, `app/api/attendance/[id]/verify/route.ts`, `app/api/attendance/[id]/flag/route.ts`, `app/(dashboard)/attendance/page.tsx`, `components/attendance/LiveCameraCapture.tsx`
* **Specs:**
  1. **Live Camera Capture:** Use `navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } })` to capture live frames as `Blob`. **Do not provide a normal file-picker/gallery fallback.** Capture device GPS coordinates via `navigator.geolocation` (if denied, record `GPS Unavailable` without penalizing the worker).
  2. **Server-Side Watermarking (`runtime = "nodejs"`):**
     * Verify session and `Application` ownership; enforce state transitions (`NOT_STARTED` → `CHECKED_IN` → `CHECKED_OUT`).
     * Generate authoritative server timestamp (`Asia/Kuala_Lumpur`).
     * Compute SHA-256 hash of the raw image buffer.
     * Use `sharp` + SVG overlay to burn the tamper-evident watermark (`JOMPARTTIME ATTENDANCE EVIDENCE`, Worker Name, `CHECK-IN`/`CHECK-OUT`, Server Time, Venue, Device-Reported GPS, Evidence ID).
     * Upload both raw (`check-in-original.jpg`) and watermarked (`check-in-watermarked.jpg`) files to Supabase Storage `attendance/{workerId}/{attendanceId}/`.
  3. **Hours Calculation & PIC Verification:** Compute `verifiedHours` upon check-out; build PIC verification view to inspect both watermarked photos and mark records `VERIFIED` or `FLAGGED_FOR_REVIEW` (never triggering automated penalties).

---

### P2 Workstream (Modular & Async-Friendly — 30%)

#### P2-T1: Global Layout & Landing Page (~1.5 Hours)
* **Branch:** `feature/p2-layout`
* **Files:** `app/page.tsx`, `app/(dashboard)/layout.tsx`, `components/layout/Sidebar.tsx`, `components/layout/MobileNav.tsx`
* **Specs:**
  * Build a mobile-first Landing Page featuring the tagline *"Your Work. Your Word. Your Reputation."* and the 4-step value loop (Discover → Capture with ILMU AI → Verify → Work Passport).
  * Build responsive navigation (desktop sidebar + mobile bottom bar) adapting to `user.role`:
    * **Worker:** Home, Jobs, Calendar, Bot, Attendance, Passport, Profile.
    * **Employer:** Dashboard, My Jobs, Applications, Attendance, Reviews, Company Profile.

#### P2-T2: Job Marketplace & Employer Applicant Management (~4 Hours)
* **Branch:** `feature/p2-marketplace`
* **Files:** `lib/services/job.service.ts`, `app/api/profile/employer/route.ts`, `app/api/jobs/**`, `app/api/applications/**`, `app/(dashboard)/marketplace/**`, `app/(dashboard)/applications/page.tsx`, `app/(dashboard)/employer/**`
* **Specs:**
  * Employer Profile CRUD (`GET/PUT /api/profile/employer`) and Job CRUD (`GET/POST /api/jobs`, `GET/PUT/DELETE /api/jobs/:id`).
  * Worker Marketplace (`OPEN` jobs) with keyword, location, and date filters. On the Job Details page, call P1's `POST /api/calendar/check-conflict` to display schedule overlap warnings before applying.
  * Worker `Apply` endpoint (`POST /api/jobs/:id/apply`) enforcing `@@unique([jobId, workerId])`.
  * Employer Applicant Review page displaying each applicant's `WorkerProfile` (skills, languages, ComCard link, rating), `Accept`/`Reject` status updates, and a one-click `https://wa.me/{phone}?text=...` coordination button.

#### P2-T3: Bidirectional Post-Shift Reviews (~2 Hours)
* **Branch:** `feature/p2-reviews`
* **Files:** `lib/services/review.service.ts`, `app/api/reviews/**`, `app/(dashboard)/reviews/page.tsx`, `components/reviews/ReviewModal.tsx`
* **Specs:**
  * Unlock review submission only when `Attendance.status` is `CHECKED_OUT` or `VERIFIED`. Derive `authorUserId` strictly from the authenticated server session.
  * Support independent submissions for both directions (`EMPLOYER_TO_WORKER` and `WORKER_TO_EMPLOYER`), enforcing `@@unique([attendanceId, direction])`.
  * Validate 1–5 integer rating, max 500-character comment, and predefined endorsement tags from SRS Section 17.1:
    * **PIC → Worker:** `Punctual`, `Zero FFK`, `Proactive`, `Professional`, `Good Communication`, `Team Player`, `Fast Learner`, `Reliable`.
    * **Worker → PIC:** `Prompt Payment`, `Clear Briefing`, `Accurate Job Info`, `Professional`, `Responsive PIC`, `Organised Event`, `Fair Treatment`.

#### P2-T4: Public Work Passport & Role Dashboards (~2.5 Hours)
* **Branch:** `feature/p2-passport`
* **Files:** `lib/services/passport.service.ts`, `app/api/passport/**`, `app/(dashboard)/passport/page.tsx`, `app/passport/public/[token]/page.tsx`, `app/(dashboard)/dashboard/page.tsx`
* **Specs:**
  * Dynamically aggregate metrics in `passport.service.ts`:
    * `completedShifts`: Count of `Attendance` records with `verificationStatus = VERIFIED`.
    * `verifiedHours`: Sum of `verifiedHours` across verified attendances.
    * `averageRating` & `totalReviews`: Mean and count of published `EMPLOYER_TO_WORKER` reviews.
    * `endorsements`: Frequency count of endorsement tags sorted descending.
  * **Privacy Guardrails:** Return `404` when `isPassportPublic === false`. Never expose `email`, `phone`, attendance GPS coordinates, or raw check-in/out photos on public routes.
  * Include a one-click "Copy Share Link" button and role-specific overview cards on `app/(dashboard)/dashboard/page.tsx`.

---

## 4. Multi-Agent Coordination & Final QA Checklist

### 4.1 Agent Execution Guardrails
1. **Context First:** Instruct Antigravity, Claude Code, and Codex to read `docs/JOMPARTTIME_SRS_V2.md` and `prisma/schema.prisma` before generating code.
2. **Directory Fencing:** Explicitly scope every prompt to the agent's assigned folders so P1 and P2 branches merge cleanly without conflicts.
3. **Pre-Merge Gate:** Run `npx tsc --noEmit && npm run build` before merging any feature branch into `main`.

### 4.2 Sunday Pilot & Tuesday Submission Checklist
* [ ] **14-Step End-to-End Flow Verified:** Sign up → Upload & AI-parse ComCard → Post & apply for job → Accept applicant → Paste Manglish WhatsApp shift → Trigger schedule conflict alert → Live camera Check-In & Check-Out with server watermarks → PIC verification → Bidirectional star + tag reviews → View unauthenticated Public Work Passport.
* [ ] **Security & Privacy Verified:** Private passports blocked; cross-role API mutations rejected; `ILMU_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` kept strictly server-side; zero automated FFK penalty/ban logic.
* [ ] **Pilot Evidence Collected:** Real watermarked check-in/out photo, Manglish AI extraction & conflict screenshot, public Passport link, and real friend/PIC testimonial quote.
* [ ] **Hackathon Deliverables Ready:** Live Vercel URL, public GitHub repository (with commits between Dec 1–7 and `README.md`), 2-minute demo video, and one-line target user statement + proof of use.