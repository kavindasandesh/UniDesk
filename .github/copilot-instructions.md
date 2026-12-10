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

## Do not
- Do not add Vercel-only features (Vercel Blob, Vercel Cron). Production runs on cPanel.
- Do not add practice interviews, project stories, or company posting. They are out of scope for launch.
- Do not store files in the database. Use R2.
