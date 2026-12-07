# JomParttime — Team Implementation Log (`team_log.md`)

**Last updated:** 2026-12-06 19:23 MYT  
**Current Sprint / Phase:** Brand Logo & Favicon Unification (`feat/update-brand-logo` → `main`)  
**Build Status:** Passing (`npx prisma generate`, `npm test` 87/87, `npx tsc --noEmit`, `npm run lint`, `npm run build`)

## 1. Module Status Overview
| Module | Owner | Branch | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Phase 0: Foundation & Environment Setup | P1 / Antigravity | `main` (merged from `feature/p0-foundation`) | Merged to `main` | Next.js 16.5.0, Prisma 6.19.3, shadcn/ui, DESIGN.md tokens, core backend/frontend/shared utilities; ready for P1/P2 branching |
| P1-M1: Auth & Onboarding | P1 / Antigravity | `main` (merged from `feature/p1-auth-profile`) | Merged to `main` | Zod schemas, `auth.service.ts`, `/api/auth/{register,login,logout,session}`, `/login` & `/register` UI + initial Supabase Prisma migration & seed |
| P1-M2: ILMU AI & ComCard | P1 / Antigravity | `main` (merged from `feature/p1-comcard`) | Merged to `main` | `ilmu.service.ts` (15s timeout + Zod), `comcard.service.ts`, `storage.ts`, `/api/profile/worker*`, `/api/ai/comcard`, `/profile` UI |
| P1-M3: JomParttime Bot | P1 / Antigravity | `main` (merged from `feature/p1-bot-capture`) | Merged to `main` | `capture.service.ts`, `/api/captures/*`, `/api/ai/{job-extraction,change-detection}`, `/bot` UI (EN/BM/Manglish/ZH + conflict & diff cards) |
| P1-M4: Unified Calendar & Conflict Engine | P1 / Antigravity | `main` (merged from `feature/p1-calendar`) | Merged to `main` | `calendar-math.ts`, `calendar.service.ts`, `/api/calendar/{,check-conflict,export}`, `/calendar` UI, 6/6 unit tests |
| P1-M5: Live Camera Attendance & Watermark | P1 / Antigravity | `main` (merged from `feature/p1-attendance`) | Completed & Merged to `main` | Compulsory `getUserMedia` camera (no gallery fallback), `sharp`+SVG watermark + SHA-256, `/api/attendance/[id]/*` (unified `[id]` slug), `/attendance*`, `/employer/jobs/[id]/attendance`, 5/5 unit tests |
| P2-T1: Global Layout & Landing Page | P2 / Claude Code | `main` (merged from `feature/p2-layout`) | Merged to `main` | Public landing `/`, role-aware `(dashboard)` shell (top nav + mobile tab bar + user menu/sign-out), minimal `/dashboard` home |
| P2-T2: Job Marketplace & Applicants | P2 | `main` (merged from `feature/p2-marketplace`) | Merged to `main` | Employer profile, job CRUD, marketplace + filters, apply with conflict check, applicant review (Accept/Reject, wa.me, ComCard, Passport), worker applications tracker; 16 unit tests |
| P2-T3: Bidirectional Reviews | P2 | `main` (merged from `feature/p2-reviews`) | Merged to `main` | `review.service.ts`, `/api/reviews*`, `/reviews` (To review / Given / Received + modal), review links on applicant and application cards; 10 unit tests |
| P2 Visual UI (data visualisation pass) | P2 | `main` (merged from `feature/p2-visual-ui`) | Merged to `main` | `frontend/components/viz/*` (ring gauge, h-bar list, segment bar, lifecycle stepper, column chart, 14-day shift timeline, experience network) wired into dashboards, passport, applications, job cards, reviews; 7 unit tests |
| P2 Notifications & Employer Nav | P2 | `main` (merged from `feature/p2-notifications`) | Merged to `main` | Derived in-app notification bell (FR-10.1–10.4, FR-03.9), `GET /api/notifications`; employer nav gains Applications + Attendance as `/employer/jobs?view=…`; TC-40 verified |
| P2-T4: Public Work Passport & Dashboards | P2 | `main` (merged from `feature/p2-passport`) | Merged to `main` | `passport.service.ts`, `/api/passport/{me,settings,public/[token]}`, `/passport` (visibility + copy link + completion), public `/passport/public/[token]`, role dashboards on `/dashboard`; 6 unit tests |

## 2. Implemented Features
- Initialized Next.js App Router Modular Monolith (`next@16.5.0`, React 19, TypeScript `strict: true`, Tailwind CSS v4, ESLint).
- Configured `tsconfig.json` path aliases (`@/*`, `@/frontend/*`, `@/backend/*`, `@/shared/*`) and `next.config.ts` (`serverExternalPackages: ["sharp"]`).
- Installed `shadcn/ui` primitives into `frontend/components/ui/` (`button`, `card`, `input`, `textarea`, `badge`, `dialog`, `tabs`, `select`, `switch`, `skeleton`, `sonner`).
- Applied `DESIGN.md` typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono` in `app/layout.tsx`) and `:root` CSS variables in `app/globals.css`.
- Created `prisma/schema.prisma` with all 8 models (`User`, `WorkerProfile`, `EmployerProfile`, `Job`, `Application`, `JobCapture`, `Attendance`, `Review`), all SRS v2.0 enums, `directUrl = env("DIRECT_URL")`, `WorkerProfile.passportToken @unique @default(cuid())`, `Application @@unique([jobId, workerId])`, and `Review @@unique([attendanceId, direction])`.
- Prepared PostgreSQL `CHECK` constraints (`review_rating_range`, `job_valid_time_range`, `capture_valid_time_range`) in `prisma/sql/check_constraints.sql` (no live DB configured yet).
- Created `prisma/seed.ts` with 1 demo Employer (`employer@jomparttime.my`), 1 demo Worker (`worker@jomparttime.my`), and 3 Malaysian part-time shifts (Mid Valley Event Crew, KLCC Brand Promoter, Sunway Expo Usher) in `Asia/Kuala_Lumpur`.
- Implemented core shared infrastructure respecting strict import boundaries: `.env.example`, `backend/db/prisma.ts`, `backend/supabase/server.ts`, `backend/supabase/admin.ts`, `backend/auth/session.ts`, `backend/auth/permissions.ts`, `backend/http/api-response.ts`, `shared/constants/index.ts`, `shared/types/api.ts`, `frontend/lib/utils.ts`, and `frontend/lib/api-client.ts`.
- **P1-M1 Auth & Role Onboarding:** Implemented `shared/validations/auth.ts` (`registerSchema`, `loginSchema`), `backend/services/auth.service.ts` (atomic Supabase Auth + Prisma `User` + `WorkerProfile`/`EmployerProfile` creation with orphan rollback on failure & `409 CONFLICT` duplicate handling), `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`, and `DESIGN.md`-compliant `/login` and `/register` pages with Worker/Employer role selector.
- **P1-M2 ILMU AI & ComCard:** Implemented `shared/validations/profile.ts` (`comCardExtractionSchema`, `updateWorkerProfileSchema`), `backend/supabase/storage.ts` (private `comcards` bucket validation + signed URLs), `backend/services/ilmu.service.ts` (`callIlmuJson` 15s timeout + Zod + `extractComCardWithIlmu`), `backend/services/comcard.service.ts`, `GET/PUT /api/profile/worker`, `POST /api/profile/worker/comcard`, `POST /api/ai/comcard`, and Human-in-the-Loop `/profile` UI (`ComCardUpload`, `ComCardReviewForm`, `WorkerProfileForm`).
- **P1-M3 JomParttime Bot:** Implemented `shared/validations/capture.ts` (`externalJobExtractionSchema`, `scheduleChangeDetectionSchema`), extended `ilmu.service.ts` (`extractExternalJobWithIlmu` with MYT reference timestamp, `detectScheduleChangeWithIlmu`), `backend/services/capture.service.ts` (strict worker ownership, half-open overlap check, `PENDING_CONFIRMATION` → `CONFIRMED`/`CONFLICTED`/`CANCELLED`), `/api/captures/*`, `/api/ai/{job-extraction,change-detection}`, and `/bot` UI (`ChatCaptureInput`, `ExtractionPreviewCard`, `ScheduleDiffCard`).
- **P1-M4 Unified Calendar & Conflict Engine:** Implemented `shared/validations/calendar.ts`, `shared/lib/calendar-math.ts` (`hasTimeOverlap`, `hasBufferGapWarning`, RFC 5545 `buildIcsContent`), `backend/services/calendar.service.ts` (merges `Application(ACCEPTED)` + `JobCapture`), `GET /api/calendar`, `POST /api/calendar/check-conflict`, `GET /api/calendar/export`, `/calendar` UI (`ShiftCalendar`, `EventBadge`, `ConflictAlertDialog`), and `tests/calendar.test.ts` (6/6 passing).
- **P1-M5 Compulsory Live Camera Attendance & Watermarking:** Implemented `shared/lib/attendance-math.ts` (`calculateVerifiedHours`, `canTransitionAttendance`), `shared/validations/attendance.ts`, `backend/services/watermark.service.ts` (`sharp` + inline SVG overlay + SHA-256), `backend/services/attendance.service.ts`, `/api/attendance/*` (`runtime = "nodejs"` on check-in/out, verify, flag), `useCamera` / `useGeolocation` hooks (no gallery fallback), `/attendance`, `/attendance/[applicationId]`, `/employer/jobs/[id]/attendance` UI, and `tests/attendance.test.ts` (5/5 passing).

## 3. In Progress
- P2-T1 (`feature/p2-layout`) → P2-T2 (`feature/p2-marketplace`) → P2-T3 (`feature/p2-reviews`) → P2-T4 (`feature/p2-passport`) complete, each branched from the previous one; merge in that order (or merge `feature/p2-passport` alone, which contains all four).
- **Not yet verified end-to-end against the live DB** on the P2 machine: `.env` `DATABASE_URL` / `DIRECT_URL` still hold the `[PROJECT-REF]` / `[PASSWORD]` placeholders.

## 4. Next / Pending Dependencies
- **Live Environment:** `.env` / `.env.local` configured for Supabase PostgreSQL; initial migration `20261204095900_init`, `prisma/sql/check_constraints.sql`, and `prisma/seed.ts` applied. Ensure `ILMU_API_BASE_URL` and `ILMU_API_KEY` are set before P1-M2/M3.
- **Supabase Dashboard:** Ensure email confirmation is disabled for MVP and private Storage buckets `comcards` and `attendance` are created.

## 5. API, Schema & Environment Changes
- **Review Reporting & Moderation (`FR-07.10`, `FR-07.11`, P2):**
  - `shared/validations/review.ts`: Added `reportReviewSchema`, `moderateReviewSchema`, `ModerationReviewItemDto`; added `moderationStatus`, `reportedAt`, `reportReason` on `ReviewDto` and `isModerator` on `ReviewInboxDto`.
  - `shared/lib/review-rules.ts`: Added `canReportReview` (recipient-only check) and `resolveModerationOutcome` (`REMOVED` → `isPublished: false`).
  - `POST /api/reviews/[id]/report`: Subject/recipient reports a published review (`moderationStatus = "PENDING"`, keeps `isPublished = true`, `409 ALREADY_REPORTED` on duplicate).
  - `GET /api/reviews/moderation` & `PATCH /api/reviews/[id]/moderate`: `requireModerator()`-protected queue and `UPHELD`/`REMOVED` moderation actions (zero automated account penalties).
- **Public Passport Section Visibility (`FR-08.8`, P2):**
  - `shared/validations/passport.ts`: Extended `updatePassportSettingsSchema` for partial updates (`isPassportPublic?`, `showSkills?`, `showReviews?`, `showHistory?` with at-least-one refinement); added `visibility: PassportVisibilitySettings` to `PublicPassportDto` / `MyPassportDto`.
  - `shared/lib/passport-rules.ts`: Added `redactPassportSections(passport, visibility)` pure server-side redaction helper.
  - `backend/services/passport.service.ts`: Persisted `passportShowSkills`, `passportShowReviews`, `passportShowHistory` in `updatePassportSettings`; applied `redactPassportSections` in `getPublicPassport` so hidden sections never leak in public JSON/RSC payloads.
- **Passport Section Visibility & Review Moderation Schema/Auth (`FR-08.8`, `FR-07.10/11`, P1):**
  - `prisma/schema.prisma`: Added `passportShowSkills`, `passportShowReviews`, `passportShowHistory` (`Boolean @default(true)`) on `WorkerProfile`; added `ReviewModerationStatus` enum (`NONE`, `PENDING`, `UPHELD`, `REMOVED`); added `reportedAt`, `reportedByUserId`, `reportReason`, `moderationStatus`, `moderatedAt`, `moderatedByUserId`, `moderationNote`, and `@@index([moderationStatus])` on `Review`; deployed migration `20261205105300_add_passport_sections_and_review_moderation`.
  - `backend/auth/session.ts`: Exported `isModerator(user)` and `requireModerator()` reading `MODERATOR_EMAILS`.
  - `.env.example`: Documented `MODERATOR_EMAILS=employer@jomparttime.my`.
- **Notifications & employer nav (P2, `feature/p2-notifications`):**
  - **New route (P2-authored):** `GET /api/notifications` (any signed-in role) → `{ generatedAt, items: NotificationItem[] }`, newest first, max 30, last 30 days. Derived on read; **no schema change, no new table, no new env var**.
  - **New shared file (P2-authored, in P1-owned `shared/`):** `shared/validations/notification.ts` (`NotificationItem`, `NotificationFeedDto`, kinds/tones). P1 please acknowledge.
  - **Shared DTO change (P1-owned file):** `EmployerJobDto.attendance` `{ notStarted, checkedIn, awaitingVerification, verified, flagged }` added in `shared/validations/job.ts`; filled by `listEmployerJobs` / `getEmployerJob` / create / update.
  - `/employer/jobs` accepts `?view=applications|attendance` (same route, no new page).
- **Visual UI DTO additions (P2, `feature/p2-visual-ui`):**
  - `PublicPassportDto` (and `GET /api/passport/public/:token`, `/api/passport/me`) gained `monthlyHours` (6 MYT months of verified hours), `ratingDistribution` (5→1 stars) and `networkShifts` (job title, company, category, hours only, max 200, no PII).
  - `WorkerDashboardDto` gained `generatedAt`, `timelineStart`, `timeline` (14 days: confirmed / external / conflict / pending), `monthlyHours`, `applicationMix`, `reputation`; recent applications carry `attendanceStatus`.
  - `EmployerDashboardDto` gained `funnel` (applied → selected → checked out → verified → reviewed), `applicationsByDay` (14 MYT days), `ratingDistribution`, `averageReceived`.
  - **New shared file (P2-authored, in P1-owned `shared/`):** `shared/lib/viz-math.ts` (pure MYT bucketing, rating distribution, lifecycle mapping). P1 please acknowledge.
- **Passport & Dashboard APIs (P2-T4):**
  - `GET /api/passport/me` (`WORKER`): own passport + `token`, `isPublic`, `publicPath`, completion checklist.
  - `PATCH /api/passport/settings` (`WORKER`): `{ isPassportPublic: boolean }`.
  - `GET /api/passport/public/:token` (no auth): strict allowlist (name, headline, bio, avatar, skills, languages, member-since, reputation, endorsements, categories, verified history, recent employer reviews). `404 NOT_FOUND` for both private and unknown tokens. Never returns email, phone, GPS, photos, height/weight or internal IDs.
  - Aggregation: shifts/hours from `Attendance.verificationStatus = VERIFIED` only; rating/endorsements from published `EMPLOYER_TO_WORKER` reviews.
  - `/dashboard` is server-rendered from `dashboard.service.ts` (no public API).
- **Review APIs (P2-T3):**
  - `GET /api/reviews`: Review inbox for the signed-in Worker or Employer: review tasks (one per attendance past `NOT_STARTED`, with `eligible` / `blockReason` / `myReview`), reviews received, summary counts.
  - `POST /api/reviews`: Submit `{ attendanceId, direction, rating 1-5, tags[], comment? }`. Direction must match the caller's role; `authorUserId` always comes from the session. `409 REVIEW_LOCKED` unless attendance is `CHECKED_OUT` or `VERIFIED`; `409 DUPLICATE_REVIEW` on the `@@unique([attendanceId, direction])` constraint; `403` unless the caller owns the attendance (worker) or the job (employer).
  - `GET /api/reviews/eligibility/[attendanceId]`: Can the caller review this shift, and why not.
  - `GET /api/reviews/worker/[workerId]`, `GET /api/reviews/employer/[employerId]`: Published reviews received (signed-in users).
  - `ApplicantDto` and `WorkerApplicationDto` gained `attendanceId: string | null`.
- **Marketplace & Employer APIs (P2-T2):**
  - `GET/PUT /api/profile/employer`: Employer company/PIC profile (`EMPLOYER` only).
  - `GET /api/jobs` (any signed-in user; `q`, `location`, `category`, `date` (MYT day), `minRate` filters; `OPEN` + not-ended only) & `POST /api/jobs` (`EMPLOYER`; `publish: true` → `OPEN`, else `DRAFT`).
  - `GET /api/jobs/:id` (DRAFT/CANCELLED visible to owner only; includes worker's own application + P1 `detectConflicts` result), `PUT /api/jobs/:id` (owner; partial fields + `status` via `canTransitionJobStatus`), `DELETE /api/jobs/:id` (owner; deletes an untouched DRAFT, else OPEN→CLOSED / DRAFT→CANCELLED).
  - `POST /api/jobs/:id/apply` (`WORKER`; only OPEN + not started; duplicate → `409 ALREADY_APPLIED`; WITHDRAWN re-applies; overlap → `409 CONFLICT_UNACKNOWLEDGED` unless `acknowledgeConflict: true`).
  - `GET /api/jobs/:id/applications` (owner): applicants with skills/languages, signed ComCard URL, public passport path, rating/verified-shift counts, `wa.me` link, pending-applicant conflicts.
  - `PATCH /api/applications/:id/status`: employer `ACCEPTED`/`REJECTED` on own jobs (accept re-runs conflict check, `acknowledgeConflict` to override); worker `WITHDRAWN` on own PENDING or pre-check-in ACCEPTED.
  - `GET /api/applications/my` (`WORKER`).
  - **New shared files (P2-authored, in P1-owned `shared/`; no existing P1 file changed):** `shared/validations/job.ts` (Zod schemas + DTOs) and `shared/lib/job-rules.ts` (pure rules). P1 please acknowledge or move.
- **Employer / PIC Bot APIs & Schema (P1 Enhancement):**
  - `prisma/schema.prisma`: Added `telegramChatId String? @unique` on `EmployerProfile` + migration `20261204144900_add_employer_telegram_chat_id`.
  - `GET` & `POST /api/bot/employer`: Employer bot drafts/roster & Telegram link status; extracts pasted job posts into `Job` (`status: "DRAFT"` only, never auto-`OPEN`).
  - `PATCH` & `DELETE /api/bot/employer/[id]`: Edit draft fields, `publish` (`DRAFT` → `OPEN`), `cancel` (`CANCELLED`), or delete a `DRAFT` job (strict `EMPLOYER` role + ownership check).
  - `DELETE /api/bot/employer/telegram`: Unlinks `EmployerProfile.telegramChatId`.
  - `POST /api/webhooks/telegram`: Extended with `/start emp_<employerProfileId>`, `/link emp_<id>`, `/roster`, `/shifts`, and Employer message → `DRAFT` `Job` creation.
- **Telegram Bot Webhook APIs (P1 Enhancement):**
  - `POST /api/webhooks/telegram`: Verifies `x-telegram-bot-api-secret-token` (when `TELEGRAM_WEBHOOK_SECRET` is set), links/unlinks via `/start <token>`, `/link <token>`, `/unlink`, and captures forwarded job messages via ILMU AI + conflict/change detection into `JobCapture(source: "TELEGRAM", commitmentStatus: "PENDING_CONFIRMATION")`.
  - `GET` & `DELETE /api/profile/worker/telegram`: Worker connection status, deep link, `/start <token>` fallback, and unlink.
- **Attendance & PIC Verification APIs (P1-M5):**
  - `GET /api/attendance` & `GET /api/attendance/[id]` (where `[id]` = `applicationId`): Worker's accepted shifts & signed watermarked photo URLs.
  - `POST /api/attendance/[id]/check-in` & `POST /api/attendance/[id]/check-out` (`runtime = "nodejs"`, where `[id]` = `applicationId`): Server MYT timestamp, SHA-256 raw hash, `sharp`+SVG watermark, private `attendance` bucket storage, `verifiedHours` calculation.
  - `PATCH /api/attendance/[id]/verify` & `PATCH /api/attendance/[id]/flag` (where `[id]` = `attendanceId`): Employer/PIC verification (`VERIFIED` / `FLAGGED_FOR_REVIEW`), zero automated FFK penalties.
- **Unified Calendar & Conflict APIs (P1-M4):**
  - `GET /api/calendar`: Returns unified `CalendarEventDto[]` + `{ total, confirmed, pending, conflicted }` summary.
  - `POST /api/calendar/check-conflict`: Validates `{ startAt, endAt, excludeId?, bufferMinutes? }` and returns `{ hasConflict, conflicts, bufferWarnings }` (ready for P2's `/marketplace/[id]` Apply flow).
  - `GET /api/calendar/export`: Returns RFC 5545 `text/calendar` `.ics` file of confirmed shifts.
- **External Job Capture & Bot APIs (P1-M3):**
  - `GET/POST /api/captures`, `GET/PATCH /api/captures/[id]`, `POST /api/captures/[id]/extract`, `PATCH /api/captures/[id]/confirm`, `PATCH /api/captures/[id]/cancel`
  - `POST /api/ai/job-extraction` (supports text or image screenshot; MYT relative date resolution; returns `AI_UNAVAILABLE` on timeout/missing key for manual fallback)
  - `POST /api/ai/change-detection` (detects & applies Old vs. New schedule diffs with explicit worker confirmation)
- **Worker Profile & ComCard AI APIs (P1-M2):**
  - `GET /api/profile/worker` & `PUT /api/profile/worker`: Authenticated `WORKER` profile read/update (with signed `comCardSignedUrl`).
  - `POST /api/profile/worker/comcard`: Uploads ComCard (PDF/JPEG/PNG/WebP, max 10MB) to private `comcards` bucket.
  - `POST /api/ai/comcard`: Extracts `WORKER_COMCARD` structured preview via ILMU AI (15s timeout, Zod validated) without mutating profile; returns `AI_UNAVAILABLE` on timeout/missing key for graceful manual fallback.
- **Auth APIs (P1-M1):**
  - `POST /api/auth/register`: Validates `fullName`, `email`, `password`, `role` (`WORKER | EMPLOYER`), `companyName` (required for `EMPLOYER`); creates Supabase Auth user + Prisma `User` + role profile; returns `201 { success: true, data: { user } }` or `409 CONFLICT`.
  - `POST /api/auth/login`: Authenticates via Supabase SSR client, resolves Prisma `User` + profiles; returns `200 { success: true, data: { user } }` or `401 UNAUTHORIZED`.
  - `POST /api/auth/logout`: Signs out Supabase session cookie; returns `200 { success: true, data: { loggedOut: true } }`.
  - `GET /api/auth/session`: Returns `200 { success: true, data: { user } }` via `getCurrentUser()` or `401 UNAUTHORIZED`.
- **Schema:** Added `prisma/schema.prisma` (8 models, 9 enums) and `prisma/sql/check_constraints.sql` (3 PostgreSQL CHECK constraints).
- **Env Vars (`.env.example`):** Documented `NEXT_PUBLIC_APP_URL`, `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ILMU_API_BASE_URL`, `ILMU_API_KEY`, `ILMU_MODEL`.
- **API:** None (only `backend/http/api-response.ts` envelope helpers created).

## 6. Key Decisions & Known Issues
- **Prisma 6 Lock:** Installed `prisma@^6` (`6.19.3`) and `@prisma/client@^6` (`6.19.3`) instead of Prisma 7+ so `url` and `directUrl` in `datasource db` remain valid in `prisma/schema.prisma`.
- **Vercel Deployment / DB Env Ops Note (Phase A):** Co-located Vercel SSR/API functions to Tokyo (`"regions": ["hnd1"]`) alongside Supabase (`aws-1-ap-northeast-1.pooler.supabase.com` & Storage). **Action Required in Vercel Environment Variables:** Append `&connection_limit=5` to `DATABASE_URL` in Vercel (alongside `?pgbouncer=true`) to prevent PgBouncer `P1001` pool exhaustion during concurrent dashboard queries.
- **No Live DB Yet:** `npx prisma validate` requires `DATABASE_URL` and `DIRECT_URL` in the environment (fails with `P1012` when `.env` is absent; passes when both env vars are provided). `prisma/sql/check_constraints.sql` is staged for execution once the live DB is connected.
- **No Excluded Dependencies:** `node-canvas`, Redis, and queue libraries were not installed.

- **Route-Group Consolidation for `/bot` (Phase B):** Moved `app/bot/{page,loading}.tsx` into `app/(dashboard)/bot/{page,loading}.tsx` so `/bot` keeps the exact URL specified in `AGENTS.md §5.3` while sharing the persistent `app/(dashboard)/layout.tsx` `<AppShell>` (eliminating nav/`NotificationBell` remounts across `/bot ↔ /dashboard`).

## 7. Implementation History (Chronological Log)

### 2026-12-07 MYT — P2 — Revert to Original Stacked Cobalt Logo
- **Branch:** `main`
- **Implemented:** Per team review, restored the original stacked cobalt JomParttime logo (`public/jomparttime-logo.svg`, `app/icon.svg`, `BrandMark`, `TopNav`) and removed the J-check mark. Light hero surfaces from the previous entry are kept.
- **Validation:** `npx tsc --noEmit`, `npm run lint` exit 0; no horizontal overflow in the employer top bar at 1024px.

### 2026-12-07 MYT — P2 — Consistent Light UI, New Logo & Full Click-Through QA
- **Branch:** `main`
- **Implemented:** Replaced the large obsidian (black) hero panels on the landing page, worker and employer dashboards and Work Passport with one shared light hero surface (white card, soft cobalt tint, cobalt primary buttons). Designed a new brand mark: cobalt rounded tile with a white "J" whose foot is a check tick (verified shift) plus an amber clock-in dot; `BrandMark` now pairs it with a live-text "JomParttime" wordmark (icon-only between `md` and `xl` so the in-app navbar never overflows). Fixed the employer job page keeping a stale title/times after "Edit details" was saved.
- **Files Created:** `public/jomparttime-mark.svg`.
- **Files Modified:** `app/icon.svg`, `frontend/components/layout/{BrandMark,TopNav,LandingPage,LandingAuthCta,WorkerDashboard,EmployerDashboard}.tsx`, `frontend/components/passport/PassportView.tsx`, `frontend/components/marketplace/EmployerJobManager.tsx`, `team_log.md`.
- **Files Deleted:** `public/jomparttime-logo.svg` (replaced by the new mark).
- **Validation:** Click-tested in the running app: login form, sign out, apply (with overlap acknowledgement), withdraw, application filters, notifications, passport visibility toggles, marketplace search, worker review submit, post shift (draft), edit, delete draft, accept, reject, PIC verify attendance. 85 internal links crawled across both roles, no errors. No horizontal overflow at 375 / 768 / 1024 / 1280px. `npx tsc --noEmit`, `npm run lint`, `npm test` (87/87), `npm run build` exit 0. Demo data restored with `npx prisma db seed`.
- **Known Issues / Next Dependency:** The live camera viewfinder (P1 attendance) intentionally stays dark. Login and a few small toggles still use black buttons (small components, acceptable per review).

### 2026-12-07 MYT — P2 — Live Verification, Layout Fixes & Richer Demo Seed
- **Branch:** `main`
- **Implemented:** Verified in the running app: `JOB_FULL` / `JOB_ENDED` on accept, worker-review visibility (self/related employer 200, other worker 404 when reviews hidden), public passport 404 page. Checked every worker and employer view at 375px and 1024px for overflow. Fixed the top-nav user menu overflowing at 1024px (name now shows from `xl`), and the public passport stat labels being cut off on mobile. Extended the seed with 7 verified shifts spread Jul–Dec (both demo workers, mixed 2–5 star reviews in both directions), applications spread across the last 2 weeks, and 2 upcoming shifts (2/4 seats filled, 2 pending decisions) so every dashboard chart has data.
- **Files Modified:** `prisma/seed.ts`, `frontend/components/layout/UserMenu.tsx`, `frontend/components/passport/PassportView.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** None. Seed re-run on live DB (idempotent upserts).
- **Validation:** `npx tsc --noEmit`, `npm run lint`, `npm test` (87/87) exit 0; `npx prisma db seed` exit 0.
- **Known Issues / Next Dependency:** Seed dates are relative to the run day — re-run `npx prisma db seed` right before the demo so "tomorrow" shifts are not in the past.

### 2026-12-07 MYT — P2 — FR/NFR Audit Fixes
- **Branch:** `main`
- **Implemented:** Full-system FR/NFR audit of P2 areas. Enforced `requiredWorkers` capacity and ended-shift guard on application acceptance (FR-03.8, §20.6); restricted `GET /api/reviews/worker/[workerId]` to self, related employers, or public passports with reviews shown (FR-08.7, §19.2); added error boundary and loading skeleton to the public passport page.
- **Files Created:** `app/passport/public/[token]/error.tsx`, `app/passport/public/[token]/loading.tsx`.
- **Files Modified:** `backend/services/job.service.ts`, `app/api/reviews/worker/[workerId]/route.ts`, `team_log.md`.
- **API / Schema / Env Changes:** New 409 codes `JOB_FULL`, `JOB_ENDED`; worker reviews endpoint may now return 404.
- **Validation:** `npx tsc --noEmit`, `npm run lint`, `npm test` (87/87), `npm run build` all exit 0; `prisma migrate status` up to date.
- **Known Issues / Next Dependency:** No rate limiting repo-wide (NFR "where practical") — flag for P1.

### 2026-12-06 19:23 MYT — Frontend Engineer — Brand Logo & Favicon Unification (`feat/update-brand-logo`)
- **Branch:** `feat/update-brand-logo` → `main`
- **Implemented:**
  - `public/jomparttime-logo.svg`: Copied `frontend/src/assets/jomparttime-stacked-cobalt.svg` (`460×272`) as the public brand logo asset.
  - `app/icon.svg`: Created a `128×128` Next.js App Router favicon featuring the `#1D4ED8` cobalt clock-`O` and `#F59E0B` amber hands emblem centered on a crisp white rounded square.
  - `frontend/components/layout/BrandMark.tsx`: Replaced the old blue `"J"` square + plain text with `/jomparttime-logo.svg`, added `size?: "default" | "lg"` (`h-10 sm:h-11` for `64px` navbar, `h-14` for auth headers), `min-h-[44px] shrink-0`, `aria-label="JomParttime"`, and white pill wrapping (`rounded-xl bg-white px-2.5 py-1`) when `inverted` is passed.
  - `app/(auth)/login/page.tsx` & `app/(auth)/register/page.tsx`: Replaced hardcoded dot + text brand links with `<BrandMark size="lg" className="mb-8" />`.
- **Files Created:** `public/jomparttime-logo.svg`, `app/icon.svg`.
- **Files Modified:** `frontend/components/layout/BrandMark.tsx`, `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`, `team_log.md`.
- **Validation:** `npm test` (87/87 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-06 18:02 MYT — Antigravity — Phase B (Structural Fixes): Waterfall Collapse, Dashboard Consolidation, Static `/`, & Streaming (`perf/phase-b-structural-ssr`)
- **Branch:** `perf/phase-b-structural-ssr` (branched from `main` after merging `perf/phase-a-routing-and-db`)
- **Implemented:**
  - **Task B1 (`backend/services/job.service.ts`, `app/(dashboard)/employer/jobs/[id]/page.tsx`):** Added `getEmployerJobWithApplicants` (2 DB waves instead of 4 + N+1: Wave 1 single `job.findUnique` with `relationLoadStrategy: "join"` and ownership check; Wave 2 `Promise.all` for `review.groupBy`, `attendance.groupBy`, bulk overlapping `application`/`jobCapture` queries for `PENDING` applicants, and single batched `createSignedFileUrls` call). Updated `getEmployerJob` (2 queries → 1 query) and upgraded `listJobApplicants` (`GET /api/jobs/[id]/applications`) to share the bulk conflict + batched signing helper. Wired `/employer/jobs/[id]` page to `getEmployerJobWithApplicants`.
  - **Task B2 (`backend/services/job.service.ts`):** Parallelized `getJobDetailForViewer` (`/marketplace/[id]`) for worker viewers from 3 sequential waves into 1 `Promise.all` wave (4 parallel queries) with in-memory `hasTimeOverlap` + `hasBufferGapWarning` (60m) computation.
  - **Task B3 (`backend/services/dashboard.service.ts`, `backend/services/review.service.ts`):** Consolidated `getWorkerDashboard` from 12 queries → 4 parallel queries (single `application.findMany`, `jobCapture.findMany`, `attendance.findMany`, `review.findMany`, deriving timeline, reminders, mix, hours, and passport completion in memory) and `getEmployerDashboard` from 14 queries → 2 parallel queries (single `job.findMany` + `review.findMany`, exporting `reviewInclude` from `review.service.ts`).
  - **Task B4 (`app/(dashboard)/bot/*`, `app/page.tsx`, `frontend/components/layout/LandingPage.tsx`, `frontend/components/layout/LandingAuthCta.tsx`):** Consolidated `/bot` into `app/(dashboard)/bot/{page,loading}.tsx` (removed duplicate `<AppShell>`, added `<Suspense>` around `BotContent`, deleted `app/bot/`); removed `force-dynamic` and server `getCurrentUser()` from `app/page.tsx` so `/` builds as Static (`○`) for Edge CDN, with client-side `/api/auth/session` check inside `LandingAuthCta.tsx` updating CTAs cleanly when signed in.
  - **Task B5 (6 client components + 5 `(dashboard)` pages):** Wrapped bare `router.refresh()` calls in `startTransition(() => router.refresh())` across `LiveCameraCapture.tsx`, `PassportSettingsCard.tsx`, `ReviewModal.tsx`, `ReviewsWorkspace.tsx`, `EmployerProfileForm.tsx`, and `JobForm.tsx`; added `<Suspense fallback={<PageBodySkeleton ... />}>` streaming around async DB bodies (with static headers rendered immediately) in `/attendance`, `/passport`, `/profile`, `/applications`, and `/employer/jobs`.
- **Files Created:** `app/(dashboard)/bot/page.tsx`, `app/(dashboard)/bot/loading.tsx`, `frontend/components/layout/LandingAuthCta.tsx`.
- **Files Modified:** `backend/services/job.service.ts`, `backend/services/dashboard.service.ts`, `backend/services/review.service.ts`, `app/(dashboard)/employer/jobs/[id]/page.tsx`, `app/page.tsx`, `frontend/components/layout/LandingPage.tsx`, `frontend/components/attendance/LiveCameraCapture.tsx`, `frontend/components/passport/PassportSettingsCard.tsx`, `frontend/components/reviews/ReviewModal.tsx`, `frontend/components/reviews/ReviewsWorkspace.tsx`, `frontend/components/marketplace/EmployerProfileForm.tsx`, `frontend/components/marketplace/JobForm.tsx`, `app/(dashboard)/attendance/page.tsx`, `app/(dashboard)/passport/page.tsx`, `app/(dashboard)/profile/page.tsx`, `app/(dashboard)/applications/page.tsx`, `app/(dashboard)/employer/jobs/page.tsx`, `team_log.md`.
- **Files Deleted:** `app/bot/page.tsx`, `app/bot/loading.tsx`.
- **Before → After Query Counts:** `/employer/jobs/[id]`: `4 waves + N+1 conflicts + N signings` → `2 waves (1 job query + 1 bulk Promise.all + 1 batch sign)`; `/marketplace/[id]` (worker): `3 waves` → `1 wave (4 parallel queries)`; `/dashboard`: Worker `12 queries` → `4 parallel queries`, Employer `14 queries` → `2 parallel queries`; `/`: `force-dynamic + auth/DB` → `Static (○)` Edge-cacheable.
- **Validation:** `npx prisma generate` (exit 0), live PgBouncer query check (`getEmployerJobWithApplicants`, `getJobDetailForViewer`, `getWorkerDashboard`, `getEmployerDashboard` — all passed, zero `P1001`/Prisma errors), `npm test` (87/87 in 31 suites), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0; `/` marked `○`, `/bot` resolved at `/bot`).

### 2026-12-06 17:52 MYT — Antigravity — Phase A (Quick Wins): Routing, `hnd1` Co-location, `relationJoins`, & Waterfall Elimination (`perf/phase-a-routing-and-db`)
- **Branch:** `perf/phase-a-routing-and-db`
- **Implemented:**
  - **Task A1 (`vercel.json`, `backend/db/prisma.ts`, `prisma/schema.prisma`, core services):** Switched Vercel compute region from `sin1` to `hnd1` (Tokyo) to co-locate SSR/API functions with Supabase (`ap-northeast-1`); assigned `globalForPrisma.prisma = prisma` unconditionally for warm serverless pool reuse; enabled `previewFeatures = ["relationJoins"]` and applied `relationLoadStrategy: "join"` to `session.ts` (`loadCurrentUser`), `job.service.ts` (`listOpenJobs`, `listEmployerJobs`), `review.service.ts` (`getReviewInbox`, `listWorkerReviews`, `listEmployerReviews`), `attendance.service.ts` (`listWorkerAttendanceShifts`, `listJobAttendanceForEmployer`), and `passport.service.ts` (`buildPassport`, `getPublicPassport`). All 9 queries verified clean through PgBouncer (`?pgbouncer=true`), including `_count` with `where` clauses.
  - **Task A2 (`backend/services/review.service.ts`):** Removed nested `include: reviewInclude` inside `getReviewInbox`'s `reviews: { where: { direction } }` relation (selecting scalar `Review` fields and building `myReview` from the already-fetched `att.application.job` and `att.worker.user`) and parallelized `prisma.attendance.findMany` with `listWorkerReviews`/`listEmployerReviews` via `Promise.all`.
  - **Task A3 (`app/passport/public/[token]/page.tsx`, `backend/services/passport.service.ts`):** Wrapped `getPublicPassport` in React `cache(...)` so `generateMetadata` and `PublicPassportPage` share one server fetch per request; added optional `preloadedProfile` to `buildPassport` so `getMyPassport` (used on `/passport` and `/dashboard`) and `getPublicPassport` eliminate redundant `WorkerProfile` queries while preserving 404/redaction guardrails.
  - **Task A4 (`backend/supabase/admin.ts`, `backend/supabase/storage.ts`, `backend/services/attendance.service.ts`, attendance pages):** Cached Supabase admin client as a module singleton; added bounded in-memory signed-URL cache (max 500 entries, 30-min TTL for 60-min URLs) and batch `createSignedFileUrls`; added `options?: { includeSignedUrls?: boolean }` to `listWorkerAttendanceShifts` (passing `false` from `app/(dashboard)/attendance/page.tsx`); added `employerProfileId` passthrough + batch `createSignedFileUrls` to `listJobAttendanceForEmployer` (wired from `app/(dashboard)/employer/jobs/[id]/attendance/page.tsx`).
  - **Task A5 (`backend/services/notification.service.ts`):** Passed `workerProfileId: worker.id` into `getUnifiedWorkerCalendar(user.id, { from: now, workerProfileId: worker.id })` to eliminate redundant `workerProfile.findUnique` on `GET /api/notifications`.
  - **Task A6 (`AppShell.tsx`, `TopNav.tsx`, `MobileTabBar.tsx`, 4 new `loading.tsx`):** Added `PageSkeleton` `loading.tsx` routes for `/attendance/[applicationId]`, `/employer/jobs/[id]`, `/employer/jobs/[id]/attendance`, and `/employer/jobs/new`; wrapped `<TopNav>` and `<MobileTabBar>` in height-preserving `<Suspense>` boundaries in `AppShell.tsx`; removed explicit `prefetch={true}` from `TopNav.tsx` and `MobileTabBar.tsx` to stop 7-route viewport prefetch storms.
- **Files Created:** `app/(dashboard)/attendance/[applicationId]/loading.tsx`, `app/(dashboard)/employer/jobs/[id]/loading.tsx`, `app/(dashboard)/employer/jobs/[id]/attendance/loading.tsx`, `app/(dashboard)/employer/jobs/new/loading.tsx`.
- **Files Modified:** `vercel.json`, `backend/db/prisma.ts`, `prisma/schema.prisma`, `backend/auth/session.ts`, `backend/services/job.service.ts`, `backend/services/review.service.ts`, `backend/services/passport.service.ts`, `backend/services/attendance.service.ts`, `backend/services/notification.service.ts`, `backend/supabase/admin.ts`, `backend/supabase/storage.ts`, `app/passport/public/[token]/page.tsx`, `app/(dashboard)/attendance/page.tsx`, `app/(dashboard)/employer/jobs/[id]/attendance/page.tsx`, `frontend/components/layout/AppShell.tsx`, `frontend/components/layout/TopNav.tsx`, `frontend/components/layout/MobileTabBar.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** `prisma/schema.prisma` (`previewFeatures = ["relationJoins"]`); **Vercel Ops Note:** append `&connection_limit=5` to `DATABASE_URL` in Vercel Environment Variables to prevent PgBouncer `P1001` pool exhaustion on concurrent dashboard queries. No breaking API/DTO changes.
- **Validation:** `npx prisma generate` (exit 0), PgBouncer `relationJoins` live query check (9/9 queries passed), `npm test` (87/87 in 31 suites), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0, 32/32 static/dynamic routes).
- **Known Issues / Next Dependency:** Post-deploy latency comparison pending deployment of `perf/phase-a-routing-and-db` to Vercel `hnd1` (and adding `&connection_limit=5` to Vercel `DATABASE_URL`). Do not start Phase B until Phase A is verified and merged.

### 2026-12-05 20:46 MYT — Performance Engineer / Antigravity — Instant Routing & SSR Performance (`perf/instant-routing-and-ssr`)
- **Branch:** `perf/instant-routing-and-ssr` → `main`
- **Phase 1 Measured Bottlenecks (Live Supabase `ap-northeast-1` PgBouncer & Auth):**
  - `getCurrentUser()` Auth JWKS fetch: Supabase project uses `ES256`, so `getClaims()` verifies locally via WebCrypto, **but** per-request `createSupabaseServerClient()` discarded GoTrueClient's in-memory JWKS cache, forcing a `142ms` HTTPS JWKS fetch on every navigation (`315ms` warm / `737ms` cold if falling back to `/auth/v1/user`).
  - `getCurrentUser()` Prisma lookup: `prisma.user.findUnique({ include: { workerProfile, employerProfile } })` took `758–770ms` warm (`1,444ms` cold) due to 2 sequential DB round-trips to Tokyo (`ap-northeast-1`). Total `getCurrentUser()` cost before page queries: **~900ms**.
  - Redundant profile lookups across 6 services (`calendar.service.ts`, `capture.service.ts`, `attendance.service.ts`, `comcard.service.ts`, `telegram.service.ts`, `employer-bot.service.ts`, plus `dashboard.service.ts` → `getUnifiedWorkerCalendar`): each extra `workerProfile.findUnique` / `employerProfile.findUnique` added **+422ms** (`+758ms` for `getWorkerProfile`).
  - Sibling `(dashboard)` route transitions had no per-route `loading.tsx` and no `<Suspense>` around DB awaits, freezing the previous page until 100% of the next page's DB queries finished.
  - `/bot` (`app/bot/page.tsx`) sits outside `(dashboard)` per `AGENTS.md §5.3`, causing `AppShell` remounts on `/bot` transitions; `staleTimes.dynamic` was `20s`.
- **Phase 2 Fixes Applied (Before → After):**
  - **Auth + User Cache (`backend/auth/session.ts`):** Added 10-minute module-level JWKS cache passed via `getClaims(undefined, { jwks })` (with key-rotation retry + `getUser()` fallback) and bounded in-memory `CurrentUser` cache (`15s` TTL, max 200 entries, keyed by lowercased email). Exported `invalidateUserCache`, `invalidateUserCacheById`, and `clearUserCache`, wired into `updateWorkerProfile`, `uploadWorkerComCard`, `updateEmployerProfile`, `updatePassportSettings`, `POST /api/profile/avatar`, `unlinkWorkerTelegram`, `unlinkEmployerTelegram`, and Telegram webhook link/unlink handlers. Cuts warm `getCurrentUser()` from **~900ms → ~1ms**.
  - **Eliminated Duplicate Profile Queries:** Added optional preloaded `workerProfileId` / `employerProfileId` / preloaded profile parameters to `getUnifiedWorkerCalendar`, `listWorkerCaptures`, `listWorkerAttendanceShifts`, `getWorkerAttendanceDetail`, `getWorkerProfile`, `getWorkerTelegramStatus`, `getEmployerTelegramStatus`, and `listEmployerBotJobs`, wired from `app/bot/page.tsx`, `app/(dashboard)/calendar/page.tsx`, `app/(dashboard)/profile/page.tsx`, `app/(dashboard)/attendance/page.tsx`, `app/(dashboard)/attendance/[applicationId]/page.tsx`, and `backend/services/dashboard.service.ts`. Saves **422–758ms** per route.
  - **0ms Visual Transition (`PageSkeleton.tsx` + 11 per-route `loading.tsx` + `<Suspense>`):** Created shared `frontend/components/layout/PageSkeleton.tsx`, added `loading.tsx` to all 11 primary `(dashboard)` child routes, and wrapped DB-backed bodies in `<Suspense>` on `/marketplace`, `/calendar`, `/dashboard`, and `/reviews` so static titles/eyebrows paint instantaneously.
  - **Optimistic Nav & Router Cache:** Added zero-effect `pending` active-tab highlight in `TopNav.tsx` and `MobileTabBar.tsx` (0ms tab highlight on click) and raised `experimental.staleTimes.dynamic` to `30s` in `next.config.ts` for instant repeat tab switching.
- **Validation:** `npm test` (87/87), `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors/warnings), `npm run build` (exit 0).

### 2026-12-05 20:33 MYT — P1 / Antigravity — Multi-Date Employer Job Posting & Optional Fields (`feat/employer-multidate-job-post`)
- **Validation (`shared/validations/job.ts`):** Extended `createJobSchema` with optional `endDate` and `jobDates` (max 14 days), added `superRefine` validation rejecting `endDate < jobDate`, and ensured `address`, `dressCode`, and `instructions` remain optional (`""` normalised to `null`).
- **Backend & API (`backend/services/job.service.ts`, `app/api/jobs/route.ts`):** Added `createJobs` using `expandExtractedJobDates` and `prisma.$transaction(...)` to atomically create one `Job` record per unique shift day (up to 14 days), while keeping `createJob` backward-compatible; updated `POST /api/jobs` to return `{ job: jobs[0], jobs }`.
- **Frontend (`frontend/components/marketplace/JobForm.tsx`):** Added optional End Date range and `+ Add specific date` chip builder with live shift-day count preview (`#eef2ff` / `#4338ca`) and multi-shift redirect to `/employer/jobs`; updated `Address (optional)`, `Dress code (optional)`, and `Reporting instructions (optional)` labels.
- **Tests (`tests/job-rules.test.ts`):** Added unit tests for optional field normalisation, `endDate` range validation, and 14-day `jobDates` cap.
- **Validation:** Passing (`npm test`: 87/87 in 31 suites, `npx tsc --noEmit`, `npm run lint`, `npm run build`).

### 2026-12-05 19:18 MYT — P1 / Antigravity — Mutual Commitment Cancellation Request & Approval (`feat/mutual-cancellation-approval`)
- **Branch:** `feat/mutual-cancellation-approval` → `main`
- **Implemented:**
  - `prisma/schema.prisma` + migration `20261205191700_add_application_cancel_request`: Added `cancelRequestedBy`, `cancelRequestReason`, `cancelRequestedAt`, `cancelRequestStatus` to `Application`.
  - `shared/lib/job-rules.ts`, `shared/validations/job.ts`, `backend/services/job.service.ts`, `app/api/applications/[id]/cancel-request/route.ts`: Blocked unilateral `WITHDRAWN`/`REJECTED` on `ACCEPTED` shifts (`409 CANCELLATION_APPROVAL_REQUIRED`); added `POST` & `PATCH /api/applications/[id]/cancel-request` with strict counterparty-only approval (`403 FORBIDDEN` on self-approval), releasing the shift cleanly (`WITHDRAWN` or `REJECTED`) on `APPROVE` or keeping `ACCEPTED` on `REJECT` with zero automated FFK penalties.
  - `backend/services/notification.service.ts`: Surfaced `PENDING` cancellation requests in the counterparty's `NotificationBell`.
  - `ApplicationsList.tsx` & `ApplicantCard.tsx`: Added `Request Cancellation` dialog, amber `Cancellation Requested` badge, and counterparty `Approve Cancellation` / `Decline Request` buttons.
  - `tests/job-rules.test.ts`: Added unit tests for blocking unilateral cancel on `ACCEPTED`, counterparty-only approval, and `APPROVE`/`REJECT` transitions.
- **Files Created:** `prisma/migrations/20261205191700_add_application_cancel_request/migration.sql`, `app/api/applications/[id]/cancel-request/route.ts`.
- **Files Modified:** `prisma/schema.prisma`, `shared/lib/job-rules.ts`, `shared/validations/job.ts`, `backend/services/job.service.ts`, `backend/services/notification.service.ts`, `frontend/components/marketplace/ApplicationsList.tsx`, `frontend/components/marketplace/ApplicantCard.tsx`, `tests/job-rules.test.ts`, `team_log.md`.
- **Validation:** `npm test` (85/85 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 19:15 MYT — P1 / Antigravity — Marketplace/Bot Filters & Profile Avatar Upload (`feat/filters-and-avatar-upload`)
- **Branch:** `feat/filters-and-avatar-upload` → `main`
- **Implemented:**
  - `backend/supabase/storage.ts`, `app/api/profile/avatar/route.ts`, `app/api/profile/avatar/[userId]/route.ts`: Added `validateAvatarFile` (5MB, JPEG/PNG/WebP), `uploadAvatarImage` (`comcards/avatars/{userId}/avatar.jpg`), `sharp` 400×400 center-crop JPEG (q85), `User.avatarUrl` persistence, and non-expiring `GET /api/profile/avatar/[userId]` proxy route.
  - `frontend/components/profile/AvatarUpload.tsx`: Created reusable 64×64 circular avatar uploader with live preview, initials fallback, and Sonner toast; mounted on `WorkerProfileForm.tsx` (`/profile`) and `EmployerProfileForm.tsx` (`/employer/profile`).
  - `shared/validations/job.ts`, `backend/services/job.service.ts`, `app/(dashboard)/marketplace/page.tsx`, `frontend/components/marketplace/JobFilters.tsx`: Added `maxRate`, `dateFrom`, `dateTo`, and `sort` (`soonest` | `highest_pay`) filters with 375px-safe responsive grid.
  - `frontend/components/bot/ChatCaptureInput.tsx`: Added client-side filter bar above Recent External Captures (keyword search, status, source, min wage RM, date picker, reset button, and `"Showing X of Y captures"` count).
- **Files Created:** `app/api/profile/avatar/route.ts`, `app/api/profile/avatar/[userId]/route.ts`, `frontend/components/profile/AvatarUpload.tsx`.
- **Files Modified:** `backend/supabase/storage.ts`, `frontend/components/profile/WorkerProfileForm.tsx`, `frontend/components/marketplace/EmployerProfileForm.tsx`, `app/(dashboard)/employer/profile/page.tsx`, `shared/validations/job.ts`, `backend/services/job.service.ts`, `app/(dashboard)/marketplace/page.tsx`, `frontend/components/marketplace/JobFilters.tsx`, `frontend/components/bot/ChatCaptureInput.tsx`, `team_log.md`.
- **Validation:** `npm test` (84/84 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 19:13 MYT — P1 / Antigravity — Fast Mutations & Optimistic UI (`perf/fast-mutations-optimistic-ui`)
- **Branch:** `perf/fast-mutations-optimistic-ui` → `main`
- **Implemented:**
  - `backend/services/job.service.ts`: Parallelized `job` + `existing` reads in `applyToJob` and skipped `detectConflicts` when `acknowledgeConflict` is true; tightened `updateApplicationStatus` initial read with minimal `select`.
  - `backend/services/capture.service.ts`: Eliminated per-day sequential DB loops in `batchConfirmCaptures` and `batchUpdateCaptures` by fetching overlapping `Application(ACCEPTED)`, `JobCapture(CONFIRMED)`, and pending captures once via `Promise.all`, computing overlaps in-memory with `hasTimeOverlap`, and executing all updates + auto-declines in a single `prisma.$transaction(...)`.
  - `ApplyPanel.tsx`, `ApplicantCard.tsx`, `ApplicationsList.tsx`, `EmployerJobManager.tsx`, `ChatCaptureInput.tsx`: Added instant optimistic local state updates (with error rollback + Sonner toast) and non-blocking `startTransition(() => router.refresh())`.
- **Files Modified:** `backend/services/job.service.ts`, `backend/services/capture.service.ts`, `frontend/components/marketplace/ApplyPanel.tsx`, `frontend/components/marketplace/ApplicantCard.tsx`, `frontend/components/marketplace/ApplicationsList.tsx`, `frontend/components/marketplace/EmployerJobManager.tsx`, `frontend/components/bot/ChatCaptureInput.tsx`, `team_log.md`.
- **Validation:** `npm test` (84/84 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 19:12 MYT — Senior UI/UX Designer & Frontend Engineer — Mobile `TabsList` Overlap & 375px Overflow Fix (`fix/mobile-overflow-and-tabs`)
- **Branch:** `fix/mobile-overflow-and-tabs` → `main`
- **Implemented:**
  - `frontend/components/ui/tabs.tsx`: Replaced rigid `group-data-[orientation=horizontal]/tabs:h-9` with `group-data-[orientation=horizontal]/tabs:min-h-9 group-data-[orientation=horizontal]/tabs:h-auto` in `tabsListVariants` so multi-row/2-column `TabsList` grids never lock to `36px` height and overlap elements below.
  - `frontend/components/calendar/ShiftCalendar.tsx`: Applied `grid !h-auto w-full grid-cols-2 gap-1.5 rounded-2xl bg-[#f3f4f6] p-1.5 sm:inline-flex sm:w-auto sm:rounded-full` with `min-h-[38px]` on each `TabsTrigger`, and tightened the 3-column KPI strip (`min-w-0`, `p-3 sm:p-4`, `text-[10px] leading-tight sm:text-[11px]`) so `PENDING REVIEW` never overflows on `375px`.
  - `frontend/components/reviews/ReviewsWorkspace.tsx`: Switched `role="tablist"` to `flex flex-wrap gap-1.5` and upgraded `#9ca3af` / `text-white/70` labels to `#6b7280` / `#d4d4d8`.
  - `frontend/components/layout/AppShell.tsx`: Increased mobile bottom clearance to `pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0` above `MobileTabBar`.
- **Files Modified:** `frontend/components/ui/tabs.tsx`, `frontend/components/calendar/ShiftCalendar.tsx`, `frontend/components/reviews/ReviewsWorkspace.tsx`, `frontend/components/layout/AppShell.tsx`, `team_log.md`.
- **Validation:** `npm test` (84/84 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 17:04 MYT — P1 / Antigravity — Mutual-Exclusion Conflict Choice & Auto-Decline (`fix/bot-exclusive-conflict-choice`)
- **Branch:** `fix/bot-exclusive-conflict-choice` → `main`
- **Implemented:**
  - `backend/services/capture.service.ts`: Updated `confirmCapture`, `batchConfirmCaptures`, and `batchUpdateCaptures` so confirming a shift with no already-confirmed overlap marks it `CONFIRMED`, automatically declines (`CANCELLED`) any overlapping unconfirmed external captures (`PENDING_CONFIRMATION` / `CONFLICTED`, excluding self/batch), and returns `autoDeclined: Array<{ id, title }>` + `autoDeclinedIds`. Already-confirmed Marketplace `Application(ACCEPTED)` and `JobCapture(CONFIRMED)` shifts remain untouched (FCFS).
  - `frontend/components/bot/ChatCaptureInput.tsx`: Added explicit choice copy (`Overlaps with "..." — choose one. Confirming this shift will automatically decline the overlapping offer.`), `Accept This Shift` / `Accept (N days)` button label on pending-conflict cards, Sonner toast for auto-declined shifts, and hidden Confirm button with red FCFS banner on cards overlapping already-confirmed shifts.
- **Files Modified:** `backend/services/capture.service.ts`, `frontend/components/bot/ChatCaptureInput.tsx`, `team_log.md`.
- **Validation:** `npm test` (84/84 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 16:53 MYT — P1 / Antigravity — Bot 4-Field Minimum Info Gate, Extra Fields, Overnight/Date Fix & FCFS Conflicts (`fix/bot-min-info-gate-and-fcfs-conflicts`)
- **Branch:** `fix/bot-min-info-gate-and-fcfs-conflicts` → `main`
- **Implemented:**
  - `shared/validations/capture.ts` & `backend/services/ilmu.service.ts`: Added `neededPax`, `paymentTerm`, and `jobScope` extraction fields (plus `dressCode`, `contactPerson`, `contactInformation`) and `buildMytShiftRange` for overnight shifts (`endTime <= startTime` adds +24h).
  - `shared/lib/telegram-utils.ts` & `backend/services/telegram.service.ts`: Added `validateMinimalTelegramJobInfo` & `formatTelegramMissingInfoReply` enforcing Date, Time, Location, and Wages + confirmed Pay Unit before saving either Worker `JobCapture` or Employer `Job(DRAFT)` records; included extra details in Telegram replies.
  - `shared/lib/capture-grouping.ts`, `backend/services/capture.service.ts`, `CaptureEditDialog.tsx`, `ChatCaptureInput.tsx`, `ExtractionPreviewCard.tsx`: Persisted `capturedDate` in `extractedData` so legacy/time-missing captures never falsely show `"Date missing"`; implemented server-side first-come-first-serve (`CONFIRMED` stays untouched; confirming a pending capture marks overlapping `PENDING_CONFIRMATION` captures `CONFLICTED`) + `annotateCaptureGroupConflicts` red/amber banners on `/bot`.
  - `tests/telegram.test.ts` & `tests/capture-grouping.test.ts`: Added unit tests for the 4-field gate, `capturedDate` fallback, and FCFS/pending-choice conflict annotations.
- **Files Modified:** `shared/validations/capture.ts`, `shared/lib/telegram-utils.ts`, `shared/lib/capture-grouping.ts`, `backend/services/ilmu.service.ts`, `backend/services/telegram.service.ts`, `backend/services/capture.service.ts`, `frontend/components/bot/ChatCaptureInput.tsx`, `frontend/components/bot/CaptureEditDialog.tsx`, `frontend/components/bot/ExtractionPreviewCard.tsx`, `tests/telegram.test.ts`, `tests/capture-grouping.test.ts`, `team_log.md`.
- **Validation:** `npm test` (84/84 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 12:53 MYT — P1 / Antigravity — AI Timeout Budget, Sharp Resize & Google Gemini Fallback (`fix/ai-timeout-and-gemini-fallback`)
- **Branch:** `fix/ai-timeout-and-gemini-fallback` → `main`
- **Implemented:**
  - `backend/services/comcard.service.ts` & `ilmu.service.ts`: Added `sharp` image pre-optimization (`rotate().resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 })`, with raw fallback) before base64 encoding.
  - `backend/services/ilmu.service.ts`: Updated `callIlmuJson` to use `ILMU_TIMEOUT_MS` (default `35000` when `GOOGLE_API_KEY`/`GEMINI_API_KEY` is set, else `55000`), try YTL ILMU AI first, and on `IlmuServiceError` automatically fall back to Google Gemini REST API (`gemini-2.5-flash` via native `fetch`, `20s` timeout, `x-goog-api-key` header, `responseMimeType: "application/json"`, validated through the same Zod schemas).
  - `app/api/ai/{comcard,job-extraction,change-detection}/route.ts` & `app/api/webhooks/telegram/route.ts`: Exported `maxDuration = 60` (and `runtime = "nodejs"` for `sharp` routes).
  - `.env.example`: Documented `ILMU_TIMEOUT_MS`, `GOOGLE_API_KEY`, and `GEMINI_MODEL`.
- **Files Modified:** `backend/services/ilmu.service.ts`, `backend/services/comcard.service.ts`, `app/api/ai/comcard/route.ts`, `app/api/ai/job-extraction/route.ts`, `app/api/ai/change-detection/route.ts`, `app/api/webhooks/telegram/route.ts`, `.env.example`, `team_log.md`.
- **Validation:** `npm test` (81/81 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 11:58 MYT — P1 / Antigravity — Comprehensive Demo Accounts & Malaysian Seed Data (`feat/demo-seed-accounts`)
- **Branch:** `feat/demo-seed-accounts` → `main`
- **Implemented:** Updated `prisma/seed.ts` (100% idempotent, MYT-relative dates) to preserve legacy accounts and provision `demo-worker@jomparttime.my` (`Aina Sofea binti Ahmad`, `passportToken: "demo-aina-sofea"`), `demo-employer@jomparttime.my` (`Hafiz Rahman` — `KL Experiential Events Sdn Bhd`), and `demo-crew@jomparttime.my` (`Marcus Lim Jun Jie`), along with 3 `VERIFIED` shifts (`22.5 hrs`, `4.7★`), 1 `CHECKED_OUT`/`PENDING` shift (*Pavilion KL*), 1 upcoming `ACCEPTED`/`NOT_STARTED` shift (*Mid Valley* + `Marcus Lim` `PENDING` applicant), 3 `OPEN` marketplace shifts (including overlapping *One Utama*), 2 `JobCapture` records (`CONFIRMED` WhatsApp + `PENDING_CONFIRMATION` Manglish Telegram), and 1 `DRAFT` employer bot job (*IOI City Mall*). Updated `README.md` with demo credentials and live walkthrough.
- **Files Modified:** `prisma/seed.ts`, `README.md`, `team_log.md`.
- **Validation:** `npx prisma db seed` x2 (exit 0, idempotent), `npm test` (81/81 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 11:47 MYT — Senior UI/UX Designer & Frontend Engineer — UI/UX Audit & `DESIGN.md` Alignment (`polish/uiux-design-alignment`)
- **Branch:** `polish/uiux-design-alignment` (branched from `main` @ `f02c963`)
- **UI/UX, Contrast & Overflow Fixes:**
  - **Core `shadcn/ui` & CSS Tokens (`app/globals.css`, `frontend/components/ui/{button,badge,tabs,select,card,dialog}.tsx`):** Fixed `outline` and `ghost` button/badge hover states (`hover:bg-[#f3f4f6] hover:text-[#09090b]` instead of `hover:bg-accent`), fixed `SelectItem` focus states, darkened `--muted-foreground` (`220 9% 40%`) and `TabsTrigger` inactive text (`#4b5563`) for WCAG AA contrast on `#f3f4f6`, aligned `Card` (`shadow-none`) and `DialogContent` (`rounded-2xl`, soft overlay shadow) with `DESIGN.md`.
  - **WCAG AA Text Contrast & Dark Showcase Cards:** Upgraded `#9ca3af` eyebrows/labels/empty states/chart axes to `#6b7280` across `DashboardParts`, `WorkerDashboard`, `EmployerDashboard`, `LandingPage`, `NotificationBell`, `LoginForm`, `RegisterForm`, `WorkerProfileForm`, `TelegramConnectCard`, `ShiftCalendar`, `JobCard`, `ApplicationsList`, `PassportView`, `PassportSettingsCard`, `PassportCompletionCard`, `ColumnChart`, `HBarList`, `LifecycleStepper`, and `app/(dashboard)/**` pages; upgraded ILMU AI small-text badges on `#eef2ff` from `#6d6ce8` to `#4338ca` (`ComCardUpload`, `ComCardReviewForm`, `EventBadge`, `CaptureEditDialog`, `ChatCaptureInput`, `ExtractionPreviewCard`, `EmployerBotWorkspace`); upgraded dark-card secondary text from `text-white/50`/`text-[#a1a1aa]`/`text-[#71717a]` to `#d4d4d8`/`#a1a1aa` (`LandingPage`, `WorkerDashboard`, `EmployerDashboard`, `LiveCameraCapture`, `PassportView`).
  - **375px Mobile Ergonomics & Zero Text Overflow:** Added `min-w-0 flex-1` and `break-words`/`truncate` on dynamic titles/venues/hashes (`WorkerProfileForm` `minmax(0,1fr)`, `ShiftCalendar` 2-col mobile filter `TabsList` + `break-words`, `LiveCameraCapture` `min-w-0` venue bar, `WatermarkPreview` wrapping header + `title` on SHA-256, `PicVerifyCard` `min-w-0` + explicit red hover, `JobCard`, `ApplicantCard`, `ApplicationsList`, `PassportView` 3-col hero stats, `PassportSettingsCard` toggle rows).
- **Files Modified:** `app/globals.css`, `frontend/components/ui/{button,badge,tabs,select,card,dialog}.tsx`, `frontend/components/layout/{NotificationBell,LandingPage,DashboardParts,WorkerDashboard,EmployerDashboard}.tsx`, `frontend/components/profile/{LoginForm,RegisterForm,ComCardUpload,ComCardReviewForm,WorkerProfileForm}.tsx`, `frontend/components/bot/{CaptureEditDialog,ChatCaptureInput,EmployerBotWorkspace,ExtractionPreviewCard,TelegramConnectCard}.tsx`, `frontend/components/calendar/{EventBadge,ShiftCalendar}.tsx`, `frontend/components/attendance/{LiveCameraCapture,WatermarkPreview,PicVerifyCard}.tsx`, `frontend/components/marketplace/{JobCard,ApplicantCard,ApplicationsList}.tsx`, `frontend/components/passport/{PassportView,PassportSettingsCard,PassportCompletionCard}.tsx`, `frontend/components/viz/{ColumnChart,HBarList,LifecycleStepper}.tsx`, `app/(dashboard)/{applications,attendance,attendance/[applicationId],employer/jobs,employer/jobs/[id]/attendance,employer/profile,marketplace,passport,reviews}/page.tsx`, `team_log.md`.
- **Validation:** `npm test` (81/81 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 11:32 MYT — P1 / Antigravity — Performance & Navigation Speed Optimization (`perf/reduce-navigation-latency`)
- **Branch:** `perf/reduce-navigation-latency` → `main`
- **Implemented:**
  - `vercel.json`: Pinned Vercel functions/SSR to Singapore (`"regions": ["sin1"]`) to co-locate with Supabase `ap-southeast-1` and Malaysian users.
  - `backend/auth/session.ts`: Updated `loadCurrentUser` to verify JWT claims locally via `supabase.auth.getClaims()` (eliminating the extra Auth server HTTP round-trip per request) with safe fallback to `supabase.auth.getUser()`, while keeping React `cache(...)`.
  - `next.config.ts`: Added `experimental.staleTimes` (`dynamic: 20`, `static: 180`) for instant client router caching on rapid tab switching.
  - `frontend/components/layout/NavigationProgress.tsx` & `AppShell.tsx`: Added a zero-dependency `2px` YTL Royal Blue → ILMU Indigo top progress bar on internal link clicks, clearing automatically on route change.
  - `TopNav.tsx` & `MobileTabBar.tsx`: Added explicit `prefetch={true}` on primary navigation `<Link>` tabs.
  - `NotificationBell.tsx`: Added a 30s module-level in-memory feed cache and deferred cold background fetch by `600ms` so main route payloads get priority (bell click still forces immediate refresh).
  - `backend/services/calendar.service.ts` & `dashboard.service.ts`: Added explicit `select` projections on `jobCapture` / `job` in `getUnifiedWorkerCalendar` (skipping `originalText` / `extractedData` blobs) and replaced `reviewable` `findMany` + JS filter with `prisma.attendance.count(...)`.
- **Files Created:** `vercel.json`, `frontend/components/layout/NavigationProgress.tsx`.
- **Files Modified:** `backend/auth/session.ts`, `next.config.ts`, `frontend/components/layout/AppShell.tsx`, `frontend/components/layout/TopNav.tsx`, `frontend/components/layout/MobileTabBar.tsx`, `frontend/components/layout/NotificationBell.tsx`, `backend/services/calendar.service.ts`, `backend/services/dashboard.service.ts`, `team_log.md`.
- **Validation:** `npm test` (81/81 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 11:20 MYT — QA Audit & Refinement Pass (`chore/qa-uiux-security-perf`)
- **Branch:** `chore/qa-uiux-security-perf` (from `main` @ `69a61f6`)
- **Security Hardening:**
  - `next.config.ts`: Added `headers()` applying `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, and `Permissions-Policy: camera=(self), geolocation=(self), microphone=()` to `/(.*)` (preserving `camera=(self)` & `geolocation=(self)` for live-camera attendance).
  - Audited `GET /api/passport/public/[token]` & `app/passport/public/[token]/page.tsx`: confirmed strict public allowlist (zero `email`, `phone`, `heightCm`, `weightKg`, GPS, or attendance photos) and `404 NOT_FOUND` / `notFound()` when private or unknown.
  - Audited `POST /api/webhooks/telegram` and `app/api/**/*.ts`: confirmed zero stack traces or internal DB errors leaked in JSON responses.
- **Performance & Perceived Speed:**
  - `backend/auth/session.ts`: Wrapped internal session lookup in React `cache(...)` (`loadCurrentUser`) so `getCurrentUser()` runs Supabase Auth + Prisma `user.findUnique` at most once per server request across `layout.tsx` and `page.tsx`.
  - `app/(dashboard)/loading.tsx` & `app/bot/loading.tsx`: Added `DESIGN.md` `Skeleton` cards (`rounded-2xl border border-[#e5e7eb]`) for instant tab-switch feedback.
  - `app/(dashboard)/error.tsx`: Added `"use client"` error boundary styled per `DESIGN.md` with `"Try Again"` (`reset()`) obsidian pill button and `"Back to Dashboard"` outline pill link.
  - `backend/services/dashboard.service.ts`: Folded `pendingCount` query into `getWorkerDashboard` `Promise.all(...)` to eliminate sequential DB waterfall.
- **UI/UX & Accessibility Refinement:**
  - `app/bot/page.tsx`: Wrapped `BotPage` in `<AppShell>` so `/bot` keeps its exact URL while displaying Desktop `TopNav` (with Notification Bell) and Mobile `MobileTabBar`.
  - Audited key pages (`/`, `/dashboard`, `/marketplace`, `/calendar`, `/bot`, `/attendance`, `/reviews`, `/passport`, `/passport/public/[token]`, `/profile`, `/employer/jobs`) for `375px` mobile responsiveness, `DESIGN.md` tokens, `tabular-nums`, and `aria-label` / `min-h-[44px]` tap targets.
- **Files Created:** `app/(dashboard)/loading.tsx`, `app/(dashboard)/error.tsx`, `app/bot/loading.tsx`.
- **Files Modified:** `next.config.ts`, `backend/auth/session.ts`, `backend/services/dashboard.service.ts`, `app/bot/page.tsx`, `team_log.md`.
- **Validation:** `npm test` (81/81 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 11:05 MYT — P1 / Antigravity — Judge-Ready `README.md` Polish
- **Branch:** `docs/polish-readme` → `main`
- **Implemented:** Rewrote `README.md` with Live Demo link (`https://jom-parttime.vercel.app`), 4-pillar lifecycle, Human-in-the-Loop & Zero Automated FFK Punishment philosophy, feature highlights, Modular Monolith architecture overview, preserved Demo Accounts table & Local Setup steps, and full verification command (`81/81` tests).
- **Files Modified:** `README.md`, `team_log.md`.
- **Validation:** Documentation-only change; verified against passing `main` suite (`81/81` tests, `tsc`, `eslint`, `next build`).

### 2026-12-05 11:01 MYT — P2 / Antigravity — `FR-07.10` & `FR-07.11` Review Reporting & Moderation
- **Branch:** `feat/p2-review-moderation` → `main`
- **Implemented:** Added `reportReviewSchema`, `moderateReviewSchema`, `ModerationReviewItemDto`, and `isModerator` in `shared/validations/review.ts`; added `canReportReview` & `resolveModerationOutcome` in `shared/lib/review-rules.ts`; implemented `reportReview`, `listPendingModerationReviews`, `moderateReview` in `backend/services/review.service.ts`; added `POST /api/reviews/[id]/report`, `GET /api/reviews/moderation`, and `PATCH /api/reviews/[id]/moderate`; built `ReportReviewDialog.tsx`, `ModerationQueuePanel.tsx`, `ReviewCard.tsx` `actionSlot`, and `"Moderation"` tab in `ReviewsWorkspace.tsx`; added unit tests in `tests/review.test.ts`.
- **Files Created:** `app/api/reviews/[id]/report/route.ts`, `app/api/reviews/moderation/route.ts`, `app/api/reviews/[id]/moderate/route.ts`, `frontend/components/reviews/ReportReviewDialog.tsx`, `frontend/components/reviews/ModerationQueuePanel.tsx`, `tests/review.test.ts`.
- **Files Modified:** `shared/validations/review.ts`, `shared/lib/review-rules.ts`, `backend/services/review.service.ts`, `frontend/components/reviews/ReviewCard.tsx`, `frontend/components/reviews/ReviewsWorkspace.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** Added `/api/reviews/[id]/report`, `/api/reviews/moderation`, `/api/reviews/[id]/moderate`, and `isModerator` on `GET /api/reviews`.
- **Validation:** `npm test` (81/81 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 10:57 MYT — P2 / Antigravity — `FR-08.8` Public Passport Section Visibility Controls
- **Branch:** `feat/p2-passport-section-visibility` → `main`
- **Implemented:** Extended `updatePassportSettingsSchema` for partial section toggles and added `visibility` to `PublicPassportDto` / `MyPassportDto`; added `redactPassportSections` pure helper; updated `passport.service.ts` to persist `passportShowSkills`/`passportShowReviews`/`passportShowHistory` and strip hidden sections server-side in `getPublicPassport`; added 3 section `Switch` controls in `PassportSettingsCard.tsx` (disabled when private) and conditional section rendering in `PassportView.tsx`; added unit tests in `tests/passport.test.ts`.
- **Files Created:** `tests/passport.test.ts`.
- **Files Modified:** `shared/validations/passport.ts`, `shared/lib/passport-rules.ts`, `backend/services/passport.service.ts`, `frontend/components/passport/PassportSettingsCard.tsx`, `frontend/components/passport/PassportView.tsx`, `app/(dashboard)/passport/page.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** Extended `PATCH /api/passport/settings` and `GET /api/passport/{me,public/[token]}` with `visibility` controls (`showSkills`, `showReviews`, `showHistory`).
- **Validation:** `npm test` (75/75 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 10:53 MYT — P1 / Antigravity — Schema & Auth Support for `FR-08.8` & `FR-07.10/11`
- **Branch:** `feat/p1-passport-sections-review-moderation-schema` → `main`
- **Implemented:** Added `passportShowSkills`, `passportShowReviews`, `passportShowHistory` to `WorkerProfile`, `ReviewModerationStatus` enum and reporting/moderation fields + index to `Review`; deployed migration `20261205105300_add_passport_sections_and_review_moderation`; exported `isModerator` and `requireModerator` in `backend/auth/session.ts`; documented `MODERATOR_EMAILS` in `.env.example`; updated `team_log.md` §1 status table for merged P2 modules.
- **Files Created:** `prisma/migrations/20261205105300_add_passport_sections_and_review_moderation/migration.sql`.
- **Files Modified:** `prisma/schema.prisma`, `backend/auth/session.ts`, `.env.example`, `team_log.md`.
- **API / Schema / Env Changes:** Added `WorkerProfile` passport section visibility booleans, `ReviewModerationStatus` + `Review` moderation fields, `isModerator`/`requireModerator` auth helpers, and `MODERATOR_EMAILS` env var.
- **Validation:** `npm test` (72/72 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-05 MYT — P2 — Notifications, employer Applications/Attendance nav, TC-40
- **Branch:** `feature/p2-notifications` (from `main` @ `e62c74f`)
- **Implemented:**
  - Requirement re-audit of P2 scope: every P0 item in P2-T1…T4 was done except FR-10.1 (application status notifications) and the P2-T1 employer nav items Applications / Attendance.
  - **Notification bell** in the top nav (desktop and phone) with unread badge, panel, "Mark all read", per-item links; polls every 60 s and on tab focus; read state per browser (seen ids in `localStorage`). Worker feed: selected / not selected, shift reminders (24 h before start, check-out reminder while checked in), schedule clashes, attendance verified / flagged, reviews received. Employer feed: new applicants, withdrawals, check-outs awaiting verification, reviews received. Derived from existing records (FR-10 allows persisted records + polling); no FFK penalty wording.
  - **Employer nav:** Dashboard, My Jobs, Applications, Attendance, Reviews, Bot, Company Profile. Applications and Attendance are views of `/employer/jobs` (AGENTS.md §5.3 has no standalone pages): Applications lists shifts with awaiting / selected / not selected / withdrew counts → `/employer/jobs/[id]#applicants`; Attendance shows per-shift progress bar (verified / to verify / checked in / flagged / not started) → `/employer/jobs/[id]/attendance`. Nav highlight follows `?view=` and the per-job attendance page. Phone tab bar: Jobs, Applicants, Attendance, Reviews, Bot.
  - **TC-40** verified: a second employer gets `403 FORBIDDEN` on update, close, read and applicant list of another employer's job; job unchanged. Temp employer deleted.
- **Files Created:** `backend/services/notification.service.ts`, `app/api/notifications/route.ts`, `shared/validations/notification.ts`, `frontend/components/layout/NotificationBell.tsx`, `frontend/components/marketplace/EmployerJobViews.tsx`
- **Files Modified:** `frontend/components/layout/{TopNav.tsx,MobileTabBar.tsx,nav-config.ts}`, `app/(dashboard)/employer/jobs/page.tsx`, `frontend/components/marketplace/EmployerJobManager.tsx` (`#applicants` anchor), `backend/services/job.service.ts` (attendance counts), `shared/validations/job.ts`, `team_log.md`
- **API / Schema / Env Changes:** `GET /api/notifications` (new); `EmployerJobDto.attendance` (new field). No Prisma or env changes.
- **Validation:** `npx tsc --noEmit` OK; `npm run lint` OK; `npm test` 72/72 pass; `npm run build` OK. Live (localhost): worker applied → employer feed showed the applicant → employer accepted → worker bell showed "You were selected…", mark-all-read persisted after reload; employer Applications / Attendance views and nav highlight checked at 1280px and 375px (no horizontal overflow, no console or server errors). Test application deleted; DB back to 3 users / 0 applications / 0 attendance / 0 reviews.
- **Known Issues / Next Dependency:** Read state is per browser (no DB table by design). Still not built, P1 priority, need new DB fields owned by P1 (`prisma/`): FR-08.8 choose public passport sections; FR-07.10/11 review reporting and moderation.

### 2026-12-05 MYT — P2 / Claude Code — P2 Visual UI: usability and visibility audit
- **Branch:** `feature/p2-visual-ui`
- **Implemented:** Browser audit of every chart and clickable on desktop and 375px mobile, using stress-test data (7 employers with long names, 6 categories, overlapping shifts). Fixes:
  - Shift timeline: the hover tooltip was clipped by the scroll box. Details now show in a strip under the chart (hover, tap or keyboard previews; click pins; Open / unpin buttons). Also: "Now" badge no longer cut at the edge, larger bars, "Sat 5"-style day labels, no stray scrollbar, swipe hint on phones, title wraps on phones.
  - Experience network: the detail panel covered the selected node. It now sits beside the map (below on phones) with an "Explore the map" guide. Legend moved out of the canvas, nodes kept inside safe margins with more spacing, full names on hover, Esc closes, and the canvas opens centred on phones. Coordinates are rounded, which fixes a hydration mismatch.
  - Column chart: tooltip stays inside the card at both edges and sits in the plot so it no longer covers the panel header.
  - Dashboards: stat tiles and hero rings are now links (calendar, applications, passport, reviews, employer jobs, `#pending-verification`) with hover states.
  - Applications: lifecycle step names under the bar, status tabs wrap, Check-In / Out hidden once a shift is checked out.
  - Bar lists: full label on hover, wider label column.
  - Mobile overflow: the passport share link and long job titles no longer widen the page (grids use `minmax(0,1fr)`).
- **Files Modified:** `frontend/components/viz/{ShiftTimeline,ExperienceNetwork,ColumnChart,HBarList,LifecycleStepper}.tsx`, `frontend/components/layout/{DashboardParts,WorkerDashboard,EmployerDashboard}.tsx`, `frontend/components/marketplace/ApplicationsList.tsx`, `frontend/components/passport/{PassportView,PassportSettingsCard}.tsx`, `app/(dashboard)/passport/page.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** None.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (72/72), `npm run build` (exit 0). Every P2 page checked at 375px for both roles: page width equals screen width on all of them. Temporary `[VIZ-DEMO]` jobs and `viz-demo-*@example.test` users deleted afterwards; the DB is back to 3 users, 3 jobs, 0 applications/attendance/reviews.
- **Known Issues / Next Dependency:** None new.

### 2026-12-05 MYT — P2 / Claude Code — P2 Visual UI: data visualisation pass
- **Branch:** `feature/p2-visual-ui` (branched from `feature/p2-passport`)
- **Implemented:** A reusable `frontend/components/viz/` kit, modelled on the MouManTAI impact tracker. Single brand-blue series, status colours only for states and always labelled, hover/focus tooltips, legends, `prefers-reduced-motion` respected. Worker dashboard: obsidian hero with passport / rating / hit-rate rings, 14-day shift timeline (lanes for overlaps, Now marker, pinned detail card), verified-hours column chart, per-application lifecycle steppers, application-mix bar. Employer dashboard: seats / attendance / rating rings, hiring funnel with conversion notes, 14-day applications chart, per-shift seat-fill rings, rating breakdown. Passport (own + public): rating ring, interactive experience network (worker → categories → employers; select to trace with animated edges and a detail panel), monthly hours chart, vertical verified-history timeline, endorsement / rating / category bars, ring completion card. Applications: at-a-glance status bar and a lifecycle stepper per card. Job cards: seat-dot strip and a "Filling fast" label. Reviews: reputation panel (average ring, star breakdown, top endorsements).
- **Files Created:** `frontend/components/viz/{tokens.ts,RingGauge,HBarList,SegmentBar,LifecycleStepper,ColumnChart,ShiftTimeline,ExperienceNetwork}.tsx`, `shared/lib/viz-math.ts`, `tests/viz-math.test.ts`.
- **Files Modified:** `backend/services/{dashboard,passport}.service.ts`, `shared/validations/{dashboard,passport}.ts`, `frontend/components/layout/{WorkerDashboard,EmployerDashboard}.tsx`, `frontend/components/passport/{PassportView,PassportCompletionCard}.tsx`, `frontend/components/marketplace/{JobCard,ApplicationsList}.tsx`, `frontend/components/reviews/ReviewsWorkspace.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** DTO additions only (see Section 5). Zero Prisma schema changes, no new env vars, no new dependencies.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (72/72 passed, 7 new), `npm run build` (exit 0). Checked in the browser as worker and employer at desktop and 375px mobile, using temporary `[VIZ-DEMO]` seed data that was deleted afterwards (DB back to 3 users, 3 jobs, 0 applications/attendance/reviews). The live check found and fixed two bugs: a function prop passed into a client chart, and a hydration mismatch on the timeline's Now marker (it now uses the server-provided `generatedAt`).
- **Known Issues / Next Dependency:** Charts show empty states until real verified shifts exist. P1: please acknowledge `shared/lib/viz-math.ts`.

### 2026-12-05 MYT — P2 / Claude Code — P2-T4: Public Work Passport & Role Dashboards
- **Branch:** `feature/p2-passport` (branched from `feature/p2-reviews`)
- **Implemented:** `passport.service.ts` (aggregation from verified attendance + published PIC reviews, completion checklist, visibility toggle, public lookup by opaque token with 404 for private), 3 passport API routes, `/passport` (visibility switch, Copy Passport Link, preview, completion meter, full passport preview), public `/passport/public/[token]` outside the app shell (obsidian hero, endorsements `Tag · n`, skills/languages/experience rail, verified shift history, employer feedback, `noindex` metadata, custom not-found), `dashboard.service.ts` + role dashboards replacing the T1 placeholder: worker (§15.5: welcome, check-in/out reminders, confirmed/pending/verified-hours/reviews-to-give stats, conflict alert, upcoming shifts, pending applications, recent decisions, passport completion) and employer (§15.6: active jobs, applications, selected workers, to-verify, reviews-to-give, upcoming shifts with fill counts, pending verifications linking to P1 attendance page, recent worker reviews).
- **Files Created:** `shared/lib/passport-rules.ts`, `shared/validations/passport.ts`, `shared/validations/dashboard.ts`, `backend/services/passport.service.ts`, `backend/services/dashboard.service.ts`, `app/api/passport/me/route.ts`, `app/api/passport/settings/route.ts`, `app/api/passport/public/[token]/route.ts`, `app/(dashboard)/passport/page.tsx`, `app/passport/public/[token]/{page,not-found}.tsx`, `frontend/components/passport/{PassportView,PassportSettingsCard,PassportCompletionCard}.tsx`, `frontend/components/layout/{DashboardParts,WorkerDashboard,EmployerDashboard}.tsx`, `tests/passport-rules.test.ts`.
- **Files Modified:** `app/(dashboard)/dashboard/page.tsx`, `team_log.md`. **Deleted:** `frontend/components/layout/DashboardWelcome.tsx` (T1 placeholder).
- **API / Schema / Env Changes:** See Section 5 (Passport & Dashboard APIs). Zero Prisma schema changes.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (65/65 passed, 6 new), `npm run build` (exit 0).
- **Known Issues / Next Dependency:**
  - FR-08.8 (customise public sections, P1 priority) not implemented: only whole-passport visibility.
  - P1's `/profile` also has a visibility toggle; both write `WorkerProfile.isPassportPublic`.
  - P1: please acknowledge the new shared files `shared/lib/passport-rules.ts`, `shared/validations/passport.ts` and `shared/validations/dashboard.ts`.

### 2026-12-05 MYT — P2 / Claude Code — P2-T3: Bidirectional Reviews & Endorsements
- **Branch:** `feature/p2-reviews` (branched from `feature/p2-marketplace`)
- **Implemented:** `review.service.ts` (ownership-checked eligibility, submit with role/direction match, unlock on `CHECKED_OUT`/`VERIFIED`, duplicate → 409, inbox of tasks/given/received, published-review listings), 4 review API route files, `/reviews` page for both roles (summary stats, To review / Given / Received tabs, locked state while not checked out or flagged, `?attendance=<id>` opens the modal), `ReviewModal` (1-5 stars, direction-specific endorsement tags, 500-character comment counter), "Review worker" link on `ApplicantCard` and "Review employer" link on `/applications` once unlocked.
- **Files Created:** `shared/lib/review-rules.ts`, `shared/validations/review.ts`, `backend/services/review.service.ts`, `app/api/reviews/route.ts`, `app/api/reviews/eligibility/[attendanceId]/route.ts`, `app/api/reviews/worker/[workerId]/route.ts`, `app/api/reviews/employer/[employerId]/route.ts`, `app/(dashboard)/reviews/page.tsx`, `frontend/components/reviews/{StarRating,EndorsementTagPicker,ReviewModal,ReviewCard,ReviewsWorkspace}.tsx`, `tests/review-rules.test.ts`.
- **Files Modified:** `shared/validations/job.ts` (P2 file, `attendanceId` on DTOs), `backend/services/job.service.ts`, `frontend/components/marketplace/{ApplicantCard,ApplicationsList}.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** See Section 5 (Review APIs). Zero Prisma schema changes.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (59/59 passed, 10 new).
- **Known Issues / Next Dependency:**
  - `FLAGGED_FOR_REVIEW` keeps reviews locked until the PIC verifies the shift (follows the spec's unlock list).
  - Reviews are immutable once submitted (no edit endpoint), and never trigger penalties.
  - P1: please acknowledge the new shared files `shared/lib/review-rules.ts` and `shared/validations/review.ts`.

### 2026-12-05 MYT — P2 / Claude Code — P2-T2: Job Marketplace & Employer Applicant Management
- **Branch:** `feature/p2-marketplace` (branched from `feature/p2-layout`)
- **Implemented:** `job.service.ts` (marketplace listing/filters, job detail with P1 `detectConflicts`, apply with duplicate/closed/started checks, employer CRUD + status transitions, applicant review with ratings/verified shifts/signed ComCard/wa.me, accept/reject/withdraw with ownership and conflict checks), `employer-profile.service.ts`, 7 API route files, worker pages `/marketplace`, `/marketplace/[id]` (Detail + sticky schedule rail, conflict callout, conflict acknowledgement before Apply), `/applications` (status tabs, withdraw, check-in link), employer pages `/employer/profile`, `/employer/jobs`, `/employer/jobs/new`, `/employer/jobs/[id]` (edit, publish/close/reopen/cancel/delete-draft, applicants grouped Pending/Selected/Other, link to P1 attendance page).
- **Files Created:** `shared/lib/job-rules.ts`, `shared/validations/job.ts`, `backend/services/job.service.ts`, `backend/services/employer-profile.service.ts`, `app/api/jobs/route.ts`, `app/api/jobs/[id]/route.ts`, `app/api/jobs/[id]/apply/route.ts`, `app/api/jobs/[id]/applications/route.ts`, `app/api/applications/my/route.ts`, `app/api/applications/[id]/status/route.ts`, `app/api/profile/employer/route.ts`, `app/(dashboard)/marketplace/page.tsx`, `app/(dashboard)/marketplace/[id]/page.tsx`, `app/(dashboard)/applications/page.tsx`, `app/(dashboard)/employer/profile/page.tsx`, `app/(dashboard)/employer/jobs/page.tsx`, `app/(dashboard)/employer/jobs/new/page.tsx`, `app/(dashboard)/employer/jobs/[id]/page.tsx`, `frontend/components/marketplace/{format.ts,StatusPill,JobCard,JobFilters,ConflictBanner,ApplyPanel,JobDetailView,ApplicationsList,JobForm,EmployerProfileForm,ApplicantCard,EmployerJobManager,EmployerJobList}.tsx`, `tests/job-rules.test.ts`.
- **Files Modified:** `team_log.md`.
- **API / Schema / Env Changes:** See Section 5 (Marketplace & Employer APIs). Zero Prisma schema changes.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (49/49 passed, 16 new), `npm run build` (exit 0). **Not run end-to-end against a live DB**: no Supabase `.env` on the P2 machine.
- **Known Issues / Next Dependency:**
  - Conflicts warn, never block: workers and employers confirm an overlap explicitly (no auto-cancel, no penalty).
  - Accepting beyond `requiredWorkers` is allowed (shown as "x of y selected"), not blocked.
  - Height/weight are deliberately not shown to employers (no visibility-control field in schema yet).
  - FR-03.9 / FR-10.1 notifications: ~~no notification records yet~~ → done in `feature/p2-notifications` (derived feed + bell).

### 2026-12-05 MYT — P2 / Claude Code — P2-T1: Global Layout & Landing Page
- **Branch:** `feature/p2-layout`
- **Implemented:** Replaced the temporary `/` redirect with a public, mobile-first Landing Page (obsidian hero with tagline, ILMU AI extraction example, 4-step value loop Discover → Capture with ILMU AI → Verify → Work Passport, worker/employer sections, no-FFK trust section; CTAs switch to "Go to Dashboard" when signed in). Added the role-aware `(dashboard)` shell: sticky 64px `TopNav` (icon-only at `md`, labels at `lg`), fixed 64px `MobileTabBar` below `md` (5 tabs per role), and `UserMenu` (Dashboard, Profile/Company Profile, My Applications, Sign out via `POST /api/auth/logout`). `app/(dashboard)/layout.tsx` redirects unauthenticated users to `/login`. Added a minimal `/dashboard` welcome page with shortcut cards so the Home/Dashboard nav target resolves (to be replaced by P2-T4 KPI dashboards).
- **Files Created:** `app/(dashboard)/layout.tsx`, `app/(dashboard)/dashboard/page.tsx`, `frontend/components/layout/{nav-config.ts,BrandMark.tsx,AppShell.tsx,TopNav.tsx,MobileTabBar.tsx,UserMenu.tsx,DashboardWelcome.tsx,LandingPage.tsx}`.
- **Files Modified:** `app/page.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** `None`.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm test` (33/33 passed), `npm run build` (exit 0). Landing page checked in browser at desktop and 375px (no horizontal overflow). The signed-in shell was **not** visually checked: no Supabase `.env` on this machine, so `(dashboard)` routes return 500 locally (same as existing P1 pages).
- **Known Issues / Next Dependency:**
  - **Nav decision:** Employer nav = Dashboard, My Jobs, Bot, Reviews, Company Profile. Applicants and attendance are reached per job under My Jobs (`/employer/jobs/[id]`, `/employer/jobs/[id]/attendance`) because AGENTS.md §5.3 has no standalone employer Applications/Attendance routes.
  - Nav links to P2 pages not built yet (`/marketplace`, `/applications`, `/passport`, `/reviews`, `/employer/jobs`, `/employer/profile`) will 404 until P2-T2..T4 merge.
  - **For P1:** `/bot` is outside `(dashboard)` so it renders without the shell. To add it, create `app/bot/layout.tsx` wrapping children in `AppShell` from `@/frontend/components/layout/AppShell` (P1-owned path). Existing P1 pages keep their own `<main className="min-h-screen">`, which now sits inside the shell.

### 2026-12-04 22:51 MYT — P1 / Antigravity — Employer / PIC Mode for `@JomParttimeBot` & `/bot`
- **Branch:** `feat/p1-employer-telegram-bot` → `main`
- **Implemented:** Added `EmployerProfile.telegramChatId` (`@unique`) + Prisma migration `20261204144900_add_employer_telegram_chat_id`; created `shared/validations/employer-bot.ts` and `backend/services/employer-bot.service.ts`; extended `shared/lib/telegram-utils.ts` and `backend/services/telegram.service.ts` for `/start emp_<id>`, `/link emp_<id>`, `/roster`, `/shifts`, single-role `telegramChatId` enforcement, and Employer message → `Job` (`status: "DRAFT"` only); added `/api/bot/employer`, `/api/bot/employer/[id]`, and `/api/bot/employer/telegram`; built `EmployerBotWorkspace.tsx` and `EmployerJobEditDialog.tsx` and wired role-aware `app/bot/page.tsx`; added unit tests in `tests/telegram.test.ts`.
- **Files Created:** `prisma/migrations/20261204144900_add_employer_telegram_chat_id/migration.sql`, `shared/validations/employer-bot.ts`, `backend/services/employer-bot.service.ts`, `app/api/bot/employer/route.ts`, `app/api/bot/employer/[id]/route.ts`, `app/api/bot/employer/telegram/route.ts`, `frontend/components/bot/EmployerBotWorkspace.tsx`, `frontend/components/bot/EmployerJobEditDialog.tsx`.
- **Files Modified:** `prisma/schema.prisma`, `shared/lib/telegram-utils.ts`, `backend/services/telegram.service.ts`, `app/bot/page.tsx`, `tests/telegram.test.ts`, `team_log.md`.
- **API / Schema / Env Changes:** Added `EmployerProfile.telegramChatId` + `/api/bot/employer*` routes and extended `/api/webhooks/telegram`.
- **Validation:** `npm test` (33/33 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).

### 2026-12-04 22:36 MYT — P1 / Antigravity — Grouped Multi-Day Captures & Inline Edit on `/bot`
- **Branch:** `feat/p1-bot-batch-edit-ux` → `main`
- **Implemented:** Added `batchCaptureActionSchema` (`shared/validations/capture.ts`), `groupCapturesForDisplay` (`shared/lib/capture-grouping.ts`, grouping by `extractedData.batchId` + 15s legacy fallback), `batchId` tagging in `capture.service.ts` & `telegram.service.ts`, `batchConfirmCaptures`/`batchCancelCaptures`/`batchUpdateCaptures` + `PATCH /api/captures/batch`, `CaptureEditDialog.tsx` (`Save Changes` & `Save & Confirm` with Sonner toasts), consolidated multi-day cards + expandable individual days in `ChatCaptureInput.tsx`, and 3 unit tests (`tests/capture-grouping.test.ts`).
- **Files Created:** `shared/lib/capture-grouping.ts`, `app/api/captures/batch/route.ts`, `frontend/components/bot/CaptureEditDialog.tsx`, `tests/capture-grouping.test.ts`.
- **Files Modified:** `shared/validations/capture.ts`, `backend/services/capture.service.ts`, `backend/services/telegram.service.ts`, `frontend/components/bot/ChatCaptureInput.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** Added `PATCH /api/captures/batch` (zero Prisma schema changes).
- **Validation:** `npm test` (31/31 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** `None`

### 2026-12-04 22:21 MYT — P1 / Antigravity — Pay-Unit Accuracy (`HOURLY` vs `DAILY` vs `TOTAL`)
- **Branch:** `fix/p1-pay-unit-accuracy` → `main`
- **Implemented:** Added `payUnit` (`HOURLY | DAILY | TOTAL`) to `shared/validations/capture.ts`, deterministic Malaysian multilingual cue resolver (`shared/lib/pay-utils.ts`: `detectPayUnitFromText`, `resolvePayDisplay` overriding LLM errors when explicit text cues exist), updated `EXTERNAL_JOB_SYSTEM_PROMPT` & `ILMU_USE_MOCK`, updated `formatTelegramCaptureReply` & `telegram.service.ts`, added detected pay summary badge to `ExtractionPreviewCard.tsx`, and added 7 unit tests (`tests/pay-utils.test.ts` + `tests/telegram.test.ts`).
- **Files Created:** `shared/lib/pay-utils.ts`, `tests/pay-utils.test.ts`.
- **Files Modified:** `shared/validations/capture.ts`, `shared/lib/telegram-utils.ts`, `backend/services/ilmu.service.ts`, `backend/services/telegram.service.ts`, `frontend/components/bot/ExtractionPreviewCard.tsx`, `tests/telegram.test.ts`, `team_log.md`.
- **API / Schema / Env Changes:** Added optional `payUnit` to `externalJobExtractionSchema` (zero Prisma schema changes).
- **Validation:** `npm test` (28/28 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** `None`

### 2026-12-04 22:03 MYT — P1 / Antigravity — Multi-Day Shift Capture Fix (`ILMU AI` + Telegram + `/bot` UI)
- **Branch:** `fix/p1-multiday-bot-capture` → `main`
- **Implemented:** Added `endDate` and `jobDates` to `shared/validations/capture.ts`, pure date-range expander `expandExtractedJobDates` (`shared/lib/capture-dates.ts`, 14-day cap), updated `EXTERNAL_JOB_SYSTEM_PROMPT` & `ILMU_USE_MOCK` for multi-day ranges & `RM/day` pay, updated `telegram.service.ts` + `formatTelegramCaptureReply` to persist 1 `PENDING_CONFIRMATION` `JobCapture` per shift day with multi-day summary/conflict warnings, updated `capture.service.ts` + `POST /api/captures` (`createCapturesBatch` returning `{ capture, captures }`), added End Date + multi-day badge to `ExtractionPreviewCard.tsx`, and added 7 unit tests (`tests/capture-dates.test.ts` + `tests/telegram.test.ts`).
- **Files Created:** `shared/lib/capture-dates.ts`, `tests/capture-dates.test.ts`.
- **Files Modified:** `shared/validations/capture.ts`, `shared/lib/telegram-utils.ts`, `backend/services/ilmu.service.ts`, `backend/services/capture.service.ts`, `backend/services/telegram.service.ts`, `app/api/captures/route.ts`, `frontend/components/bot/ExtractionPreviewCard.tsx`, `frontend/components/bot/ChatCaptureInput.tsx`, `tests/telegram.test.ts`, `team_log.md`.
- **API / Schema / Env Changes:** `POST /api/captures` now accepts optional `endDate`/`jobDates` and returns `{ capture, captures }` (zero Prisma schema changes).
- **Validation:** `npm test` (21/21 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** `None`

### 2026-12-04 21:25 MYT — P1 / Antigravity — Temporary `/` Redirect Until P2 Landing Page Merges
- **Branch:** `main`
- **Implemented:** Updated `app/page.tsx` (`force-dynamic`) to temporarily redirect unauthenticated/employer visitors to `/login` and authenticated workers to `/calendar` until P2 merges `feature/p2-layout` (safe for P2 to overwrite).
- **Files Created:** `None`
- **Files Modified:** `app/page.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** `None`
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** P2 should overwrite `app/page.tsx` when merging the Landing Page.

### 2026-12-04 21:02 MYT — P1 / Antigravity — Mount Global Sonner `<Toaster />` & Fix HSL Tokens
- **Branch:** `fix/mount-toaster` → `main`
- **Implemented:** Updated `frontend/components/ui/sonner.tsx` to default `theme="light"` (removing `next-themes` `"system"` mismatch) and wrap `--normal-bg`, `--normal-text`, `--normal-border` in `hsl(...)`; mounted `<Toaster position="top-center" richColors closeButton />` in `app/layout.tsx`.
- **Files Created:** `None`
- **Files Modified:** `frontend/components/ui/sonner.tsx`, `app/layout.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** `None`
- **Validation:** `npm test` (14/14 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** `None`

### 2026-12-04 20:35 MYT — P1 / Antigravity — Automated Telegram Bot Webhook (`@JomParttimeBot`)
- **Branch:** `feature/p1-telegram-bot` → `main` (`Completed & Merged to main`)
- **Implemented:** Added `WorkerProfile.telegramChatId @unique` + Prisma migration `20261204123400_add_telegram_chat_id`, pure command/reply helpers (`shared/lib/telegram-utils.ts`), `telegram.service.ts` (linking/unlinking + automated ILMU AI extraction, conflict check, schedule change detection, and `PENDING_CONFIRMATION` `JobCapture` creation with manual fallback), `/api/webhooks/telegram`, `/api/profile/worker/telegram`, `TelegramConnectCard` mounted on `/bot`, and 3 unit tests (`tests/telegram.test.ts`).
- **Files Created:** `prisma/migrations/20261204123400_add_telegram_chat_id/migration.sql`, `shared/lib/telegram-utils.ts`, `backend/services/telegram.service.ts`, `app/api/webhooks/telegram/route.ts`, `app/api/profile/worker/telegram/route.ts`, `frontend/components/bot/TelegramConnectCard.tsx`, `tests/telegram.test.ts`.
- **Files Modified:** `prisma/schema.prisma`, `.env.example`, `frontend/components/bot/ChatCaptureInput.tsx`, `app/bot/page.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** Added `WorkerProfile.telegramChatId`, `POST /api/webhooks/telegram`, `GET/DELETE /api/profile/worker/telegram`, and `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` in `.env.example`.
- **Validation:** `prisma migrate deploy` (exit 0), `npm test` (14/14 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** `npx prisma generate` hit Windows `EPERM` on `query_engine-windows.dll.node` because an external `next dev` process held a lock on the DLL; stop any running `next dev` and run `npx prisma generate` if needed, and register the webhook URL with Telegram BotFather (`setWebhook`) for live testing.

### 2026-12-04 20:22 MYT — P1 / Antigravity — Add `ILMU_USE_MOCK` Toggle for Local Dev
- **Branch:** `feature/p1-ilmu-mock-toggle` → `main`
- **Implemented:** Added `isIlmuMockEnabled()` (`ILMU_USE_MOCK=true`, default `false`) and deterministic Zod-validated mock handlers for `extractComCardWithIlmu`, `extractExternalJobWithIlmu` (MYT tomorrow date + light `RM(\d+)` / venue token parsing), and `detectScheduleChangeWithIlmu` (`RESCHEDULE`/`CANCELLATION`/`NO_CHANGE`) in `backend/services/ilmu.service.ts`; documented `ILMU_USE_MOCK=false` in `.env.example`.
- **Files Created:** `None`
- **Files Modified:** `backend/services/ilmu.service.ts`, `.env.example`, `team_log.md`.
- **API / Schema / Env Changes:** Added optional `ILMU_USE_MOCK=false` in `.env.example`.
- **Validation:** `npm test` (11/11 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** Ensure `ILMU_USE_MOCK=false` (or unset) in production/demo environments.

### 2026-12-04 20:05 MYT — P1 / Antigravity — Seed Supabase Auth Demo Accounts & Update `README.md`
- **Branch:** `main`
- **Implemented:** Extended `prisma/seed.ts` to provision/update Supabase Auth demo accounts (`worker@jomparttime.my` / `worker123`, `employer@jomparttime.my` / `employer123`) alongside Prisma profiles and 3 Malaysian shifts; documented demo credentials and local setup in `README.md`.
- **Files Created:** `None`
- **Files Modified:** `prisma/seed.ts`, `README.md`, `team_log.md`.
- **API / Schema / Env Changes:** `None`
- **Validation:** `npx prisma db seed` (exit 0), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0).
- **Known Issues / Next Dependency:** Note: `NEXT_PUBLIC_SUPABASE_URL` in `.env`/`.env.local` should be the origin (`https://<project-ref>.supabase.co`) without `/rest/v1/` so Next.js auth routes also resolve cleanly.

### 2026-12-04 18:41 MYT — P1 / Antigravity — Unify `/api/attendance/[id]/*` Slug & Merge P1-M5 to `main`
- **Branch:** `feature/p1-attendance` → `main`
- **Implemented:** Unified sibling dynamic route segments under `app/api/attendance/` to `[id]` (`[id]/route.ts`, `[id]/check-in/route.ts`, `[id]/check-out/route.ts`, `[id]/verify/route.ts`, `[id]/flag/route.ts`) to resolve Next.js App Router dynamic slug collision (`'applicationId' !== 'id'`). Verified `npm run dev` boots cleanly (`GET / 200`), ran full pre-merge gate, and merged P1-M5 into `main`.
- **Files Created:** `app/api/attendance/[id]/route.ts`, `app/api/attendance/[id]/check-in/route.ts`, `app/api/attendance/[id]/check-out/route.ts` (moved from `app/api/attendance/[applicationId]/`).
- **Files Modified:** `team_log.md`.
- **API / Schema / Env Changes:** Unified dynamic folder name under `app/api/attendance/` to `[id]` (HTTP URLs unchanged).
- **Validation:** `npm run dev` (`GET / 200`, zero stderr), `npm test` (11/11 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** All P1 modules (Phase 0 + M1–M5) are merged on `main` and ready for P2 integration.

### 2026-12-04 18:26 MYT — P1 / Antigravity — P1-M5: Compulsory Live Camera Attendance, `sharp` Watermarking & PIC Verification
- **Branch:** `feature/p1-attendance` (ready for Director review; not merged to `main`; P1-M4 merged to `main` as `b50763c`)
- **Implemented:** `attendance-math.ts`, `watermark.service.ts` (`sharp` + inline SVG overlay + SHA-256), `attendance.service.ts` (private `attendance` bucket original + watermarked uploads, server MYT timestamps, `verifiedHours`, PIC verify/flag), 6 attendance API routes (`runtime = "nodejs"` on check-in/out), `useCamera`/`useGeolocation` hooks, `LiveCameraCapture` (obsidian `#09090b`, zero gallery fallback), `WatermarkPreview`, `PicVerifyCard`, `/attendance`, `/attendance/[applicationId]`, `/employer/jobs/[id]/attendance`, and 5 unit tests (`tests/attendance.test.ts`).
- **Files Created:** `shared/lib/attendance-math.ts`, `shared/validations/attendance.ts`, `backend/services/watermark.service.ts`, `backend/services/attendance.service.ts`, `app/api/attendance/route.ts`, `app/api/attendance/[applicationId]/route.ts`, `app/api/attendance/[applicationId]/check-in/route.ts`, `app/api/attendance/[applicationId]/check-out/route.ts`, `app/api/attendance/[id]/verify/route.ts`, `app/api/attendance/[id]/flag/route.ts`, `frontend/hooks/useCamera.ts`, `frontend/hooks/useGeolocation.ts`, `frontend/components/attendance/LiveCameraCapture.tsx`, `frontend/components/attendance/WatermarkPreview.tsx`, `frontend/components/attendance/PicVerifyCard.tsx`, `app/(dashboard)/attendance/page.tsx`, `app/(dashboard)/attendance/[applicationId]/page.tsx`, `app/(dashboard)/employer/jobs/[id]/attendance/page.tsx`, `tests/attendance.test.ts`.
- **Files Modified:** `team_log.md`.
- **API / Schema / Env Changes:** Added `/api/attendance*` endpoints. Requires private `attendance` bucket in Supabase Storage.
- **Validation:** `npm test` (11/11 passed: 5 attendance + 6 calendar), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** All P1 core modules (M1–M5) are now complete; ready to merge P1-M5 into `main` for P2 integration and end-to-end pilot testing.

### 2026-12-04 18:15 MYT — P1 / Antigravity — P1-M4: Automated Conflict-Free Shift Calendar & `.ics` Export
- **Branch:** `feature/p1-calendar` (ready for Director review; not merged to `main`; P1-M3 merged to `main` as `7eaa183`)
- **Implemented:** Deterministic half-open interval conflict engine + non-blocking 60-min buffer warning + RFC 5545 `.ics` generator (`shared/lib/calendar-math.ts`), `calendar.service.ts` merging accepted marketplace shifts and external chat captures, `/api/calendar/{,check-conflict,export}`, `/calendar` UI (`ShiftCalendar`, `EventBadge`, `ConflictAlertDialog`), and 6 unit tests (`tests/calendar.test.ts`).
- **Files Created:** `shared/validations/calendar.ts`, `shared/lib/calendar-math.ts`, `backend/services/calendar.service.ts`, `app/api/calendar/route.ts`, `app/api/calendar/check-conflict/route.ts`, `app/api/calendar/export/route.ts`, `frontend/components/calendar/EventBadge.tsx`, `frontend/components/calendar/ConflictAlertDialog.tsx`, `frontend/components/calendar/ShiftCalendar.tsx`, `app/(dashboard)/calendar/page.tsx`, `tests/calendar.test.ts`.
- **Files Modified:** `package.json` (added `"test": "tsx --test tests/*.test.ts"`), `team_log.md`.
- **API / Schema / Env Changes:** Added `GET /api/calendar`, `POST /api/calendar/check-conflict`, `GET /api/calendar/export`.
- **Validation:** `npm test` (6/6 passed), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0 — `/calendar` and `/api/calendar/*` dynamic).
- **Known Issues / Next Dependency:** Ready for P1-M5 (`/attendance` compulsory live camera + `sharp` watermarking) and P2's `/marketplace/[id]` integration with `POST /api/calendar/check-conflict` once merged.

### 2026-12-04 18:09 MYT — P1 / Antigravity — P1-M3: JomParttime Bot (External Capture & Schedule Change Detection)
- **Branch:** `feature/p1-bot-capture` (ready for Director review; not merged to `main`; P1-M2 merged to `main` as `7c43dc0`)
- **Implemented:** `shared/validations/capture.ts`, ILMU AI external job extraction (with `Asia/Kuala_Lumpur` reference timestamp) & schedule change detection (`ilmu.service.ts`), `capture.service.ts` (ownership checks, half-open conflict detection, confirm/cancel/diff apply), 7 API routes under `/api/captures/*` and `/api/ai/*`, and mobile-first `/bot` workspace (`ChatCaptureInput`, `ExtractionPreviewCard`, `ScheduleDiffCard`).
- **Files Created:** `shared/validations/capture.ts`, `backend/services/capture.service.ts`, `app/api/captures/route.ts`, `app/api/captures/[id]/route.ts`, `app/api/captures/[id]/extract/route.ts`, `app/api/captures/[id]/confirm/route.ts`, `app/api/captures/[id]/cancel/route.ts`, `app/api/ai/job-extraction/route.ts`, `app/api/ai/change-detection/route.ts`, `frontend/components/bot/ChatCaptureInput.tsx`, `frontend/components/bot/ExtractionPreviewCard.tsx`, `frontend/components/bot/ScheduleDiffCard.tsx`, `app/bot/page.tsx`.
- **Files Modified:** `backend/services/ilmu.service.ts`, `team_log.md`.
- **API / Schema / Env Changes:** Added `/api/captures*`, `/api/ai/job-extraction`, `/api/ai/change-detection`.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0 — `/bot` and `/api/*` dynamic).
- **Known Issues / Next Dependency:** Ready for P1-M4 (`/calendar` unified feed + `.ics` export) once reviewed and merged.

### 2026-12-04 18:04 MYT — P1 / Antigravity — P1-M2: ILMU AI Gateway & ComCard Profile Parsing
- **Branch:** `feature/p1-comcard` (ready for Director review; not merged to `main`)
- **Implemented:** Central ILMU AI gateway (`ilmu.service.ts`) with 15s timeout & Zod validation, private Supabase Storage helper (`storage.ts`), ComCard & Worker Profile service (`comcard.service.ts`), `/api/profile/worker`, `/api/profile/worker/comcard`, `/api/ai/comcard`, and mobile-first `/profile` workspace with Human-in-the-Loop confirmation (`ComCardUpload`, `ComCardReviewForm`, `WorkerProfileForm`).
- **Files Created:** `shared/validations/profile.ts`, `backend/supabase/storage.ts`, `backend/services/ilmu.service.ts`, `backend/services/comcard.service.ts`, `app/api/profile/worker/route.ts`, `app/api/profile/worker/comcard/route.ts`, `app/api/ai/comcard/route.ts`, `frontend/components/profile/ComCardUpload.tsx`, `frontend/components/profile/ComCardReviewForm.tsx`, `frontend/components/profile/WorkerProfileForm.tsx`, `app/(dashboard)/profile/page.tsx`.
- **Files Modified:** `team_log.md`.
- **API / Schema / Env Changes:** Added `GET/PUT /api/profile/worker`, `POST /api/profile/worker/comcard`, `POST /api/ai/comcard`.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0 — `/profile` and `/api/*` dynamic).
- **Known Issues / Next Dependency:** Live AI parsing requires `ILMU_API_BASE_URL` and `ILMU_API_KEY` in `.env.local` and private `comcards` bucket in Supabase Storage. `callIlmuJson` is ready for reuse in P1-M3 (JomParttime Bot).

### 2026-12-04 17:59 MYT — P1 / Antigravity — Live Supabase Migration, Seed & P1-M1 Merge to `main`
- **Branch:** `feature/p1-auth-profile` → `main`
- **Implemented:** Applied initial Prisma migration (`20261204095900_init`) to live Supabase PostgreSQL, executed `prisma/sql/check_constraints.sql` (`review_rating_range`, `job_valid_time_range`, `capture_valid_time_range`), ran `npx prisma db seed` (demo Employer, demo Worker, 3 Malaysian shifts), and merged P1-M1 into `main`.
- **Files Created:** `prisma/migrations/20261204095900_init/migration.sql`, `prisma/migrations/migration_lock.toml`.
- **Files Modified:** `team_log.md`.
- **API / Schema / Env Changes:** Initialized live Supabase PostgreSQL schema with 8 models, 9 enums, and 3 CHECK constraints.
- **Validation:** `npx prisma migrate dev --name init` (exit 0), `npx prisma db execute --file prisma/sql/check_constraints.sql` (exit 0), `npx prisma db seed` (exit 0), `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** Ready for P1-M2 (ComCard AI) and P2-T1 (Global Layout & Landing Page).

### 2026-12-04 17:15 MYT — P1 / Antigravity — P1-M1: Authentication & Role-Based Onboarding
- **Branch:** `feature/p1-auth-profile`
- **Implemented:** Zod auth schemas (`registerSchema`, `loginSchema`), `auth.service.ts` (Supabase Auth + atomic Prisma `User` + `WorkerProfile`/`EmployerProfile` with rollback on DB failure and `409` duplicate email handling), `/api/auth/{register,login,logout,session}` route handlers, and mobile-first `/login` + `/register` pages following `DESIGN.md`.
- **Files Created:** `shared/validations/auth.ts`, `backend/services/auth.service.ts`, `app/api/auth/register/route.ts`, `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`, `app/api/auth/session/route.ts`, `frontend/components/profile/LoginForm.tsx`, `frontend/components/profile/RegisterForm.tsx`, `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`.
- **Files Modified:** `team_log.md`.
- **API / Schema / Env Changes:** Added `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`.
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0 — `/login` and `/register` static, `/api/auth/*` dynamic).
- **Known Issues / Next Dependency:** Live runtime testing requires `.env.local` with Supabase credentials and email confirmation disabled in Supabase Auth. Ready for P1-M2 (`/profile` & ComCard AI).

### 2026-12-04 17:09 MYT — P1 / Antigravity — Phase 0 Cleanup & Merge to `main`
- **Branch:** `feature/p0-foundation` → `main`
- **Implemented:** Removed unused `cn` npm package from `package.json` / `package-lock.json` and updated `frontend/components/ui/*.tsx` imports to `@/frontend/lib/utils`. Verified git hygiene and merged Phase 0 foundation into `main`.
- **Files Created:** `None`
- **Files Modified:** `package.json`, `package-lock.json`, `frontend/components/ui/{badge,button,card,dialog,input,select,skeleton,switch,tabs,textarea}.tsx`, `team_log.md`.
- **API / Schema / Env Changes:** `None`
- **Validation:** `npx tsc --noEmit` (exit 0), `npm run lint` (exit 0), `npm run build` (exit 0).
- **Known Issues / Next Dependency:** P1 and P2 can now pull `main` and create feature branches; live `.env.local` still required for DB migration/seed.

### 2026-12-04 16:51 MYT — P1 / Antigravity — Phase 0: Foundation & Environment Setup
- **Branch:** `feature/p0-foundation`
- **Implemented:** Initialized Next.js App Router Modular Monolith, TypeScript strict config & path aliases, `DESIGN.md` fonts/tokens, `shadcn/ui` primitives in `frontend/components/ui/`, Prisma 8-model schema + CHECK constraints SQL + MYT seed script, and core `backend/` + `shared/` + `frontend/lib/` utilities.
- **Files Created:** `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `components.json`, `.env.example`, `app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `frontend/lib/utils.ts`, `frontend/lib/api-client.ts`, `frontend/components/ui/{button,card,input,textarea,badge,dialog,tabs,select,switch,skeleton,sonner}.tsx`, `shared/constants/index.ts`, `shared/types/api.ts`, `backend/db/prisma.ts`, `backend/supabase/server.ts`, `backend/supabase/admin.ts`, `backend/auth/session.ts`, `backend/auth/permissions.ts`, `backend/http/api-response.ts`, `prisma/schema.prisma`, `prisma/sql/check_constraints.sql`, `prisma/seed.ts`, `team_log.md`.
- **Files Modified:** None (all existing docs, `LICENSE`, `README.md`, `.gitignore` preserved untouched).
- **API / Schema / Env Changes:** Initialized 8-model Prisma schema + `.env.example`.
- **Validation:**
  - `npx prisma validate` (with session placeholder `DATABASE_URL`/`DIRECT_URL`): `The schema at prisma\schema.prisma is valid 🚀` (exit 0); without `.env` fails with `P1012: Environment variable not found: DIRECT_URL`.
  - `npx prisma generate`: `Generated Prisma Client (v6.19.3)` (exit 0).
  - `npx tsc --noEmit`: exit 0 (0 errors).
  - `npm run lint`: exit 0 (0 errors/warnings).
  - `npm run build`: exit 0 (Next.js 16.5.0 Turbopack static prerender of `/` and `/_not-found`).
- **Known Issues / Next Dependency:** Live Supabase credentials and `DATABASE_URL`/`DIRECT_URL` needed before running `prisma migrate dev`, applying `prisma/sql/check_constraints.sql`, and running `npx prisma db seed`.
