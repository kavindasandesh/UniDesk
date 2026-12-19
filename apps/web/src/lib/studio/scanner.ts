import { PDFDocument } from "pdf-lib";

export interface CornerPoint {
  x: number;
  y: number;
}

export type CornerQuad = [CornerPoint, CornerPoint, CornerPoint, CornerPoint];

export const DEFAULT_CORNERS: CornerQuad = [
  { x: 0.08, y: 0.08 },
  { x: 0.92, y: 0.08 },
  { x: 0.92, y: 0.92 },
  { x: 0.08, y: 0.92 },
];

export function clamp01(val: number): number {
  return Math.min(1, Math.max(0, val));
}

export function nudgeCornerWithKey(
  quad: CornerQuad,
  index: 0 | 1 | 2 | 3,
  key: string,
  shiftKey: boolean,
): CornerQuad {
  const step = shiftKey ? 0.05 : 0.01;
  const pt = quad[index];
  let dx = 0;
  let dy = 0;
  if (key === "ArrowLeft") dx = -step;
  else if (key === "ArrowRight") dx = step;
  else if (key === "ArrowUp") dy = -step;
  else if (key === "ArrowDown") dy = step;
  else return quad;

  const next = [...quad] as CornerQuad;
  next[index] = { x: clamp01(pt.x + dx), y: clamp01(pt.y + dy) };
  return next;
}

/**
 * Pure pixel-buffer page-edge detection over an RGBA buffer,
 * returning normalized [TL, TR, BR, BL] corners and whether a page was found.
 */
export function detectPageCornersFromPixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
): { corners: CornerQuad; detected: boolean } {
  if (w < 16 || h < 16 || data.length < w * h * 4) {
    return { corners: DEFAULT_CORNERS, detected: false };
  }
  const step = Math.max(1, Math.floor(Math.min(w, h) / 120));

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let hits = 0;

  for (let y = step; y < h - step; y += step) {
    for (let x = step; x < w - step; x += step) {
      const idx = (y * w + x) * 4;
      const lum = (data[idx]! + data[idx + 1]! + data[idx + 2]!) / 3;
      const rightIdx = (y * w + (x + step)) * 4;
      const downIdx = ((y + step) * w + x) * 4;
      const rightLum =
        (data[rightIdx]! + data[rightIdx + 1]! + data[rightIdx + 2]!) / 3;
      const downLum =
        (data[downIdx]! + data[downIdx + 1]! + data[downIdx + 2]!) / 3;
      if (Math.abs(lum - rightLum) > 28 || Math.abs(lum - downLum) > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        hits++;
      }
    }
  }

  if (hits < 12 || maxX - minX < w * 0.25 || maxY - minY < h * 0.25) {
    return { corners: DEFAULT_CORNERS, detected: false };
  }

  return {
    detected: true,
    corners: [
      { x: clamp01(minX / w), y: clamp01(minY / h) },
      { x: clamp01(maxX / w), y: clamp01(minY / h) },
      { x: clamp01(maxX / w), y: clamp01(maxY / h) },
      { x: clamp01(minX / w), y: clamp01(maxY / h) },
    ],
  };
}

/**
 * Simple contrast-based bounding-box edge detection over an image canvas,
 * returning normalized [TL, TR, BR, BL] corners and detection status.
 */
export function detectPageQuad(canvas: HTMLCanvasElement): {
  corners: CornerQuad;
  detected: boolean;
} {
  const ctx = canvas.getContext("2d");
  if (!ctx || canvas.width < 16 || canvas.height < 16) {
    return { corners: DEFAULT_CORNERS, detected: false };
  }
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return detectPageCornersFromPixels(data, canvas.width, canvas.height);
}

export function detectPageCorners(canvas: HTMLCanvasElement): CornerQuad {
  return detectPageQuad(canvas).corners;
}

/**
 * Crops/warps the selected quad from source canvas into an A4-proportioned canvas
 * using bilinear sampling over the quadrilateral.
 */
export function flattenScannedQuad(
  src: HTMLCanvasElement,
  quad: CornerQuad,
  enhanceContrast = true,
): HTMLCanvasElement {
  const [tl, tr, br, bl] = quad;
  const sw = src.width;
  const sh = src.height;
  const topW = Math.hypot((tr.x - tl.x) * sw, (tr.y - tl.y) * sh);
  const botW = Math.hypot((br.x - bl.x) * sw, (br.y - bl.y) * sh);
  const leftH = Math.hypot((bl.x - tl.x) * sw, (bl.y - tl.y) * sh);
  const rightH = Math.hypot((br.x - tr.x) * sw, (br.y - tr.y) * sh);

  const outW = Math.max(200, Math.min(1600, Math.round(Math.max(topW, botW))));
  const outH = Math.max(200, Math.min(2200, Math.round(Math.max(leftH, rightH))));

  const out = document.createElement("canvas");
  out.width = outW;
  out.height = outH;
  const sCtx = src.getContext("2d");
  const oCtx = out.getContext("2d");
  if (!sCtx || !oCtx) return out;

  const sData = sCtx.getImageData(0, 0, sw, sh).data;
  const outImg = oCtx.createImageData(outW, outH);
  const d = outImg.data;

  for (let y = 0; y < outH; y++) {
    const v = y / (outH - 1);
    for (let x = 0; x < outW; x++) {
      const u = x / (outW - 1);
      const sx =
        (1 - u) * (1 - v) * tl.x +
        u * (1 - v) * tr.x +
        u * v * br.x +
        (1 - u) * v * bl.x;
      const sy =
        (1 - u) * (1 - v) * tl.y +
        u * (1 - v) * tr.y +
        u * v * br.y +
        (1 - u) * v * bl.y;

      const px = Math.min(sw - 1, Math.max(0, Math.round(sx * (sw - 1))));
      const py = Math.min(sh - 1, Math.max(0, Math.round(sy * (sh - 1))));
      const si = (py * sw + px) * 4;
      const oi = (y * outW + x) * 4;

      if (enhanceContrast) {
        const boost = (val: number) =>
          Math.min(255, Math.max(0, Math.round((val - 128) * 1.15 + 134)));
        d[oi] = boost(sData[si]!);
        d[oi + 1] = boost(sData[si + 1]!);
        d[oi + 2] = boost(sData[si + 2]!);
      } else {
        d[oi] = sData[si]!;
        d[oi + 1] = sData[si + 1]!;
        d[oi + 2] = sData[si + 2]!;
      }
      d[oi + 3] = 255;
    }
  }

  oCtx.putImageData(outImg, 0, 0);
  return out;
}

export async function scannedImageToPdfBytes(
  bytes: Uint8Array,
  format: "png" | "jpg",
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const img =
    format === "png" ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
  const [pw, ph] = [595.28, 841.89];
  const margin = 24;
  const k = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
  const w = img.width * k;
  const h = img.height * k;
  const page = pdf.addPage([pw, ph]);
  page.drawImage(img, {
    x: (pw - w) / 2,
    y: (ph - h) / 2,
    width: w,
    height: h,
  });
  return pdf.save();
}
