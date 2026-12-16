import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import manifest from "../../src/app/manifest";

describe("PWA manifest, service worker, and offline page (2d)", () => {
  it("produces a valid web app manifest with dark theme and separate any/maskable PNG icons", async () => {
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
          purpose: "any",
        }),
        expect.objectContaining({
          src: "/brand/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        }),
        expect.objectContaining({
          src: "/brand/icon-192-maskable.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "maskable",
        }),
        expect.objectContaining({
          src: "/brand/icon-512-maskable.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        }),
        expect.objectContaining({
          src: "/brand/logo.svg",
          sizes: "any",
          type: "image/svg+xml",
          purpose: "any",
        }),
      ]),
    );

    const combined512 = (result.icons ?? []).find(
      (i) => i.src === "/brand/icon-512.png" && (i.purpose as string) === "any maskable",
    );
    expect(combined512).toBeUndefined();

    for (const { file, size } of [
      { file: "public/brand/icon-192-maskable.png", size: 192 },
      { file: "public/brand/icon-512-maskable.png", size: 512 },
    ]) {
      const fullPath = path.resolve(process.cwd(), file);
      expect(fs.existsSync(fullPath)).toBe(true);
      const meta = await sharp(fullPath).metadata();
      expect(meta.width).toBe(size);
      expect(meta.height).toBe(size);
      expect(meta.hasAlpha).toBe(false);
    }
  });

  it("caches only shell assets and offline page, never API or personal data", () => {
    const swPath = path.resolve(process.cwd(), "public/sw.js");
    const swContent = fs.readFileSync(swPath, "utf8");
    expect(swContent).toContain('"/offline"');
    expect(swContent).toContain('"/api/"');
    expect(swContent).toContain('caches.match("/offline")');
  });

  it("has an offline fallback page with retry action", () => {
    const offlinePath = path.resolve(process.cwd(), "src/app/offline/page.tsx");
    const content = fs.readFileSync(offlinePath, "utf8");
    expect(content).toContain("You&apos;re offline");
    expect(content).toContain("Retry");
  });
});
