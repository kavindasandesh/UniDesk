import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";

const E2E_AUTH_SECRET =
  process.env.AUTH_SECRET ?? "playwright-test-only-auth-secret-32chars";

const PUBLIC_PAGES = ["/", "/about", "/privacy", "/terms", "/universities", "/gpa-calculator", "/pdf-tools", "/login", "/signup"];
const SIGNED_IN_PAGES = ["/dashboard", "/gpa", "/play", "/studio", "/events", "/projects", "/resources", "/news", "/links", "/account"];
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

  test("sidebar navigation has zero dead links and New project modal creates a project", async ({ page, context }) => {
    const cookieName = "authjs.session-token";
    const token = await encode({
      token: {
        sub: "00000000-0000-4000-8000-000000000001",
        name: "E2E Student",
        email: "e2e-student@unidesk.test",
        universityId: "E2E-STUDENT-1",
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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");
    const navHrefs = await page.locator("aside nav a").evaluateAll((els) =>
      els.map((el) => el.getAttribute("href")).filter((h): h is string => Boolean(h)),
    );
    expect(navHrefs.length).toBeGreaterThan(5);
    for (const href of navHrefs) {
      const res = await page.goto(href);
      expect(res?.status(), `Nav link ${href}`).toBe(200);
    }

    await page.goto("/projects");
    await page.getByRole("button", { name: "+ New project" }).first().click();
    await expect(page.getByRole("dialog", { name: /New project/i })).toBeVisible();
    await page.getByLabel("Project name").fill("Autonomous Line Follower");
    await page.getByRole("button", { name: /Create project/i }).click();
    await expect(page.getByRole("heading", { name: "Autonomous Line Follower" })).toBeVisible();
  });
});
