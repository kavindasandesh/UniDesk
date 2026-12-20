import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";
import { Pool } from "pg";

const ADMIN_URL = process.env.ADMIN_URL ?? "http://localhost:3001";
const DB_URL =
  process.env.DATABASE_URL ??
  "postgresql://unidesk:unidesk_dev@localhost:5432/unidesk";
const SUPER_ADMIN_ID = "00000000-0000-4000-8000-00000000a010";

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function seedAdminCookie(context: BrowserContext, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const pool = new Pool({ connectionString: DB_URL });
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000);
  await pool.query(
    `INSERT INTO admin_sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, sha256(token), expiresAt],
  );
  await pool.end();
  await context.addCookies([
    {
      name: "ud_admin_session",
      value: token,
      domain: new URL(ADMIN_URL).hostname,
      path: "/",
      httpOnly: true,
      sameSite: "Strict",
    },
  ]);
}

test("/admin/vacancies/new has labelled file input and zero serious/critical axe violations at 375px and 1280px", async ({
  page,
  context,
}) => {
  await seedAdminCookie(context, SUPER_ADMIN_ID);

  for (const vp of [
    { width: 375, height: 812 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(vp);
    const res = await page.goto(`${ADMIN_URL}/admin/vacancies/new`);
    expect(res?.status()).toBe(200);
    await expect(
      page.getByLabel("Vacancy logo (PNG, JPG, or WebP, max 1 MB)"),
    ).toBeVisible();

    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    const bad = axe.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(bad, `Axe on /admin/vacancies/new (${vp.width}px)`).toEqual([]);
  }
});
