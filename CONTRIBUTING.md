# Contributing to JomParttime

Thanks for contributing to **JomParttime** (*"Your Work. Your Word. Your Reputation."* — LinkedIn for Part-Timers in Malaysia).

JomParttime is built as a single **Next.js App Router Modular Monolith** with strict separation between `frontend/`, `backend/`, `shared/`, and `app/` routing. Because multiple teammates and AI coding agents work in parallel on a fast sprint, clean PR hygiene is what keeps `main` always deployable to Vercel.

---

## Before you write code

Read the authoritative project docs before opening a branch or changing code:

1. [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) — Authoritative SRS v2.0 (workflows, business rules, enums, API contracts).
2. [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) — Sprint schedule, P1/P2 ownership, and engineering patches.
3. [`AGENTS.md`](AGENTS.md) — File structure, import boundaries, routing table, and coding rules.
4. [`DESIGN.md`](DESIGN.md) — UI/UX tokens, YTL / ILMU Web UI components, and mobile-first rules.
5. [`team_log.md`](team_log.md) — Live log of what is already implemented, in progress, or blocked.

Check the **P1 / P2 Directory Isolation Matrix** in [`AGENTS.md`](AGENTS.md#54-strict-p1--p2-directory-isolation-matrix-zero-git-conflict-rule) before editing. If you need a change to core infrastructure (`prisma/schema.prisma`, `backend/db/*`, `backend/auth/*`, `backend/http/*`, `shared/*`), coordinate with P1 first so it lands on `main` cleanly before feature branches rebase.

---

## Branching & commit conventions

- **`main` is protected and must always stay deployable.** Never push feature work directly to `main`.
- Branch off the latest `main` using clear prefixes:
  - `feature/p1-<module>` or `feature/p2-<module>` (e.g. `feature/p1-calendar`, `feature/p2-marketplace`)
  - `fix/<short-description>` (e.g. `fix/overlap-boundary-check`)
  - `docs/<short-description>` or `test/<short-description>`
- Use clear, atomic **Conventional Commits**:
  - `feat(calendar): add half-open interval conflict detection`
  - `fix(passport): return 404 when worker passport is private`
  - `test(attendance): verify server hours calculation`
  - `docs(team-log): record P1-M4 calendar completion`
- Rebase or merge the latest `main` into your branch before opening or merging a PR.

---

## What we merge

Every PR needs **the basics**: scoped to a single module or fix, up-to-date with `main`, all local checks green, and [`team_log.md`](team_log.md) updated.

- **Small, focused PRs merge quickly.** One module, one bug fix, or one coherent UI flow within your assigned directories. Fix root causes instead of adding workarounds, and include tests for domain logic.
- **Large or cross-boundary PRs need alignment first.** If a change touches both P1 and P2 directories or modifies Prisma models/API contracts, agree on the contract first and merge schema/shared updates separately before feature UI PRs.
- **PRs that violate JomParttime's core rules are closed or sent back**, regardless of size:
  - Introducing automated FFK penalty points, automatic reputation deductions, or algorithmic worker bans.
  - Adding a gallery/file-picker fallback to Attendance Check-In or Check-Out (must use live camera `getUserMedia`).
  - Importing `backend/**`, `@prisma/client`, `sharp`, or server secrets inside `frontend/**`.
  - Exposing PII (`email`, `phone`), GPS coordinates, or attendance photos on `/passport/public/[token]` or `/api/passport/public/[token]`.
  - Calling ILMU AI from client components or committing `.env` / API keys.
  - Introducing out-of-scope dependencies (`node-canvas`, Redis, background queues, microservices).
  - Skipping [`team_log.md`](team_log.md) updates or claiming checks passed without running them.

---

## Setting up

### Prerequisites

- **Node.js 20+** and **npm**
- **Supabase project** (PostgreSQL `DATABASE_URL` + `DIRECT_URL`, Auth with email confirmation disabled for MVP, and Storage buckets `comcards` and `attendance`)
- **YTL AI Labs ILMU AI** API credentials (`ILMU_API_BASE_URL`, `ILMU_API_KEY`)

### Local setup

```sh
cp .env.example .env.local
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Never commit `.env`, `.env.local`, or any secret keys.

---

## Repository layout

| Path | What lives there |
|---|---|
| `app/` | Thin Next.js App Router shell ONLY — `page.tsx` route entrypoints (see [`AGENTS.md`](AGENTS.md) §5.3) and `app/api/**/route.ts` HTTP handlers |
| `frontend/` | Client & presentation code ONLY — `components/` (`ui`, `layout`, feature folders), `hooks/`, and browser `lib/` helpers |
| `backend/` | Server-only code — `db/prisma.ts`, `auth/`, `supabase/`, `services/*.service.ts`, and `http/api-response.ts` |
| `shared/` | Isomorphic Zod schemas (`validations/`), enums & constants (`constants/`), and TypeScript DTOs (`types/`) |
| `prisma/` | `schema.prisma` (8 core models + enums + CHECK constraints), migrations, and `seed.ts` |
| `tests/` | Unit & integration tests (conflict engine, hours calculation, review eligibility, passport privacy) |
| `docs/` | Authoritative [`REQUIREMENTS.md`](docs/REQUIREMENTS.md) and [`IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) |

---

## Mandatory pre-PR checks

Run these locally and confirm they pass before opening a PR or merging into `main`:

```sh
npx tsc --noEmit && npm run lint && npm test && npm run build
```

For PRs that touch specific areas, also verify:

- **Database / Prisma changes:** `npx prisma validate` passes and migration files are committed cleanly.
- **API routes:** All inputs are validated with Zod (`shared/validations/*`), protected routes enforce session + role + ownership checks, and responses use `backend/http/api-response.ts` (`ok()` / `fail()`).
- **UI changes:** Follow [`DESIGN.md`](DESIGN.md) tokens and components, and verify mobile responsiveness at a `375px` viewport width.
- **Privacy & Attendance:** Private passports return `404` with zero PII/GPS/photo leakage; Check-In/Out uses live camera only with server-side `sharp` watermarking.
- **Team Handoff:** Prepend an accurate entry to [`team_log.md`](team_log.md) recording files created/modified, API/schema/env changes, and real command outputs.

---

## Pull Request template

Include the following in your PR description:

```markdown
## Summary
<!-- What changed and why (1–3 sentences) -->

## Scope & Ownership
- Module / Task: <!-- e.g., P1-M4 Unified Calendar / P2-T2 Marketplace -->
- Routes / APIs touched: <!-- e.g., /calendar, GET /api/calendar -->

## Validation
- [ ] `npx tsc --noEmit`
- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Mobile viewport (`375px`) checked (if UI changed)
- [ ] `team_log.md` updated

## Screenshots / Evidence (for UI or Attendance changes)
<!-- Attach mobile/desktop screenshots if applicable -->

## Schema / Env / Breaking Changes
<!-- List new env vars, Prisma migrations, or API contract changes, or write "None" -->
```

---

## Review & merge rules

- Keep PRs reviewable in under 10 minutes — avoid mixing unrelated refactors with feature work.
- Reviewers check: SRS compliance, import boundary hygiene (`frontend/` vs `backend/`), security/RBAC/privacy guardrails, `DESIGN.md` consistency, and honest test output.
- Squash-and-merge or clean fast-forward merge into `main` only after the pre-merge gate (`npx tsc --noEmit && npm run build`) is green.

---

## Licensing & third-party code

JomParttime is licensed under the **MIT License** ([`LICENSE`](LICENSE)).

- By submitting a pull request, you agree that your contribution is licensed under the MIT License.
- Keep new dependencies to a minimum. Any added package or third-party code must be permissively licensed (MIT, Apache-2.0, BSD, ISC) and justified in the PR description.
- Never copy proprietary assets, private credentials, or real user personal data (PDPA-protected PII) into fixtures, tests, or commits.
