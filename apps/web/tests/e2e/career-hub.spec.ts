import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";

const E2E_AUTH_SECRET =
  process.env.AUTH_SECRET ?? "playwright-test-only-auth-secret-32chars";

test.describe("Dashboard and Career Hub", () => {
  test.beforeEach(async ({ context }) => {
    const cookieName = "authjs.session-token";
    const token = await encode({
      token: {
        sub: "00000000-0000-4000-8000-000000000001",
        name: "Kavinda Perera",
        email: "kavinda@uom.lk",
        universityId: "EN121385",
        role: "student",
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
  });

  test("dashboard renders greeting, first-login profile setup, saved count, and sidebar menu", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("heading", { name: /Good (morning|afternoon|evening), Kavinda/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: /Before Getting Started\.\. Set Up Your Profile/i,
      }),
    ).toBeVisible();

    await page.getByLabel("University").selectOption("University of Moratuwa");
    await page.getByLabel("Faculty / School").selectOption("Engineering");
    await page.getByLabel("Academic Year").selectOption("3rd Year");
    await page.getByRole("button", { name: "Save Profile" }).click();

    await expect(
      page.getByText("Engineering · University of Moratuwa"),
    ).toBeVisible();
    await expect(page.getByTestId("dashboard-saved-count")).toHaveText("0");
    await expect(
      page.getByRole("heading", { name: "Upcoming deadlines" }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Kavinda Perera/i }).click();
    await expect(
      page.getByRole("button", { name: "Edit profile" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Log out" }),
    ).toBeVisible();
  });

  test("/admin and /admin/vacancies return 404 on the student site", async ({
    page,
  }) => {
    const res1 = await page.goto("/admin");
    expect(res1?.status()).toBe(404);
    const res2 = await page.goto("/admin/vacancies");
    expect(res2?.status()).toBe(404);
  });

  test("Career Hub renders filters and My Applications tab", async ({
    page,
  }) => {
    await page.goto("/career-hub");

    await expect(
      page.getByRole("heading", { name: "Career Hub" }),
    ).toBeVisible();
    await expect(page.getByLabel("Search vacancies")).toBeVisible();
    await expect(page.getByLabel("Type")).toBeVisible();
    await expect(page.getByLabel("Field")).toBeVisible();

    await page.getByRole("tab", { name: /My Applications/i }).click();
    await expect(
      page.getByRole("heading", { name: "Track External Application" }),
    ).toBeVisible();
  });

  test("every workspace sidebar item opens its real page", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    const sections: Array<[string, RegExp]> = [
      ["Projects", /\/projects/],
      ["Marketplace", /\/resources/],
      ["Scan & PDF", /\/studio/],
      ["GPA Tracker", /\/gpa/],
      ["Uni Events", /\/events/],
      ["Uni News", /\/news/],
      ["Saved Links", /\/links/],
    ];

    for (const [label, urlPattern] of sections) {
      await page
        .getByRole("navigation", { name: "Primary navigation links" })
        .getByRole("link", { name: label })
        .click();
      await expect(page).toHaveURL(urlPattern);
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });

  for (const vp of [
    { name: "375x812", width: 375, height: 812 },
    { name: "1280x800", width: 1280, height: 800 },
  ]) {
    for (const path of ["/dashboard", "/career-hub"]) {
      test(`@a11y ${path} at ${vp.name} passes axe serious/critical & color-contrast`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(path);

        const results = await new AxeBuilder({ page }).analyze();
        const seriousOrCritical = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(seriousOrCritical).toEqual([]);
      });
    }
  }
});
