import { describe, expect, it } from "vitest";
import {
  DEFAULT_CORNERS,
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
});
