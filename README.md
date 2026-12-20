<p align="center">
  <img src="apps/web/public/brand/logo.svg" alt="UniDesk logo" width="120">
</p>

<h1 align="center">UniDesk</h1>

<p align="center">
  The all-in-one workspace for Sri Lankan university students.
</p>

<p align="center">
  <a href="https://github.com/kavindasandesh/UniDesk/actions/workflows/ci.yml">
    <img src="https://github.com/kavindasandesh/UniDesk/actions/workflows/ci.yml/badge.svg" alt="CI status">
  </a>
  <a href="https://github.com/kavindasandesh/UniDesk/actions/workflows/security.yml">
    <img src="https://github.com/kavindasandesh/UniDesk/actions/workflows/security.yml/badge.svg" alt="Security checks status">
  </a>
  <img src="https://img.shields.io/badge/node-22.x-B8F01E?style=flat&labelColor=171920&color=B8F01E" alt="Node 22.x">
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#environment-variables">Environment variables</a> ·
  <a href="#scripts">Scripts</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#deployment">Deployment</a> ·
  <a href="#security">Security</a> ·
  <a href="#branching-and-contributing">Contributing</a> ·
  <a href="#licence">Licence</a>
</p>

---

## About

UniDesk is a pre-launch monorepo platform built for university students in Sri Lanka. It brings together internship and graduate vacancy discovery, group project collaboration, campus events, lab-gear and study resource sharing, university news, GPA calculation, chess, and client-side PDF tools in a single workspace. Both the student application and the separate admin application are currently in pre-launch development and are not yet live in production.

## Features

### Student web (`apps/web`)

| Feature | Description |
|---|---|
| Landing & public pages | Overview (`/`, `/about`, `/privacy`, `/terms`), Sri Lankan university directory (`/universities`), and offline fallback (`/offline`). |
| Authentication | University ID or email login, sign-up, email verification, and password reset (`/login`, `/signup`, `/verify`, `/check-email`, `/forgot-password`, `/reset-password`). |
| Dashboard | Personalised summary of saved vacancies, application status, upcoming deadlines, and quick actions (`/dashboard`). |
| Career Hub | Browse, search, and filter admin-published internships and graduate roles, save listings, and track applications (`/career-hub`, `/career-hub/[id]`). |
| Projects | Create or join group projects via 30-day join codes, manage Kanban tasks, budgets/expenses, milestones, and 7-day mentor/lecturer invites (`/projects`, `/projects/invite`). |
| Uni Events | Browse and filter campus events, book tickets with atomic seat limits, share public event links, and view tickets (`/events`, `/events/[id]`, `/e/[id]`). |
| Marketplace & Resources | List and browse lab gear and study resources by condition, and manage borrow requests (`/resources`). |
| Uni News | Campus news, community updates, and educational posts with likes, comments, bookmarks, and submissions (`/news`). |
| GPA Tracker | Semester GPA and classification calculator across grading scales, plus public calculator (`/gpa`, `/gpa-calculator`). |
| Scan & PDF Studio | Client-side PDF merge, split, rotate, compress, watermark, image conversion, and camera document scanner (`/studio`, `/pdf-tools`). |
| Chess | Local Pass & Play, practice bot, time controls, and real-time online matches via Pusher Channels (`/play`). |
| Saved Links *(extra)* | Extra feature not in the original reference set: save, categorise, tag, and filter personal study links (`/links`). |
| Account | Profile setup and editing, password changes, JSON data export, and confirmed account deletion (`/account`). |

### Admin web (`apps/admin`)

| Feature | Description |
|---|---|
| Admin authentication | Two-step email/password and TOTP login, rate limiting, and invite acceptance (`/login`, `/invite`). |
| Overview dashboard | Live vacancy, application, report, and user metrics (`/admin`). |
| Vacancy management | Create, edit, preview, publish, close, and hide vacancies, plus R2 logo uploads (`/admin/vacancies`, `/admin/vacancies/new`, `/admin/vacancies/[id]`). |
| Moderation reports | Review, dismiss, or act on student-submitted content reports (`/admin/reports`). |
| Student user management | Search students by university ID or email, suspend/unsuspend, unlock, and send password resets (`/admin/users`). |
| Admin management | `super_admin`-only admin invites, session revocation, and admin removal (`/admin/admins`). |
| Platform settings | `super_admin`-only maintenance mode, banner, and feature toggles (`/admin/settings`). |
| Audit log | Append-only action history with filtering and `super_admin` CSV export (`/admin/audit`). |
| Admin account security | Password updates, TOTP reset, recovery codes, and active session management (`/admin/account`). |

## Tech stack

| Area | Tool | Purpose |
|---|---|---|
| Framework | Next.js `16.5.1` (App Router, TypeScript `^5`) | Full-stack React applications for student and admin portals |
| UI library | React `19.3.1` | Component rendering and client interactivity |
| Styling | Tailwind CSS `4.3.3` | Utility-first styling with CSS design tokens |
| Database & ORM | PostgreSQL + Drizzle ORM `^0.45.4` | Relational persistence and typed SQL queries |
| Migrations | Drizzle Kit `^0.31.11` | Schema diffing and SQL migration runner |
| Validation | Zod `^4.6.7` + React Hook Form `^7.93.0` | Server-side and client-side schema validation |
| Authentication | Auth.js (`next-auth` `5.0.0-beta.32`) | Student sessions and credentials flow |
| Password hashing | `@node-rs/argon2` `^2.2.2` | Argon2id password hashing |
| Storage | Cloudflare R2 (`@aws-sdk/client-s3` `^3.1188.0`) | Vacancy logo and file object storage |
| Email | Resend `^6.43.1` | Verification, password reset, and deadline reminder emails |
| Realtime | Pusher Channels (`pusher` `^5.3.4`, `pusher-js` `^8.6.0`) | Online chess move synchronization |
| PDF & media | `pdf-lib` `^1.17.1`, `pdfjs-dist` `4.10.38`, `jszip` `^3.10.2` | Client-side PDF processing and archive export |
| Testing | Vitest `^5.1.2`, Playwright `^1.65.2`, `@axe-core/playwright` `^4.14.1` | Unit, Postgres integration, E2E, and WCAG 2.2 AA audits |

## Architecture

UniDesk runs two separate Next.js applications (`apps/web` for students and `apps/admin` for administrators) that share a single PostgreSQL database through `packages/db`. Shared Zod schemas live in `packages/validation` and shared UI/design primitives live in `packages/ui`.

```text
+--------------------+          +--------------------+
|   apps/web (3000)  |          |  apps/admin (3001) |
|  Student Platform  |          |    Admin Portal    |
+---------+----------+          +---------+----------+
          |                               |
          +---------------+---------------+
                          |
       +------------------+------------------+
       |                  |                  |
       v                  v                  v
+-------------+   +---------------+   +--------------+
| packages/ui |   | packages/db   |   | packages/    |
|             |   | (Drizzle ORM) |   | validation   |
+-------------+   +-------+-------+   +--------------+
                          |
                          v
                  +---------------+
                  |  PostgreSQL   |
                  +---------------+
```

## Repository structure

```text
UniDesk/
├── .github/        # CI and security GitHub Actions workflows
├── apps/
│   ├── admin/      # Separate Next.js admin application
│   └── web/        # Student-facing Next.js application
├── docs/           # Design system, UX patterns, admin, and audit docs
├── drizzle/        # Sequential PostgreSQL migration files and journal
├── packages/
│   ├── db/         # Shared Drizzle schema and database client
│   ├── ui/         # Shared UI components and design primitives
│   └── validation/ # Shared Zod schemas and university ID helpers
└── scripts/        # Secret scanning, super-admin bootstrap, and audit seed scripts
```

## Getting started

### Prerequisites

- Node.js `22` (pinned in [`.nvmrc`](.nvmrc) and `apps/web/package.json` `engines.node`)
- pnpm `12.28.0` (pinned in `package.json` `packageManager`; `corepack enable`)
- Docker Desktop (for local PostgreSQL)

### 1. Clone and install

```bash
git clone https://github.com/kavindasandesh/UniDesk.git
cd UniDesk
pnpm install
```

### 2. Start PostgreSQL

```bash
docker compose up -d
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in values for the required variable names (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Generate an Auth.js secret for `AUTH_SECRET`:

```bash
pnpm dlx auth secret
```

### 4. Apply database migrations

```bash
pnpm db:migrate
```

### 5. Start the applications

Run the student app on port `3000`:

```bash
pnpm dev
```

Run the admin app on a separate port (`3001`, matching `ADMIN_APP_URL` in `.env.example`):

```bash
pnpm --filter @unidesk/admin exec next dev --port 3001
```

## Environment variables

> **Note:** Variables prefixed with `NEXT_PUBLIC_` are embedded in the browser bundle and visible to clients. Every other variable is server-side only.

| Name | Required | Secret | Used by | Description |
|---|---|---|---|---|
| `DATABASE_URL` | Yes | Yes | Both | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Yes | Web | Secret key for signing Auth.js sessions |
| `AUTH_URL` | Yes | No | Both | Canonical base URL of the student app |
| `ADMIN_ENCRYPTION_KEY` | Yes | Yes | Admin | Base64-encoded 32-byte key for AES-256-GCM TOTP encryption |
| `ADMIN_APP_URL` | Yes | No | Admin | Canonical base URL of the admin app |
| `R2_ACCOUNT_ID` | No | No | Both | Cloudflare R2 account identifier |
| `R2_ACCESS_KEY_ID` | No | Yes | Both | Cloudflare R2 access key ID |
| `R2_SECRET_ACCESS_KEY` | No | Yes | Both | Cloudflare R2 secret access key |
| `R2_BUCKET` | No | No | Both | Cloudflare R2 bucket name |
| `RESEND_API_KEY` | No | Yes | Both | Resend API key for transactional email |
| `EMAIL_FROM` | No | No | Both | Verified sender email address |
| `CRON_SECRET` | No | Yes | Web | Bearer secret protecting `/api/cron` |
| `NEXT_PUBLIC_PUSHER_KEY` | No | No | Web | Public Pusher Channels app key for online chess |
| `NEXT_PUBLIC_PUSHER_CLUSTER` | No | No | Web | Public Pusher Channels cluster region |
| `PUSHER_APP_ID` | No | No | Web | Pusher Channels application ID |
| `PUSHER_SECRET` | No | Yes | Web | Pusher Channels server secret |

## Scripts

### Root scripts (`package.json`)

| Script | Purpose |
|---|---|
| `pnpm dev` | Start `@unidesk/web` in development mode |
| `pnpm dev:admin` | Start `@unidesk/admin` in development mode |
| `pnpm build` | Build `@unidesk/web` for production |
| `pnpm build:admin` | Build `@unidesk/admin` for production |
| `pnpm lint` | Run ESLint on `@unidesk/web` |
| `pnpm lint:admin` | Run ESLint on `@unidesk/admin` |
| `pnpm test` | Run Vitest unit/integration tests for `@unidesk/web` |
| `pnpm test:admin` | Run Vitest unit/integration tests for `@unidesk/admin` |
| `pnpm test:e2e` | Run Playwright E2E suite for `@unidesk/web` |
| `pnpm test:a11y` | Run Playwright `@a11y` tests for `@unidesk/web` |
| `pnpm check:secrets` | Scan `.next/static` for leaked server secret names |
| `pnpm db:generate` | Generate a new Drizzle SQL migration |
| `pnpm db:migrate` | Apply pending Drizzle migrations |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm create-super-admin` | Interactive CLI to bootstrap the first `super_admin` |
| `pnpm start:prod` | Run migrations and start `@unidesk/web` |

### App-specific scripts

| App | Script | Purpose |
|---|---|---|
| `@unidesk/web` | `build:cf` / `deploy:cf` | Build or deploy student app for Cloudflare Workers |
| `@unidesk/admin` | `build:cf` / `deploy:cf` | Build or deploy admin app for Cloudflare Workers |
| `@unidesk/admin` | `test:e2e` | Run Playwright E2E suite for `@unidesk/admin` |

## Testing

- **Unit tests (Vitest):** Run without external services via `pnpm test` and `pnpm test:admin`.
- **PostgreSQL integration tests:** Start Docker Postgres (`docker compose up -d`), apply migrations (`pnpm db:migrate`), and run with `RUN_DB_TESTS=1`:

```bash
RUN_DB_TESTS=1 pnpm test
RUN_DB_TESTS=1 pnpm test:admin
```

- **End-to-end & accessibility (Playwright + axe):** Run `pnpm test:e2e`, `pnpm test:a11y`, and `pnpm --filter @unidesk/admin test:e2e`.

## Database

Schema definitions live in `packages/db/src/db/schema.ts` and SQL migrations live in `drizzle/`. Generate new additive migrations with `pnpm db:generate` and apply them with `pnpm db:migrate`. Never edit a migration file that has already been applied.

## Security

- Passwords are hashed with Argon2id (`@node-rs/argon2`).
- Admin authentication requires password + TOTP (`ADMIN_ENCRYPTION_KEY` AES-256-GCM encrypted secrets) and stores only hashed session tokens in PostgreSQL (`ud_admin_session`).
- Admin actions write to an append-only `audit_logs` table protected by a PostgreSQL `UPDATE`/`DELETE` trigger.
- Both apps enforce `Content-Security-Policy` (`frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Cache-Control: no-store` on admin responses.
- CI runs `pnpm check:secrets`, `pnpm audit --prod --audit-level=high`, Gitleaks, and Semgrep (`.github/workflows/security.yml`).

Please report security issues privately through [GitHub Private Vulnerability Reporting](https://github.com/kavindasandesh/UniDesk/security/advisories/new). Do not open a public issue.

## Deployment

Planned hosting targets:
- **Testing:** Cloudflare Workers via `@opennextjs/cloudflare` (`build:cf` / `deploy:cf`).
- **Production:** cPanel with Node.js and PostgreSQL.

Full production deployment instructions will be added before launch. For admin operational notes, see [docs/admin/ADMIN.md](docs/admin/ADMIN.md).

## Branching and contributing

`main` is protected. Create a branch prefixed with `feat/`, `fix/`, `chore/`, or `docs/`, commit with Conventional Commits, and open a pull request into `main`. Read [AGENTS.md](AGENTS.md) and [docs/design/DESIGN.md](docs/design/DESIGN.md) before making changes.

## Licence

Copyright (c) 2026 Kavinda Sandesh. All rights reserved. This repository is proprietary and not licensed for reuse; see [LICENSE](LICENSE) for full terms. Use of the hosted service is governed by its Terms of Service, once published.

## Contact

- Project maintainer: [Kavinda Sandesh on GitHub](https://github.com/kavindasandesh)
- Bug reports and feature tracking: [GitHub Issues](https://github.com/kavindasandesh/UniDesk/issues)
