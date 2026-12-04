# JomParttime

*"Your Work. Your Word. Your Reputation."* — LinkedIn for Part-Timers in Malaysia.

JomParttime is a Next.js App Router Modular Monolith built with TypeScript, Tailwind CSS, `shadcn/ui`, Supabase (PostgreSQL, Auth, Private Storage), Prisma ORM, `sharp` server-side watermarking, and YTL AI Labs ILMU AI.

---

## Demo Accounts

Run `npx prisma db seed` to provision both Supabase Auth and Prisma database records for the demo accounts below (along with 3 Malaysian shift listings in `Asia/Kuala_Lumpur` time):

| Role | Email | Password | Profile |
| :--- | :--- | :--- | :--- |
| **Worker** | `worker@jomparttime.my` | `worker123` | Daniel Tan Wei Ming (Bilingual Event Crew & Brand Ambassador) |
| **Employer / PIC** | `employer@jomparttime.my` | `employer123` | Aina Razak — KL Events & Experiential Sdn Bhd |

Sign in at `/login` or create a new account at `/register`.

---

## Local Setup

```sh
cp .env.example .env.local
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for architecture boundaries and pre-PR checks.
