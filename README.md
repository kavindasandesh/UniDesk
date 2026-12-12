# UniDesk

UniDesk is a student platform for Sri Lankan universities. The first release focuses on the **Career Hub**: internship and graduate vacancies, an application tracker, and deadline reminders. **Project Management** follows in a later release.

> Status: in development. Not yet deployed to production.

## Features

**Launch (v1)**
- Sign up with a university ID number and email address
- Log in with either your university ID or your email
- Email verification and password reset
- Dashboard
- Career Hub: browse, search, and filter vacancies; save vacancies; track applications
- Deadline reminders by email
- Admin panel to publish, edit, close, and hide vacancies

**Planned**
- Project Management (projects, tasks, budget, timeline, team, discussion)
- Practice interviews
- Events, resources, news, GPA calculator, chess, PDF and scanner tools

## Tech stack

| Area | Tool |
|---|---|
| Framework | Next.js (App Router, TypeScript) |
| Database | PostgreSQL with Drizzle ORM |
| Authentication | Auth.js (Credentials) |
| Password hashing | @node-rs/argon2 |
| Validation | Zod |
| File storage | Cloudflare R2 |
| Email | Resend |
| Styling | Tailwind CSS |
| Test hosting | Cloudflare Workers (`@opennextjs/cloudflare`) |
| Production hosting | cPanel (Node.js and PostgreSQL) |

## Getting started

### Prerequisites

- Git
- Node.js 22 LTS
- pnpm 9 or newer (`corepack enable`)
- Docker Desktop (for local PostgreSQL)

### 1. Clone and install

```bash
git clone https://github.com/kavindasandesh/UniDesk.git
cd UniDesk
pnpm install
```

### 2. Start the database

```bash
docker compose up -d
```

### 3. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

Generate an auth secret:

```bash
pnpm dlx auth secret
```

See [Environment variables](#environment-variables) for what each variable does. Never commit `.env.local`.

### 4. Set up the database

```bash
pnpm db:migrate
```

### 5. Run the app

```bash
pnpm dev
```

Open http://localhost:3000.

### 6. Create an admin account

Sign up through the app, verify your email, then run:

```bash
docker compose exec db psql -U unidesk -d unidesk -c "UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';"
```

### Admin application

The admin application runs as a separate workspace app:

```bash
pnpm dev:admin
```

Open `http://localhost:3000` or configure `ADMIN_APP_URL` for a separate origin.

Create the first super-admin account:

```bash
pnpm create-super-admin
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Secret for signing sessions (generate with `pnpm dlx auth secret`) |
| `AUTH_URL` | Yes | Public URL of the app, for example `http://localhost:3000` |
| `R2_ACCOUNT_ID` | Yes | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | Yes | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | Yes | R2 API token secret |
| `R2_BUCKET` | Yes | Bucket name, for example `unidesk-dev` |
| `RESEND_API_KEY` | Yes | Resend API key |
| `EMAIL_FROM` | Yes | Sender address. Use `onboarding@resend.dev` for development. |
| `CRON_SECRET` | Yes | Bearer token that protects `/api/cron` |
| `ADMIN_ENCRYPTION_KEY` | Admin app | Base64-encoded 32-byte AES-256-GCM key |
| `ADMIN_APP_URL` | Admin app | Public admin origin, for example `https://admin.example.com` |

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | Run ESLint |
| `pnpm exec tsc --noEmit` | Type-check the project |
| `pnpm test` | Run unit and integration tests |
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm db:generate` | Generate a migration from schema changes |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:studio` | Open Drizzle Studio to browse the database |

## Project structure

```
UniDesk/
├── apps/
│   └── web/                   Existing student Next.js application
│       ├── src/
│       ├── public/
│       └── tests/
├── packages/
│   ├── db/                    Drizzle schema and database client
│   ├── validation/            Shared Zod schemas and university ID helpers
│   └── ui/                    Shared design tokens and UI components
├── docs/
├── scripts/
├── .github/
├── AGENTS.md
├── docker-compose.yml
├── drizzle.config.ts
└── pnpm-workspace.yaml
```

## Branching and contributing

- `main` is always deployable. Don't commit to it directly.
- Create one branch per task: `feat/…`, `fix/…`, `chore/…`, or `docs/…`.
- Open a pull request into `main`. CI must pass before merging.
- Merge with squash and delete the branch afterwards.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(auth): add sign-up form`.

See `AGENTS.md` for the full rules that AI coding agents follow in this repo.

## Deployment

- **Test (Cloudflare Workers):**
  - Student app (`unidesk-web-test`): `https://unidesk-web-test.en121385.workers.dev` (`pnpm --filter @unidesk/web build:cf`)
  - Admin app (`unidesk-admin-test`): `https://unidesk-admin-test.en121385.workers.dev` (`pnpm --filter @unidesk/admin build:cf`)
  - Shared test database: Neon PostgreSQL (`?sslmode=verify-full`)
- **Production:** cPanel with Node.js 22 and PostgreSQL. Scheduled jobs use cPanel cron, calling `/api/cron` with the `CRON_SECRET` header.

Production uses only the environment variables above. No secrets are stored in the repository.

## Security

Please don't open public issues for security problems. Contact the maintainers directly.

## Licence

Copyright © 2026 UniDesk. All rights reserved. This code is not licensed for reuse.