"use server";

import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@unidesk/db";
import { reports } from "@unidesk/db/schema";
import { checkPostgresRateLimit } from "@/lib/auth/rate-limit";

const REPORT_REASONS = [
  "Inappropriate content",
  "Copyright violation",
  "Spam or misleading",
  "Suspected fraud or scam",
  "Wrong category or broken link",
  "Other",
] as const;

const submitReportSchema = z.object({
  targetType: z.enum(["resource", "listing", "article", "post", "event", "vacancy"]),
  targetId: z.string().uuid("Invalid item ID."),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(600).optional().default(""),
});

export async function submitStudentReportAction(
  rawInput: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { ok: false, error: "Please log in to submit a report." };
  }

  const parsed = submitReportSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid report details.",
    };
  }

  const [userAllowed, targetAllowed] = await Promise.all([
    checkPostgresRateLimit({
      key: `report:user:${userId}`,
      max: 10,
      windowMs: 60 * 60_000,
    }),
    checkPostgresRateLimit({
      key: `report:target:${userId}:${parsed.data.targetId}`,
      max: 1,
      windowMs: 24 * 60 * 60_000,
    }),
  ]);
  if (!userAllowed) {
    return {
      ok: false,
      error: "Too many reports submitted. Please try again later.",
    };
  }
  if (!targetAllowed) {
    return {
      ok: false,
      error: "You have already reported this item recently.",
    };
  }

  await db.insert(reports).values({
    reporterId: userId,
    targetType: parsed.data.targetType,
    targetId: parsed.data.targetId,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
    status: "open",
  });

  return { ok: true };
}
