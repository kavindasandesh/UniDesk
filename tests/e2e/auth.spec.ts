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
      const contrastIssues = initialScan.violations.filter(
        (v) => v.id === "color-contrast",
      );
      const severeIssues = initialScan.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );

      expect(contrastIssues).toEqual([]);
      expect(severeIssues).toEqual([]);

      // Also scan validation error state to verify --danger and --danger-text contrast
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
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
        )
        .count();

      expect(focusableCount).toBeGreaterThanOrEqual(4);

      const positions: Array<{ x: number; y: number; tag: string }> = [];

      for (let i = 0; i < focusableCount; i++) {
        await page.keyboard.press("Tab");

        // Wait for any colour transition to settle before reading the ring.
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
          // #B8F01E -> rgb(184, 240, 30)
          expect(focusInfo.outlineColor).toBe("rgb(184, 240, 30)");
          positions.push({
            x: focusInfo.x,
            y: focusInfo.y,
            tag: focusInfo.tag,
          });
        }
      }

      // Verify monotonic visual reading order (left-to-right column or top-to-bottom within column)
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

    test(`visual baseline for ${route.path} at ${vp.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.goto(route.path, { waitUntil: "networkidle" });

      await expect(page).toHaveScreenshot(`${route.slug}-${vp.name}.png`, {
        fullPage: true,
      });
    });
  }
}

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
      "camera=(), microphone=(), geolocation=()",
    );
    expect(headers["strict-transport-security"]).toBe(
      "max-age=31536000; includeSubDomains",
    );
  }
});

test("/dev/design returns 404 in production builds", async ({ page }) => {
  const response = await page.goto("/dev/design");
  expect(response).not.toBeNull();
  expect(response!.status()).toBe(404);
});
