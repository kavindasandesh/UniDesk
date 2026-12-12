# UniDesk Admin

## Routes

- `/login` - password and TOTP authentication
- `/invite?token=...` - accept a one-time admin invitation
- `/admin` - dashboard
- `/admin/vacancies` - vacancy list, filters, create and edit
- `/admin/reports` - oldest-first open report queue
- `/admin/users` - student search and moderation
- `/admin/admins` - super-admin-only admin directory and invites
- `/admin/settings` - super-admin-only application settings
- `/admin/audit` - cursor-paginated audit log
- `/admin/account` - password, TOTP, recovery codes and sessions

## Roles

- `admin`: manages vacancies, reports, users and account settings.
- `super_admin`: includes all admin permissions plus admin management and application settings.

Every `/admin` route must reject an unauthenticated or non-admin session with 404.

## Audit actions

- `admin.invite`
- `admin.invite.accepted`
- `admin.invite.email_failed`
- `admin.revoke`
- `admin.remove`
- `admin.role_change`
- `admin.login.locked`
- `account.password_change`
- `account.totp_reset`
- `account.signout_all`
- `vacancy.create`
- `vacancy.update`
- `vacancy.publish`
- `vacancy.close`
- `vacancy.hide`
- `report.dismiss`
- `report.hide_vacancy`
- `report.delete_vacancy`
- `user.suspend`
- `user.unsuspend`
- `user.unlock`
- `user.reset_password`
- `user.reset_password.email_failed`
- `settings.update`

## Security

- Sessions use the `ud_admin_session` cookie.
- TOTP secrets are AES-256-GCM encrypted with `ADMIN_ENCRYPTION_KEY`.
- Passwords use Argon2id; bootstrap password input is hidden.
- Recovery codes and session tokens are stored only as hashes; recovery codes are single-use.
- Failed password and TOTP attempts share per-account and per-IP rate limits.
- Audit IP addresses are hashed before storage.
- Admin invitations require `RESEND_API_KEY`, `EMAIL_FROM`, and `ADMIN_APP_URL`.
- Password-reset emails require `RESEND_API_KEY`, `EMAIL_FROM`, and `AUTH_URL`.
- Destructive report and admin actions require password re-authentication.
- Audit records are append-only at the database trigger level.
