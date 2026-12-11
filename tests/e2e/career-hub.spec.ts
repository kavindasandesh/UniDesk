import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";

const E2E_AUTH_SECRET =
  process.env.AUTH_SECRET ?? "playwright-test-only-auth-secret-32chars";

test.describe("Step 2: Dashboard and Career Hub", () => {
  test.beforeEach(async ({ context }) => {
    const cookieName = "authjs.session-token";
    const token = await encode({
      token: {
        sub: "e2e-student-1",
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
  test("dashboard renders greeting, first-login profile setup, saved count, and sidebar logout", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");

    await expect(
      page.getByRole("heading", { name: /Welcome Back\.\. Kavinda/i }),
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
    await expect(page.getByTestId("dashboard-saved-count")).toHaveText("2");
    await expect(
      page.getByRole("heading", { name: "Upcoming deadlines" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: /Kavinda Perera/i })
      .click();
    await expect(
      page.getByRole("button", { name: "Edit profile" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Log out" }),
    ).toBeVisible();
  });

  test("student session cannot access /admin/vacancies and is redirected to /dashboard", async ({
    page,
  }) => {
    await page.goto("/admin/vacancies");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("search, type filter, field filter, and sort work on Career Hub mock data", async ({
    page,
  }) => {
    await page.goto("/career-hub");

    await expect(page.getByText("9 vacancies")).toBeVisible();

    await page.getByLabel("Type").selectOption("Industrial training");
    await expect(page.getByText("3 vacancies")).toBeVisible();

    await page.getByLabel("Field").selectOption("Electrical & Electronic");
    await expect(page.getByText("1 vacancy")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Telecom & Network Engineering Intern" }),
    ).toBeVisible();

    await page.getByLabel("Search vacancies").fill("Dialog");
    await expect(page.getByText("1 vacancy")).toBeVisible();

    await page.getByLabel("Search vacancies").fill("nonexistent-role-xyz");
    await expect(page.getByText("No matching vacancies")).toBeVisible();
    await page.getByRole("button", { name: "Reset filters" }).click();
    await expect(page.getByText("9 vacancies")).toBeVisible();
  });

  test("saving a vacancy updates the dashboard saved count", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByTestId("dashboard-saved-count")).toHaveText("2");

    await page.getByRole("link", { name: "Browse Career Hub" }).click();
    await expect(page).toHaveURL(/\/career-hub$/);

    await page
      .getByRole("button", { name: "Save Technology Graduate Analyst" })
      .click();
    await expect(
      page.getByRole("button", { name: "Saved: Technology Graduate Analyst" }),
    ).toHaveAttribute("aria-pressed", "true");

    await page
      .getByRole("navigation", { name: "Primary navigation links" })
      .getByRole("link", { name: "Dashboard" })
      .click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId("dashboard-saved-count")).toHaveText("3");
  });

  test("vacancy detail page has safe external Apply link and local Track application button", async ({
    page,
  }) => {
    await page.goto("/career-hub/vac-dialog-rf-intern");

    const applyLink = page.getByRole("link", {
      name: "Apply on official site",
    });
    await expect(applyLink).toHaveAttribute("target", "_blank");
    await expect(applyLink).toHaveAttribute("rel", "noopener noreferrer");
    await expect(applyLink).toHaveAttribute(
      "href",
      "https://www.dialog.lk/careers",
    );

    await page.getByRole("button", { name: "Track application" }).click();
    await expect(page.getByLabel("Status")).toHaveValue("Applied");
  });

  test("every coming soon sidebar item opens the shared ComingSoon page", async ({
    page,
  }) => {
    await page.goto("/dashboard");

    const sections = [
      "Projects",
      "Events",
      "Resources",
      "News",
      "GPA",
      "Play",
      "Studio",
    ];

    for (const label of sections) {
      await page
        .getByRole("navigation", { name: "Primary navigation links" })
        .getByRole("link", { name: label })
        .click();
      await expect(page).toHaveURL(/\/coming-soon\?section=/);
      await expect(page.getByText("Coming soon")).toBeVisible();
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
