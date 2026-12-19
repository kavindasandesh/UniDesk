import { describe, expect, it } from "vitest";
import {
  DEFAULT_CORNERS,
  detectPageCornersFromPixels,
  nudgeCornerWithKey,
  scannedImageToPdfBytes,
  type CornerQuad,
} from "@/lib/studio/scanner";

describe("Camera scanner helpers (2a)", () => {
  it("nudges corners with keyboard arrow keys and clamps to [0, 1]", () => {
    let quad: CornerQuad = [...DEFAULT_CORNERS] as CornerQuad;
    quad = nudgeCornerWithKey(quad, 0, "ArrowRight", false);
    expect(quad[0].x).toBeGreaterThan(DEFAULT_CORNERS[0].x);

    quad = nudgeCornerWithKey(quad, 0, "ArrowUp", true);
    expect(quad[0].y).toBeGreaterThanOrEqual(0);
    expect(quad[0].y).toBeLessThan(DEFAULT_CORNERS[0].y);

    // Clamp at bounds
    const atZero: CornerQuad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const clamped = nudgeCornerWithKey(atZero, 0, "ArrowLeft", true);
    expect(clamped[0].x).toBe(0);
  });

  it("produces a valid PDF byte header when exporting scanned output as PDF", async () => {
    // Minimal 1x1 PNG
    const pngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const pngBytes = Uint8Array.from(atob(pngBase64), (c) => c.charCodeAt(0));
    const pdfBytes = await scannedImageToPdfBytes(pngBytes, "png");
    const header = String.fromCharCode(...pdfBytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });

  it("detects page edges on a synthetic page image and falls back when blank", () => {
    const w = 100;
    const h = 100;
    const pagePixels = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const isPage = x >= 20 && x <= 80 && y >= 15 && y <= 85;
        const val = isPage ? 245 : 20;
        const idx = (y * w + x) * 4;
        pagePixels[idx] = val;
        pagePixels[idx + 1] = val;
        pagePixels[idx + 2] = val;
        pagePixels[idx + 3] = 255;
      }
    }
    const detected = detectPageCornersFromPixels(pagePixels, w, h);
    expect(detected.detected).toBe(true);
    expect(detected.corners[0].x).toBeGreaterThanOrEqual(0.15);
    expect(detected.corners[0].x).toBeLessThanOrEqual(0.25);
    expect(detected.corners[2].x).toBeGreaterThanOrEqual(0.75);

    const blankPixels = new Uint8ClampedArray(w * h * 4).fill(40);
    const fallback = detectPageCornersFromPixels(blankPixels, w, h);
    expect(fallback.detected).toBe(false);
    expect(fallback.corners).toEqual(DEFAULT_CORNERS);
  });
});
