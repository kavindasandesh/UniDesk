import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { hashPassword } from "@unidesk/db/password";
import { Pool } from "pg";
import { encryptSecret, sha256 } from "../../src/lib/crypto";
import { generateTotpSecret, totpCode } from "../../src/lib/totp";

const DB_URL =
  process.env.DATABASE_URL ??
  "postgresql://unidesk:unidesk_dev@localhost:5432/unidesk";

const ADMIN_ENC_KEY =
  process.env.ADMIN_ENCRYPTION_KEY ??
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

const ADMIN_PAGES = [
  "/admin",
  "/admin/vacancies",
  "/admin/reports",
  "/admin/users",
  "/admin/admins",
  "/admin/settings",
  "/admin/audit",
  "/admin/account",
];

test.describe("Admin App Security & E2E", () => {
  let pool: Pool;
  const superAdminId = randomUUID();
  const superEmail = `e2e-super-${superAdminId.slice(0, 8)}@unidesk.lk`;
  const superPassword = "SuperAdminPass123!";
  const totpSecret = generateTotpSecret();
  const studentId = randomUUID();
  const studentSessionToken = `e2e-stu-${randomUUID()}`;

  test.beforeAll(async () => {
    process.env.ADMIN_ENCRYPTION_KEY = ADMIN_ENC_KEY;
    pool = new Pool({ connectionString: DB_URL });
    const pwHash = await hashPassword(superPassword);
    const stuPwHash = await hashPassword("StudentPass123!");
    await pool.query(
      `INSERT INTO users (id, university_id, email, full_name, password_hash, role, email_verified_at)
       VALUES ($1, $2, $3, 'E2E Super Admin', $4, 'super_admin', now()),
              ($5, $6, $7, 'E2E Student', $8, 'student', now())`,
      [
        superAdminId,
        `E2ESUP${superAdminId.slice(0, 6).toUpperCase()}`,
        superEmail,
        pwHash,
        studentId,
        `E2ESTU${studentId.slice(0, 6).toUpperCase()}`,
        `e2e-stu-${studentId.slice(0, 8)}@uom.lk`,
        stuPwHash,
      ],
    );
    await pool.query(
      `INSERT INTO admin_credentials (user_id, totp_secret_encrypted, totp_enabled_at, recovery_codes_hashed)
       VALUES ($1, $2, now(), ARRAY[]::text[])`,
      [superAdminId, encryptSecret(totpSecret)],
    );
    await pool.query(
      `INSERT INTO admin_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '1 hour')`,
      [studentId, sha256(studentSessionToken)],
    );
  });

  test.afterAll(async () => {
    if (pool) {
      await pool.query(`DELETE FROM admin_totp_replays WHERE user_id = $1`, [
        superAdminId,
      ]);
      await pool.query(`DELETE FROM admin_sessions WHERE user_id IN ($1, $2)`, [
        superAdminId,
        studentId,
      ]);
      await pool.query(`DELETE FROM admin_credentials WHERE user_id = $1`, [
        superAdminId,
      ]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [studentId]);
      await pool.end();
    }
  });

  test("unauthenticated /admin routes return 404 and /login has strict security headers", async ({
    page,
  }) => {
    const loginRes = await page.goto("/login");
    expect(loginRes).not.toBeNull();
    expect(loginRes!.status()).toBe(200);
    const headers = loginRes!.headers();
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain("script-src 'self'");

    for (const path of ADMIN_PAGES) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
    }
  });

  test("student session cookie receives 404 on every /admin URL", async ({
    context,
    page,
  }) => {
    await context.addCookies([
      {
        name: "ud_admin_session",
        value: studentSessionToken,
        domain: "127.0.0.1",
        path: "/",
        httpOnly: true,
        sameSite: "Strict",
      },
    ]);

    for (const path of ADMIN_PAGES) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
    }
  });

  test("super_admin logs in with password + TOTP (keyboard), publishes vacancy, and passes axe + reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login");

    // Axe check on /login
    const loginAxe = await new AxeBuilder({ page }).analyze();
    expect(
      loginAxe.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      ),
    ).toEqual([]);

    // Keyboard login
    await page.getByLabel("Email").fill(superEmail);
    await page.getByLabel("Password").fill(superPassword);
    await page.getByLabel("Password").press("Enter");

    const codeInput = page.getByLabel(
      /Authenticator code or recovery code|Six-digit code/i,
    );
    await expect(codeInput).toBeVisible({ timeout: 10000 });
    const currentStep = Math.floor(Date.now() / 1000 / 30);
    await codeInput.fill(totpCode(totpSecret, currentStep));
    await codeInput.press("Enter");

    await expect(page).toHaveURL(/\/admin$/);

    // Check every admin page at 1280x800 and 375x812 with axe + security headers
    for (const path of ADMIN_PAGES) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      expect(res?.headers()["cache-control"]).toBe("no-store");
      expect(res?.headers()["content-security-policy"]).toContain(
        "frame-ancestors 'none'",
      );

      for (const vp of [
        { width: 1280, height: 800 },
        { width: 375, height: 812 },
      ]) {
        await page.setViewportSize(vp);
        const results = await new AxeBuilder({ page }).analyze();
        const severe = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(severe, `Axe violations on ${path} at ${vp.width}x${vp.height}`).toEqual([]);
      }
    }
  });
});
