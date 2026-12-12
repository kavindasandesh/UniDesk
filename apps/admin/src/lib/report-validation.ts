import { z } from "zod";

export const reportActionSchema = z.object({
  reportId: z.string().uuid(),
  action: z.enum(["dismiss", "hide_vacancy", "delete_vacancy"]),
  note: z
    .string()
    .trim()
    .min(10, "Resolution note must be at least 10 characters.")
    .max(1000),
  password: z.string().max(1024).optional(),
});

export type ReportActionInput = z.infer<typeof reportActionSchema>;
