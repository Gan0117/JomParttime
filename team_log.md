# JomParttime — Team Implementation Log (`team_log.md`)

**Last updated:** 2026-12-04 17:09 MYT  
**Current Sprint / Phase:** Phase 0 (Foundation & Environment Setup — Merged to `main`)  
**Build Status:** Passing (`npx tsc --noEmit`, `npm run lint`, `npm run build` all exited 0)

## 1. Module Status Overview
| Module | Owner | Branch | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Phase 0: Foundation & Environment Setup | P1 / Antigravity | `main` (merged from `feature/p0-foundation`) | Merged to `main` | Next.js 16.5.0, Prisma 6.19.3, shadcn/ui, DESIGN.md tokens, core backend/frontend/shared utilities; ready for P1/P2 branching |
| P1-M1: Auth & Onboarding | P1 | `feature/p1-auth-profile` | Pending | Ready to branch once `feature/p0-foundation` merges to `main` |
| P1-M2: ILMU AI & ComCard | P1 | `feature/p1-comcard` | Pending | Depends on Phase 0 + live `ILMU_API_KEY` |
| P1-M3: JomParttime Bot | P1 | `feature/p1-bot-capture` | Pending | Depends on `ilmu.service.ts` |
| P1-M4: Unified Calendar & Conflict Engine | P1 | `feature/p1-calendar` | Pending | Depends on Phase 0 |
| P1-M5: Live Camera Attendance & Watermark | P1 | `feature/p1-attendance` | Pending | Depends on Phase 0 + Supabase `attendance` bucket |
| P2-T1: Global Layout & Landing Page | P2 | `feature/p2-layout` | Pending | Ready to branch after Phase 0 merges to `main` |
| P2-T2: Job Marketplace & Applicants | P2 | `feature/p2-marketplace` | Pending | Depends on Phase 0 + P1 calendar conflict check |
| P2-T3: Bidirectional Reviews | P2 | `feature/p2-reviews` | Pending | Depends on Phase 0 + Attendance |
| P2-T4: Public Work Passport & Dashboards | P2 | `feature/p2-passport` | Pending | Depends on Phase 0 + Reviews |

## 2. Implemented Features
- Initialized Next.js App Router Modular Monolith (`next@16.5.0`, React 19, TypeScript `strict: true`, Tailwind CSS v4, ESLint).
- Configured `tsconfig.json` path aliases (`@/*`, `@/frontend/*`, `@/backend/*`, `@/shared/*`) and `next.config.ts` (`serverExternalPackages: ["sharp"]`).
- Installed `shadcn/ui` primitives into `frontend/components/ui/` (`button`, `card`, `input`, `textarea`, `badge`, `dialog`, `tabs`, `select`, `switch`, `skeleton`, `sonner`).
- Applied `DESIGN.md` typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono` in `app/layout.tsx`) and `:root` CSS variables in `app/globals.css`.
- Created `prisma/schema.prisma` with all 8 models (`User`, `WorkerProfile`, `EmployerProfile`, `Job`, `Application`, `JobCapture`, `Attendance`, `Review`), all SRS v2.0 enums, `directUrl = env("DIRECT_URL")`, `WorkerProfile.passportToken @unique @default(cuid())`, `Application @@unique([jobId, workerId])`, and `Review @@unique([attendanceId, direction])`.
- Prepared PostgreSQL `CHECK` constraints (`review_rating_range`, `job_valid_time_range`, `capture_valid_time_range`) in `prisma/sql/check_constraints.sql` (no live DB configured yet).
- Created `prisma/seed.ts` with 1 demo Employer (`employer@jomparttime.my`), 1 demo Worker (`worker@jomparttime.my`), and 3 Malaysian part-time shifts (Mid Valley Event Crew, KLCC Brand Promoter, Sunway Expo Usher) in `Asia/Kuala_Lumpur`.
- Implemented core shared infrastructure respecting strict import boundaries: `.env.example`, `backend/db/prisma.ts`, `backend/supabase/server.ts`, `backend/supabase/admin.ts`, `backend/auth/session.ts`, `backend/auth/permissions.ts`, `backend/http/api-response.ts`, `shared/constants/index.ts`, `shared/types/api.ts`, `frontend/lib/utils.ts`, and `frontend/lib/api-client.ts`.

## 3. In Progress
- None (Phase 0 merged to `main`; P1 and P2 can now branch off `main` cleanly).

## 4. Next / Pending Dependencies
- **Live Environment:** Copy `.env.example` to `.env.local` with real Supabase (`DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and ILMU AI (`ILMU_API_BASE_URL`, `ILMU_API_KEY`) credentials.
- **Database Migration:** Once live `DATABASE_URL` / `DIRECT_URL` are set, run `npx prisma migrate dev --name init`, apply `prisma/sql/check_constraints.sql`, and run `npx prisma db seed`.
- **Supabase Dashboard:** Disable email confirmation for MVP and create private Storage buckets `comcards` and `attendance`.

## 5. API, Schema & Environment Changes
- **Schema:** Added `prisma/schema.prisma` (8 models, 9 enums) and `prisma/sql/check_constraints.sql` (3 PostgreSQL CHECK constraints).
- **Env Vars (`.env.example`):** Documented `NEXT_PUBLIC_APP_URL`, `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ILMU_API_BASE_URL`, `ILMU_API_KEY`, `ILMU_MODEL`.
- **API:** None (only `backend/http/api-response.ts` envelope helpers created).

## 6. Key Decisions & Known Issues
- **Prisma 6 Lock:** Installed `prisma@^6` (`6.19.3`) and `@prisma/client@^6` (`6.19.3`) instead of Prisma 7+ so `url` and `directUrl` in `datasource db` remain valid in `prisma/schema.prisma`.
- **No Live DB Yet:** `npx prisma validate` requires `DATABASE_URL` and `DIRECT_URL` in the environment (fails with `P1012` when `.env` is absent; passes when both env vars are provided). `prisma/sql/check_constraints.sql` is staged for execution once the live DB is connected.
- **No Excluded Dependencies:** `node-canvas`, Redis, and queue libraries were not installed.

## 7. Implementation History (Chronological Log)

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
