import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";

const E2E_AUTH_SECRET =
  process.env.AUTH_SECRET ?? "playwright-test-only-auth-secret-32chars";

const PUBLIC_PAGES = ["/", "/about", "/privacy", "/terms", "/universities", "/login", "/signup"];
const SIGNED_IN_PAGES = ["/dashboard", "/gpa", "/play", "/studio", "/events", "/projects", "/resources", "/news"];
const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
];

test.describe("Frontend complete UX, security headers & accessibility", () => {
  test("public pages include security headers and pass axe at 375px and 1280px", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    for (const route of PUBLIC_PAGES) {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize(vp);
        const res = await page.goto(route);
        expect(res?.status()).toBe(200);
        const headers = res?.headers() ?? {};
        expect(headers["x-content-type-options"]).toBe("nosniff");
        expect(headers["content-security-policy"]).toBeTruthy();

        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        const seriousOrCritical = axe.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(seriousOrCritical, `Axe violations on ${route} (${vp.width}px)`).toEqual([]);
      }
    }
  });

  test("signed-in pages pass axe, reduced motion, and security headers", async ({ page, context }) => {
    const cookieName = "authjs.session-token";
    const token = await encode({
      token: {
        sub: "00000000-0000-4000-8000-000000000001",
        name: "Kavinda Perera",
        email: "kavinda@uom.lk",
        universityId: "EN121385",
        role: "student",
        tokenVersion: 0,
      },
      secret: E2E_AUTH_SECRET,
      salt: cookieName,
    });

    await context.addCookies([
      {
        name: cookieName,
        value: token,
        domain: "127.0.0.1",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const route of SIGNED_IN_PAGES) {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize(vp);
        const res = await page.goto(route);
        expect(res?.status()).toBe(200);
        const headers = res?.headers() ?? {};
        expect(headers["x-content-type-options"]).toBe("nosniff");
        expect(headers["content-security-policy"]).toBeTruthy();

        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        const seriousOrCritical = axe.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(seriousOrCritical, `Axe violations on ${route} (${vp.width}px)`).toEqual([]);
      }
    }
  });
});
