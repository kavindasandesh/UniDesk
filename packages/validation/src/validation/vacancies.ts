import { z } from "zod";

export const VACANCY_TYPES = [
  "Internship",
  "Industrial training",
  "Graduate",
  "Part-time",
  "Entry-level",
] as const;

export const VACANCY_STATUSES = [
  "draft",
  "published",
  "closed",
  "hidden",
] as const;

export const ALLOWED_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const MAX_LOGO_BYTES = 1_048_576; // 1 MB

const R2_LOGO_KEY_REGEX = /^logos\/[0-9a-f-]{36}\.(png|jpg|webp)$/;

function isValidLogoUrl(value: string): boolean {
  if (R2_LOGO_KEY_REGEX.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".r2.dev") ||
        parsed.hostname.endsWith(".r2.cloudflarestorage.com"))
    );
  } catch {
    return false;
  }
}

export const vacancyFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  type: z.enum(VACANCY_TYPES).optional(),
  field: z.string().trim().max(80).optional(),
  hideClosed: z.boolean().optional(),
  sort: z.enum(["deadline-asc", "deadline-desc", "newest"]).optional(),
  cursor: z.string().trim().max(64).optional(),
  limit: z.number().int().min(1).max(50).default(24),
});

export const vacancyInputSchema = z.object({
  title: z.string().trim().min(3, "Enter a role title.").max(120),
  company: z.string().trim().min(2, "Enter the company name.").max(80),
  type: z.enum(VACANCY_TYPES),
  field: z.string().trim().max(80).optional().nullable(),
  location: z.string().trim().max(100).optional().nullable(),
  deadline: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .optional()
    .nullable()
    .or(z.literal("")),
  description: z.string().trim().min(10, "Add a role description.").max(8000),
  eligibility: z.string().trim().max(500).optional().nullable(),
  applyUrl: z
    .string()
    .trim()
    .url("Enter a valid https:// application URL.")
    .refine(
      (url) => url.startsWith("https://") || url.startsWith("http://"),
      "Application URL must start with https:// or http://.",
    ),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isValidLogoUrl, "Logo must be an uploaded R2 key or https:// R2 URL.")
    .optional()
    .nullable()
    .or(z.literal("")),
});

export const vacancyStatusSchema = z.enum(VACANCY_STATUSES);

export const logoUploadRequestSchema = z.object({
  filename: z.string().trim().min(1).max(120),
  contentType: z.enum(ALLOWED_LOGO_MIME_TYPES, {
    message: "Logo must be a PNG, JPG, or WebP image.",
  }),
  sizeBytes: z
    .number()
    .int()
    .positive("Logo file cannot be empty.")
    .max(MAX_LOGO_BYTES, "Logo must be 1 MB or smaller."),
});

export type VacancyFilterInput = z.input<typeof vacancyFilterSchema>;
export type VacancyInput = z.infer<typeof vacancyInputSchema>;
export type VacancyStatus = z.infer<typeof vacancyStatusSchema>;
export type LogoUploadRequestInput = z.infer<typeof logoUploadRequestSchema>;
