import { z } from "zod";

export const LINK_TYPES = ["Video", "Paper", "Course", "Website"] as const;
export type SavedLinkType = (typeof LINK_TYPES)[number];

export function normalizeSafeHttpUrl(raw: string): string | null {
  let trimmed = String(raw ?? "").trim();
  if (!trimmed) return null;
  if (!/^[a-z]+:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol === "http:" || u.protocol === "https:") {
      return u.href;
    }
  } catch {
    return null;
  }
  return null;
}

export function getUrlHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

export function detectLinkType(url: string): SavedLinkType {
  const h = getUrlHostname(url).toLowerCase();
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(h)) return "Video";
  if (
    /arxiv|doi\.org|ieee|sciencedirect|researchgate|springer|nature\.com|acm\.org|scholar\.google|semanticscholar|mdpi|wiley/.test(
      h,
    ) ||
    /\.pdf($|\?)/i.test(url)
  ) {
    return "Paper";
  }
  if (
    /coursera|edx|udemy|khanacademy|w3schools|geeksforgeeks|freecodecamp|mit\.edu|nptel/.test(
      h,
    )
  ) {
    return "Course";
  }
  return "Website";
}

export function guessTitleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (/youtu/i.test(parsed.hostname)) return "YouTube Video";
    const seg =
      decodeURIComponent(parsed.pathname).split("/").filter(Boolean).pop() ?? "";
    const cleaned = seg
      .replace(/\.(html?|php|aspx?|pdf)$/i, "")
      .replace(/[-_+]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const site = parsed.hostname
      .replace(/^www\./i, "")
      .split(".")
      .slice(0, -1)
      .join(" ");
    const toTitle = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
    if (cleaned && !/^\d+$/.test(cleaned) && cleaned.length > 2) {
      return `${toTitle(cleaned).slice(0, 90)} · ${toTitle(site || parsed.hostname)}`;
    }
    return toTitle(site || parsed.hostname);
  } catch {
    return url;
  }
}

export function parseTags(raw: string): string[] {
  const unique = new Set(
    String(raw ?? "")
      .split(",")
      .map((t) => t.trim().replace(/^#+/, ""))
      .filter(Boolean),
  );
  return Array.from(unique).slice(0, 12);
}

export const saveLinkInputSchema = z.object({
  id: z.string().uuid().optional(),
  url: z
    .string()
    .trim()
    .min(1, "Enter a valid web address.")
    .transform((v, ctx) => {
      const normalized = normalizeSafeHttpUrl(v);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid http or https web address.",
        });
        return z.NEVER;
      }
      return normalized;
    }),
  title: z.string().trim().max(140).optional().default(""),
  description: z.string().trim().max(400).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  tags: z.array(z.string().trim().max(40)).max(12).optional().default([]),
});
