import { z } from "zod";

export const APPLICATION_STATUS_VALUES = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
] as const;

export const applicationStatusSchema = z.enum(APPLICATION_STATUS_VALUES);

export const trackApplicationSchema = z
  .object({
    vacancyId: z.string().uuid().optional().nullable(),
    externalTitle: z.string().trim().max(120).optional().nullable(),
    externalCompany: z.string().trim().max(80).optional().nullable(),
    externalUrl: z
      .string()
      .trim()
      .url("Enter a valid https:// or http:// URL.")
      .refine(
        (url) => url.startsWith("https://") || url.startsWith("http://"),
        "URL must start with https:// or http://.",
      )
      .optional()
      .nullable()
      .or(z.literal("")),
    status: applicationStatusSchema.default("saved"),
    note: z.string().trim().max(2000).optional().nullable(),
    deadline: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
      .optional()
      .nullable()
      .or(z.literal("")),
  })
  .refine(
    (data) =>
      Boolean(data.vacancyId) ||
      (Boolean(data.externalTitle?.trim()) &&
        Boolean(data.externalCompany?.trim())),
    {
      message: "Provide a vacancy or an external role title and company.",
    },
  );

export const updateApplicationStatusSchema = z.object({
  applicationId: z.string().min(1),
  status: applicationStatusSchema,
});

export const updateNoteSchema = z.object({
  applicationId: z.string().min(1),
  note: z.string().trim().max(2000),
});

export type ApplicationStatusValue = z.infer<typeof applicationStatusSchema>;
export type TrackApplicationInput = z.input<typeof trackApplicationSchema>;
