# UniDesk agent rules

## Stack
- Next.js (App Router, TypeScript, strict mode), PostgreSQL, Drizzle ORM
- Auth.js (Credentials), @node-rs/argon2, Zod, React Hook Form
- Cloudflare R2 for files, Resend for email, Tailwind CSS

## Working rules
- Work on one task per branch. Never commit to main.
- Before coding, read this file and the step described in the task.
- Keep changes inside the step's scope. Don't refactor unrelated code.
- Never hardcode secrets. Read them from process.env and add the name to .env.example.
- Validate all input with Zod on the server, even if the client also validates.
- Every server action checks the user's session and role first.
- Database changes go through Drizzle migrations. Never edit an applied migration.
- Use mock data only in Step 1 and Step 2. Remove it in Step 3.
- Show the list of changed files and run `pnpm lint` and `pnpm build` before committing.
- Commit messages use Conventional Commits.

## Admin application rules
- Admin uses the separate `apps/admin` Next.js origin and the `ud_admin_session` cookie.
- Admin sessions use only the hash of the session token in PostgreSQL.
- Every `/admin` page and server action checks the admin session and role again.
- Destructive actions require password re-authentication and an audit entry in the same transaction.
- TOTP secrets use AES-256-GCM with `ADMIN_ENCRYPTION_KEY`; never return or log secrets.
- Admin audit logs are append-only and must not be updated or deleted.
- `super_admin` is required for admin management, application settings and audit CSV export.

## Do not
- Do not add Vercel-only features (Vercel Blob, Vercel Cron). Production runs on cPanel.
- Do not add practice interviews, project stories, or company posting. They are out of scope for launch.
- Do not store files in the database. Use R2.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
