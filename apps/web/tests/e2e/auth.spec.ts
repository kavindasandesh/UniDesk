import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "375x812", width: 375, height: 812 },
  { name: "1280x800", width: 1280, height: 800 },
] as const;

const AUTH_ROUTES = [
  { slug: "login", path: "/login" },
  { slug: "signup", path: "/signup" },
] as const;

for (const route of AUTH_ROUTES) {
  for (const vp of VIEWPORTS) {
    test(`@a11y ${route.path} at ${vp.name} passes axe serious/critical & color-contrast`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto(route.path);

      const initialScan = await new AxeBuilder({ page }).analyze();
      expect(
        initialScan.violations.filter((v) => v.id === "color-contrast"),
      ).toEqual([]);
      expect(
        initialScan.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        ),
      ).toEqual([]);

      await page.locator('button[type="submit"]').click();
      await expect(
        page.locator('[aria-invalid="true"]').first(),
      ).toBeVisible();

      const errorScan = await new AxeBuilder({ page }).analyze();
      expect(
        errorScan.violations.filter((v) => v.id === "color-contrast"),
      ).toEqual([]);
      expect(
        errorScan.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        ),
      ).toEqual([]);
    });

    test(`@a11y ${route.path} at ${vp.name} tab order matches visual order and shows focus rings`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto(route.path);

      const focusableCount = await page
        .locator(
          'a[href]:visible, button:not([disabled]):visible, input:not([disabled]):visible, select:not([disabled]):visible, textarea:not([disabled]):visible',
        )
        .count();

      expect(focusableCount).toBeGreaterThanOrEqual(4);

      const positions: Array<{ x: number; y: number; tag: string }> = [];

      for (let i = 0; i < focusableCount; i++) {
        await page.keyboard.press("Tab");

        await expect
          .poll(() =>
            page.evaluate(
              () =>
                window.getComputedStyle(document.activeElement as Element)
                  .outlineColor,
            ),
          )
          .toBe("rgb(184, 240, 30)");

        const focusInfo = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) {
            return null;
          }
          const rect = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          return {
            tag: el.tagName,
            x: Math.round(rect.left + window.scrollX),
            y: Math.round(rect.top + window.scrollY),
            outlineStyle: style.outlineStyle,
            outlineWidth: parseFloat(style.outlineWidth || "0"),
            outlineColor: style.outlineColor,
          };
        });

        expect(focusInfo).not.toBeNull();
        if (focusInfo) {
          expect(focusInfo.outlineStyle).toBe("solid");
          expect(focusInfo.outlineWidth).toBeGreaterThanOrEqual(2);
          expect(focusInfo.outlineColor).toBe("rgb(184, 240, 30)");
          positions.push({
            x: focusInfo.x,
            y: focusInfo.y,
            tag: focusInfo.tag,
          });
        }
      }

      for (let i = 1; i < positions.length; i++) {
        const prev = positions[i - 1]!;
        const curr = positions[i]!;
        const sameRow = Math.abs(curr.y - prev.y) <= 10;
        const movedToRightColumn = curr.x > prev.x + 120;

        if (sameRow) {
          expect(curr.x).toBeGreaterThanOrEqual(prev.x);
        } else if (!movedToRightColumn) {
          expect(curr.y).toBeGreaterThanOrEqual(prev.y - 10);
        }
      }
    });

    test(`reduced motion disables animations while rendering complete layout for ${route.path} at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto(route.path);

      const panelMetrics = await page.evaluate(() => {
        const panel = document.querySelector(".auth-panel-enter");
        if (!panel) return null;
        const style = window.getComputedStyle(panel);
        return {
          animationName: style.animationName,
          opacity: style.opacity,
        };
      });

      expect(panelMetrics).toEqual({
        animationName: "none",
        opacity: "1",
      });
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test(`visual baseline for ${route.path} at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto(route.path, { waitUntil: "networkidle" });

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
      }));
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
      if (route.path === "/signup") {
        await expect(
          page.getByRole("radiogroup", { name: /I am signing up as/i }),
        ).toBeVisible();
      }
      if (vp.name === "1280x800") {
        expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight);
      }
    });
  }
}

test("unauthenticated access to /dashboard redirects to /login", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
});

test("forgot-password and reset-password render validation and missing-token states", async ({
  page,
}) => {
  await page.goto("/forgot-password");
  await expect(
    page.getByRole("heading", { name: /Reset Your Password/i }),
  ).toBeVisible();
  await page.getByLabel("Email address").fill("not-an-email");
  await page.getByRole("button", { name: /Send Reset Link/i }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/valid email/i)).toBeVisible();

  await page.goto("/reset-password");
  await expect(
    page.getByText("This password reset link is missing a token."),
  ).toBeVisible();
});

test("university ID and email never appear in localStorage, console, or URL", async ({
  page,
}) => {
  const consoleMessages: string[] = [];
  page.on("console", (msg) => {
    consoleMessages.push(msg.text());
  });

  const sensitiveId = "TESTID777";
  const sensitiveEmail = "privacy-check@uom.lk";

  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Privacy Student");
  await page.getByLabel(/^University ID(?: \/ Registration No)?$/i).fill(sensitiveId);
  await page.getByLabel("Email address").fill(sensitiveEmail);
  await page.getByLabel("Password", { exact: true }).fill("PrivacyPass1");
  await page.getByLabel("Confirm password", { exact: true }).fill("PrivacyPass1");
  await page
    .getByRole("checkbox", {
      name: /I agree to the UniDesk Terms of Service and Privacy Policy/i,
    })
    .check();

  const storageDump = await page.evaluate(() => ({
    local: JSON.stringify(window.localStorage),
    session: JSON.stringify(window.sessionStorage),
  }));

  expect(storageDump.local).not.toContain(sensitiveId);
  expect(storageDump.local).not.toContain(sensitiveEmail);
  expect(storageDump.session).not.toContain(sensitiveId);
  expect(storageDump.session).not.toContain(sensitiveEmail);
  expect(page.url()).not.toContain(sensitiveId);
  expect(page.url()).not.toContain(sensitiveEmail);
  expect(consoleMessages.join("\n")).not.toContain(sensitiveId);
  expect(consoleMessages.join("\n")).not.toContain(sensitiveEmail);
});

test("security headers are present on /login and /signup", async ({ page }) => {
  for (const route of AUTH_ROUTES) {
    const response = await page.goto(route.path);
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);

    const headers = response!.headers();
    const csp = headers["content-security-policy"] ?? "";

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("img-src 'self' data: blob:");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");

    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toBe(
      "camera=(self), microphone=(), geolocation=()",
    );
    expect(headers["strict-transport-security"]).toBe(
      "max-age=31536000; includeSubDomains",
    );
  }
});

test("interactive curved panel swaps sides between /login and /signup with keyboard and click", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/login");

  const formOnLogin = await page
    .locator('[data-panel="form"]')
    .boundingBox();
  const welcomeOnLogin = await page
    .locator('[data-panel="welcome"]')
    .boundingBox();
  expect(formOnLogin).not.toBeNull();
  expect(welcomeOnLogin).not.toBeNull();
  // On /login, form is on the left and curved welcome panel is on the right
  expect(formOnLogin!.x).toBeLessThan(welcomeOnLogin!.x);

  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/signup$/);

  // Wait for the 250ms horizontal slide animation to settle on the left side
  await expect
    .poll(async () => {
      const welcomeBox = await page
        .locator('[data-panel="welcome"]')
        .boundingBox();
      const formBox = await page.locator('[data-panel="form"]').boundingBox();
      if (!welcomeBox || !formBox) return false;
      return welcomeBox.x < formBox.x;
    })
    .toBe(true);

  // Switch back via keyboard Enter on the curved panel's Log in link
  const loginSwitch = page.getByRole("link", { name: "Log in" });
  await loginSwitch.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/login$/);
});

test("/dev/design returns 404 in production builds", async ({ page }) => {
  const response = await page.goto("/dev/design");
  expect(response).not.toBeNull();
  expect(response!.status()).toBe(404);
});
