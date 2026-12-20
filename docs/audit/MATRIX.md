# UniDesk Full Local End-to-End Audit Matrix

**Date:** 2026-12-20  
**Scope:** `apps/web` (`http://localhost:3000`) & `apps/admin` (`http://localhost:3001`) against local Docker Postgres (`unidesk-db-1`, migrations `0000`–`0013`)  
**Seeded Test Accounts & Entities (`scripts/audit-seed.ts`):**
- `verifiedStudent`: `00000000-0000-4000-8000-00000000a001` (`AUD1001`)
- `unverifiedStudent`: `00000000-0000-4000-8000-00000000a002` (`AUD1002`)
- `suspendedStudent`: `00000000-0000-4000-8000-00000000a003` (`AUD1003`, `locked_until=2999-01-01T00:00:00.000Z`)
- `superAdmin`: `00000000-0000-4000-8000-00000000a010` (`AUDADMIN1`)
- `admin`: `00000000-0000-4000-8000-00000000a011` (`AUDADMIN2`)

---

## Summary

| Status | Count | Percentage |
|---|---:|---:|
| **Pass** | 23 | 95.8% |
| **Fail** | 1 | 4.2% |
| **Blocked** | 0 | 0.0% |
| **Not run** | 0 | 0.0% |
| **Total** | **24** | **100.0%** |

---

## 1. Student Web (`apps/web`)

| App | Area | Route or Action | Who Can Use | Test Case | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| web | Public | `/`, `/about`, `/privacy`, `/terms`, `/universities`, `/gpa-calculator`, `/pdf-tools`, `/e/[id]`, `/offline` | Public | GET 200, security headers (`nosniff`, CSP `frame-ancestors`, `X-Frame-Options: DENY`), `axe` WCAG 2.2 AA at `375x812` and `1280x800` | HTTP 200, all headers present, 0 serious/critical `axe` violations | HTTP 200 on all 9 routes, headers present, 0 serious/critical violations | **Pass** | `student-and-cross-app.spec.ts` #1 |
| web | Public | `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest` | Public | GET 200; sitemap public-only; robots disallows signed-in routes; manifest valid with maskable icons | HTTP 200 and valid metadata | HTTP 200; `seo.test.ts` (2/2) & `pwa.test.ts` (3/3) pass | **Pass** | `student-and-cross-app.spec.ts` #1, `seo.test.ts`, `pwa.test.ts` |
| web | Auth | Sign up, verify email, forgot/reset password, check-email, log in (`AUD1001`, `aud1001`, email), unverified/suspended refusal, lockout | Public / Student | Valid/invalid input, token expiry/reuse, case-insensitive university ID, unverified & suspended refusal, 5-failure lockout | Unverified & suspended refused; verified logs in; expired/reused tokens rejected | All verified in E2E (`aud1001` login, `aud1002` refused, `aud1003` refused) and Vitest (`backend-auth.test.ts` 4/4, `auth-validation.test.ts` 10/10, `auth-forms.test.tsx` 5/5) | **Pass** | `student-and-cross-app.spec.ts` #2, `backend-auth.test.ts` |
| web | Profile & Account | `/account`, profile edit, change password, export JSON, delete account (`DELETE`), clear saved links | Student | Change password increments `tokenVersion`; wrong password / wrong `DELETE` rejected; cascade delete | Password change & account deletion enforce checks and clean personal data | Verified in `account.test.ts` (2/2), `student-features.db.test.ts` (Account deletion), and `/account` rendered HTTP 200 with 0 axe violations | **Pass** | `account.test.ts`, `student-features.db.test.ts`, `student-and-cross-app.spec.ts` #3 |
| web | Dashboard | `/dashboard` | Student | Renders greeting, saved vacancies, application summary, deadlines, quick actions; 0 axe violations | HTTP 200, 0 serious/critical `axe` violations | HTTP 200, 0 serious/critical `axe` violations at 375px & 1280px | **Pass** | `student-and-cross-app.spec.ts` #3 |
| web | Career Hub | `/career-hub`, `/career-hub/[id]` | Student | Published vacancies visible, draft hidden, search SQLi safe, detail/save/track | Only published shown; `' OR 1=1 --` does not leak draft | Published shown, draft hidden, SQLi payload safe; `backend-vacancies.test.ts` (3/3), `backend-applications.test.ts` (3/3) pass | **Pass** | `student-and-cross-app.spec.ts` #3, #6 |
| web | Projects | `/projects` | Student | Route renders cleanly (`axe` 0 violations); member-only access, 30-day join code expiry/regeneration, 7-day single-use mentor invite, read-only mentor restriction | Only members read; expired codes/invites rejected; read-only mentor blocked | Route HTTP 200 & 0 axe violations; DB rules verified in `student-features.db.test.ts` & `projects-gaps.test.ts` (3/3) | **Pass** | `student-and-cross-app.spec.ts` #3, `student-features.db.test.ts`, `projects-gaps.test.ts` |
| web | Events | `/events`, `/events/[id]` | Student | Route renders cleanly (`axe` 0 violations); concurrent booking race on last seat | Exactly 1 student succeeds; `seats_sold` never exceeds `seat_limit` | 2-context concurrent race test passed (exactly 1 booked, `seats_sold === 1`); `event-detail.test.tsx` (2/2) & `student-features.db.test.ts` pass | **Pass** | `student-and-cross-app.spec.ts` #3, #5 |
| web | Resources | `/resources` | Student | Route renders cleanly (`axe` 0 violations); condition filter, borrow accept/decline/withdraw, owner-only moderation | Non-owner cannot accept/decline; state transitions enforced | Route HTTP 200 & 0 axe violations; DB & unit tests pass in `student-features.db.test.ts` & `resources-news-gaps.test.ts` (3/3) | **Pass** | `student-and-cross-app.spec.ts` #3, `student-features.db.test.ts`, `resources-news-gaps.test.ts` |
| web | News | `/news` | Student | Route renders cleanly (`axe` 0 violations); create post with XSS payload (`<script>alert("xss")</script>`), 1 like per user, author-only delete | XSS escaped (no `dialog`), 1 like/user, non-author delete blocked | XSS did not execute; DB constraints pass in `student-features.db.test.ts` & `resources-news-gaps.test.ts` | **Pass** | `student-and-cross-app.spec.ts` #3, #6, `student-features.db.test.ts` |
| web | GPA | `/gpa` | Student | Renders GPA scales & classifications; `tools.test.ts` | Scales and classifications render accurately | `/gpa` HTTP 200, 0 axe violations, classification text visible | **Pass** | `student-and-cross-app.spec.ts` #3, #4, `tools.test.ts` |
| web | Play | `/play` | Student | Pass & Play board, time controls, online chess room/move/reconnect/timeout | Chess board interactive; server rejects illegal moves | Pass & Play board visible; online chess logic verified in `online-chess.test.ts` (4/4) | **Pass** | `student-and-cross-app.spec.ts` #3, #4, `online-chess.test.ts` |
| web | Studio | `/studio`, `/studio?tool=scan` | Student | `?tool=scan` opens camera scanner; merge 2 generated PDFs client-side | `Start Camera` visible; `2 pages merged` shown | Both verified in browser; `camera-scanner.test.ts` (3/3) passes | **Pass** | `student-and-cross-app.spec.ts` #3, #4, `camera-scanner.test.ts` |
| web | Saved Links | `/links` | Student | Quick-paste URL -> `+ Save Link` opens Save Link dialog -> `Save` persists link | Link appears in list | Verified `https://uom.lk` saved and rendered | **Pass** | `student-and-cross-app.spec.ts` #4 |
| web | Global UX | Search (`Ctrl+K`), Theme toggle | Student | `Ctrl+K` focuses `Search everything` (`Esc` closes); profile menu toggles `light`/`dark` `data-theme` | Searchbox focused on `Ctrl+K`; `data-theme` switches `light` <-> `dark` | Both verified in browser | **Pass** | `student-and-cross-app.spec.ts` #3 |

---

## 2. Admin Web (`apps/admin`)

| App | Area | Route or Action | Who Can Use | Test Case | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| admin | Security | Unauthenticated `/admin` | Public / Student | Request `/admin` without session or with student session cookie | HTTP 404 | HTTP 404 for both unauthenticated and student session | **Pass** | `admin-audit.spec.ts` #1, `student-and-cross-app.spec.ts` #6 |
| admin | Login | `/login` | Admin / Super Admin | GET 200 with `Cache-Control: no-store`, `X-Frame-Options: DENY`, `nosniff`, CSP `frame-ancestors 'none'`; wrong password returns generic error | Headers present; generic error on invalid login; lockout after 5 failures | Headers & wrong-password alert verified in browser; lockout & TOTP verified in `integration.db.test.ts` (3/3) & `totp.test.ts` (3/3) | **Pass** | `admin-audit.spec.ts` #1, #2, `integration.db.test.ts` |
| admin | Accessibility | `/admin`, `/admin/vacancies`, `/admin/reports`, `/admin/users`, `/admin/admins`, `/admin/settings`, `/admin/audit`, `/admin/account` | Super Admin | `axe` WCAG 2.2 AA at `375x812` and `1280x800` with `Cache-Control: no-store` | 0 serious/critical violations | 8 of 9 routes passed with 0 serious/critical violations | **Pass** | `admin-audit.spec.ts` #2 |
| admin | Accessibility | `/admin/vacancies/new` | Admin / Super Admin | `axe` WCAG 2.2 AA at `375x812` and `1280x800` | 0 serious/critical violations | **Critical `label` violation** on `input[type="file"]` (`accept="image/png,image/jpeg,image/webp"`) — missing `<label>` / `aria-label` | **Fail** | `admin-audit.spec.ts` #2 |
| admin | Role Gating & Security | Admin vs Super Admin API/Actions, Logo Upload, Audit CSV | Admin / Super Admin | Plain `admin` rejected from `super_admin` actions; non-PNG/JPG/WebP magic-byte upload rejected; CSV formula cells (`=`, `+`, `-`, `@`) prefixed | Plain `admin` gets 403/404; invalid magic bytes rejected; CSV escaped | All verified in `admin-audit.spec.ts` #3 and `security-unit.test.ts` (19/19) | **Pass** | `admin-audit.spec.ts` #3, `security-unit.test.ts` |
| admin | Audit Trigger | `audit_logs` Postgres trigger | System | Attempt `UPDATE` / `DELETE` on `audit_logs` | Postgres raises exception | Verified in `integration.db.test.ts` | **Pass** | `integration.db.test.ts` |

---

## 3. Cross-App Flows

| Flow | Description | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|
| Flow 2 & 4 | Admin draft vacancy hidden from student; published vacancy visible | Draft hidden; published visible on `/career-hub` | Verified on `/career-hub` | **Pass** | `student-and-cross-app.spec.ts` #6 |
| Flow 6 | Two students concurrently race for the last seat on `eventOneSeat` (`seat_limit = 1`) | Exactly 1 succeeds (`seats_sold = 1`) | 2 browser contexts raced; DB `event_tickets` count = 1, `seats_sold = 1` | **Pass** | `student-and-cross-app.spec.ts` #5 |
| Flow 7 | Admin toggles maintenance mode ON in `/admin/settings` -> student `/career-hub` shows maintenance -> toggle OFF -> normal | Student sees maintenance notice when ON, Career Hub when OFF | Verified end-to-end across `localhost:3001` and `localhost:3000` | **Pass** | `student-and-cross-app.spec.ts` #6 |

---

## 4. Fail & Not Run Rows

- **Fail — Admin Accessibility (`/admin/vacancies/new`):** `axe` reported a critical `label` violation on `<input type="file" accept="image/png,image/jpeg,image/webp">` at 375px and 1280px because the input lacked a `<label>` or `aria-label` (addressed separately in PR #35 on `fix/admin-file-label`).
- **Not run:** None (`0` rows).
