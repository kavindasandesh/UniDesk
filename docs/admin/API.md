# UniDesk Admin API & Server Actions Inventory

This document inventories every HTTP route handler and `"use server"` action in `apps/admin`.

## Security & Session Model

- **Origin:** Separate origin (`apps/admin`), using the `HttpOnly`, `SameSite=Lax` `ud_admin_session` cookie (SHA-256 token hash stored in `admin_sessions`).
- **Response headers:** All `/admin` and API responses enforce `Cache-Control: no-store`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Content-Security-Policy` with `frame-ancestors 'none'`.
- **Fail-closed gating:** Unauthenticated requests and student sessions receive `404` on admin routes and `/api/*` endpoints, or `{ ok: false, error: "Forbidden." }` on protected server actions.
- **Server actions:** Every `"use server"` export below is **not a public REST endpoint** — it is called exclusively from the Next.js admin UI via React Server Actions.

---

## 1. HTTP Route Handlers (`apps/admin/src/app/api/**`)

| Method | Path | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|---|
| `GET` | `/api/audit.csv` | Export filtered audit logs as CSV (with formula-prefix escaping) | `super_admin` | Optional query params: `actor`, `action`, `target`, `dateFrom` (`YYYY-MM-DD`), `dateTo` (`YYYY-MM-DD`) | `200` `text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="unidesk-audit-log.csv"`, `Cache-Control: no-store` | `404 Not Found` (no session, student session, or non-`super_admin`); `405` on non-`GET` | None (read-only) |
| `GET` | `/api/r2-preview` | Stream a vacancy logo from R2 for admin preview | `admin`, `super_admin` | Query param `key` matching `/^logos\/[0-9a-f-]+\.(png\|jpg\|webp)$/` | `200` image bytes (`image/png`, `image/jpeg`, or `image/webp`), `Cache-Control: private, no-store` | `404 Not Found` (no session, student session, invalid `key`, or missing object); `503` if R2 env vars missing; `405` on non-`GET` | None (read-only) |
| `POST` | `/api/vacancy-logo` | Validate (MIME + magic bytes, max 1 MB) and upload a vacancy logo to R2 | `admin`, `super_admin` | `multipart/form-data` with `file` (`PNG`, `JPG`, or `WebP`, `<= 1 MB`) + matching `Origin`/`Host` | `200` JSON `{ "objectKey": "logos/<uuid>.<ext>" }` | `404` JSON `{ "error": "Forbidden." }` (no session / student session); `403` (cross-origin); `400` (missing/oversized/invalid file); `503` (R2 unconfigured); `405` on non-`POST` | None |

### Route Handler Examples (Placeholders Only)

#### `GET /api/audit.csv`

Example request:
```http
GET /api/audit.csv?action=vacancy.publish&dateFrom=2026-01-01 HTTP/1.1
Host: admin.example.edu
Cookie: ud_admin_session=<session-token>
```

Example response:
```http
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="unidesk-audit-log.csv"
Cache-Control: no-store

"Timestamp","Actor","Action","Target Type","Target ID","Reason"
"2026-01-15T10:30:00.000Z","Example Admin","vacancy.publish","vacancy","00000000-0000-4000-8000-000000000001","Published after review"
```

#### `GET /api/r2-preview`

Example request:
```http
GET /api/r2-preview?key=logos/00000000-0000-4000-8000-000000000001.png HTTP/1.1
Host: admin.example.edu
Cookie: ud_admin_session=<session-token>
```

Example response:
```http
HTTP/1.1 200 OK
Content-Type: image/png
Cache-Control: private, no-store

<binary PNG image bytes>
```

#### `POST /api/vacancy-logo`

Example request:
```http
POST /api/vacancy-logo HTTP/1.1
Host: admin.example.edu
Origin: https://admin.example.edu
Cookie: ud_admin_session=<session-token>
Content-Type: multipart/form-data; boundary=----example

------example
Content-Disposition: form-data; name="file"; filename="company-logo.png"
Content-Type: image/png

<binary PNG bytes>
------example--
```

Example response:
```json
{
  "objectKey": "logos/00000000-0000-4000-8000-000000000002.png"
}
```

---

## 2. Server Actions (`"use server"` — Admin UI Only)

Every server action below is **not a public REST endpoint** and is invoked only from the `apps/admin` UI.

### Authentication & Session Actions (`src/lib/actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `beginAdminLogin` | Step 1 of admin login (email + password check, rate limit, issues pending TOTP token) | `public` (admin login page) | `FormData`: `email`, `password` | `{ ok: true, mode: "setup" \| "totp", otpauthUrl?, manualSecret? }` | `{ ok: false, error: "Email, password, or code is incorrect." }` | `admin.login.locked` (on lockout) |
| `confirmAdminTotp` | Step 2 of admin login (verifies TOTP or recovery code, creates `admin_sessions` row, sets `ud_admin_session` cookie) | `public` (pending TOTP cookie) | `FormData`: `code` (6-digit TOTP or recovery code) | `{ ok: true, recoveryCodes? }` | `{ ok: false, error: "Email, password, or code is incorrect." }` | `admin.login.locked` (on lockout) |
| `signOutAdmin` | Revokes current `admin_sessions` row, clears cookie, redirects to `/login` | `admin`, `super_admin` | None (reads `ud_admin_session`) | Redirects to `/login` | Redirects to `/login` | None |

### Account Security Actions (`src/lib/account-actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `changeAdminPassword` | Verifies current password and updates admin password hash (revoking other sessions) | `admin`, `super_admin` | `{ currentPassword, newPassword }` (min 12 chars) | `{ ok: true }` | `{ ok: false, error: "Forbidden." \| "Password must be 12 to 1024 characters." \| "Current password is incorrect." }` | `account.password_change` |
| `resetAdminTotp` | Verifies password + current TOTP, rotates encrypted TOTP secret and recovery codes | `admin`, `super_admin` | `{ password, code }` (6 digits) | `{ ok: true, otpauthUrl, manualSecret, recoveryCodes }` | `{ ok: false, error: "Forbidden." \| "Invalid password or code." }` | `account.totp_reset` |
| `signOutAllAdminSessions` | Revokes all active `admin_sessions` for current user and clears cookie | `admin`, `super_admin` | None | `{ ok: true }` | `{ ok: false, error: "Forbidden." }` | `account.signout_all` |

### Vacancy Management Actions (`src/lib/vacancy-actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `createAdminVacancy` | Creates a vacancy (draft or published) | `admin`, `super_admin` | `FormData` matching `adminVacancySchema` | `{ ok: true, id }` | `{ ok: false, error: string }` | `vacancy.create` |
| `updateAdminVacancy` | Updates an existing vacancy | `admin`, `super_admin` | `id` (UUID), `FormData` matching `adminVacancySchema` | `{ ok: true, id }` | `{ ok: false, error: string }` | `vacancy.update` |
| `changeAdminVacancyStatus` | Changes vacancy status (`draft`, `published`, `closed`, `hidden`); `hidden` requires password re-auth | `admin`, `super_admin` | `{ vacancyId, status, reason?, password? }` | `{ ok: true }` | `{ ok: false, error: "Forbidden." \| "Invalid status action." \| "Password confirmation is required." \| "Vacancy not found." }` | `vacancy.publish`, `vacancy.close`, `vacancy.hide`, or `vacancy.unhide` |

### Report Moderation Actions (`src/lib/report-actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `actOnReport` | Resolves a user report (`hide_vacancy`, `delete_vacancy`, or `dismiss`); hide/delete require password re-auth | `admin`, `super_admin` | `{ reportId, action, reason?, password? }` | `{ ok: true }` | `{ ok: false, error: string }` | `report.hide_vacancy`, `report.delete_vacancy`, `report.dismiss` |

### Student User Actions (`src/lib/user-actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `actOnUser` | Suspends, unsuspends, or triggers password-reset email for a student; suspend requires password re-auth | `admin`, `super_admin` | `{ userId, action, reason?, password? }` | `{ ok: true }` | `{ ok: false, error: string }` | `user.suspend`, `user.unsuspend`, `user.reset_password`, `user.reset_password.email_failed` |

### Admin & Invite Management Actions (`src/lib/admin-actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `inviteAdmin` | Creates a hashed single-use invite token and emails invite link | `super_admin` | `{ email, role }` | `{ ok: true, emailSent: boolean }` | `{ ok: false, error: string }` | `admin.invite`, `admin.invite.email_failed` |
| `acceptAdminInvite` | Validates invite token, creates admin account, and activates credentials | `public` (invite token) | `FormData`: `token`, `fullName`, `password` | `{ ok: true }` | `{ ok: false, error: string }` | `admin.invite.accepted` |
| `actOnAdmin` | Revokes sessions, removes admin, or changes role (`admin` ↔ `super_admin`); requires password re-auth | `super_admin` | `{ userId, action, role?, reason?, password? }` | `{ ok: true }` | `{ ok: false, error: string }` | `admin.revoke`, `admin.remove`, `admin.role_change` |

### Application Settings Actions (`src/lib/settings-actions.ts`)

| Action Name | Purpose | Who May Call | Required Inputs | Success Response | Error Responses | Audit Action |
|---|---|---|---|---|---|---|
| `updateSettings` | Updates `app_settings` (`site_name`, `support_email`, `allowed_domains`, `maintenance_mode`, `vacancy_auto_expire_days`) | `super_admin` | `{ siteName, supportEmail, allowedDomains, maintenanceMode, vacancyAutoExpireDays }` | `{ ok: true }` | `{ ok: false, error: "Forbidden." \| "Invalid settings input." }` | `settings.update` |
