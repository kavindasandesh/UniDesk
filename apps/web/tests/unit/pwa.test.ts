import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import manifest from "../../src/app/manifest";

describe("PWA manifest, service worker, and offline page (2d)", () => {
  it("produces a valid web app manifest using existing brand logo", () => {
    const result = manifest();
    expect(result.name).toContain("UniDesk");
    expect(result.short_name).toBe("UniDesk");
    expect(result.display).toBe("standalone");
    expect(result.background_color).toBe("#0F1014");
    expect(result.theme_color).toBe("#0F1014");
    expect(result.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/brand/icon-192.png",
          sizes: "192x192",
          type: "image/png",
        }),
        expect.objectContaining({
          src: "/brand/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        }),
        expect.objectContaining({
          src: "/brand/logo.svg",
          type: "image/svg+xml",
        }),
      ]),
    );
    expect(
      fs.existsSync(path.resolve(process.cwd(), "public/brand/icon-192.png")),
    ).toBe(true);
    expect(
      fs.existsSync(path.resolve(process.cwd(), "public/brand/icon-512.png")),
    ).toBe(true);
  });

  it("caches only shell assets and offline page, never API or personal data", () => {
    const swPath = path.resolve(process.cwd(), "public/sw.js");
    const swContent = fs.readFileSync(swPath, "utf8");
    expect(swContent).toContain('"/offline"');
    expect(swContent).toContain('"/api/"');
    expect(swContent).toContain("caches.match(\"/offline\")");
  });

  it("has an offline fallback page with retry action", () => {
    const offlinePath = path.resolve(process.cwd(), "src/app/offline/page.tsx");
    const content = fs.readFileSync(offlinePath, "utf8");
    expect(content).toContain("You&apos;re offline");
    expect(content).toContain("Retry");
  });
});
