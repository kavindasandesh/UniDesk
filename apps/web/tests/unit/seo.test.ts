import { describe, expect, it } from "vitest";
import sitemap from "../../src/app/sitemap";
import robots from "../../src/app/robots";

describe("SEO sitemap and robots (2e)", () => {
  it("lists only public routes in sitemap.xml", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.some((u) => u.endsWith("/about"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/privacy"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/terms"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/universities"))).toBe(true);

    for (const forbidden of ["/account", "/projects", "/dashboard", "/studio"]) {
      expect(urls.some((u) => u.includes(forbidden))).toBe(false);
    }
  });

  it("disallows signed-in routes in robots.txt", () => {
    const result = robots();
    const firstRule = Array.isArray(result.rules) ? result.rules[0] : result.rules;
    const disallow = Array.isArray(firstRule.disallow)
      ? firstRule.disallow
      : [firstRule.disallow ?? ""];

    expect(disallow).toContain("/account");
    expect(disallow).toContain("/projects");
    expect(disallow).toContain("/dashboard");
    expect(disallow).toContain("/studio");
  });
});
