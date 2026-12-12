"use server";

import { verifyPassword as verifyArgon2Password } from "@unidesk/db/password";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@unidesk/db";
import { auditLogs, reports, users, vacancies } from "@unidesk/db/schema";
import { getRequestIpHash } from "@/lib/audit";
import { reportActionSchema, type ReportActionInput } from "@/lib/report-validation";
import { getAdminSession } from "@/lib/session";

async function verifyPassword(userId: string, password: string): Promise<boolean> {
  const [account] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!account) return false;
  try {
    return await verifyArgon2Password(account.passwordHash, password);
  } catch {
    return false;
  }
}

export async function actOnReport(input: ReportActionInput) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };

  const parsed = reportActionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid report action.",
    };
  }

  if (parsed.data.action !== "dismiss") {
    if (!parsed.data.password) {
      return {
        ok: false as const,
        error: "Password confirmation is required.",
      };
    }
    const passwordValid = await verifyPassword(
      session.userId,
      parsed.data.password,
    );
    if (!passwordValid) {
      return {
        ok: false as const,
        error: "Password confirmation is required.",
      };
    }
  }

  const [report] = await db
    .select()
    .from(reports)
    .where(eq(reports.id, parsed.data.reportId))
    .limit(1);
  if (!report) return { ok: false as const, error: "Report not found." };
  if (report.status !== "open") {
    return { ok: false as const, error: "Report is already resolved." };
  }

  const now = new Date();
  const ipHash = await getRequestIpHash();
  await db.transaction(async (tx) => {
    if (parsed.data.action === "dismiss") {
      await tx
        .update(reports)
        .set({
          status: "dismissed",
          resolvedBy: session.userId,
          resolutionNote: parsed.data.note,
          resolvedAt: now,
        })
        .where(eq(reports.id, report.id));
    } else if (parsed.data.action === "hide_vacancy") {
      if (report.targetType !== "vacancy") {
        throw new Error("Invalid report target.");
      }
      const [before] = await tx
        .select()
        .from(vacancies)
        .where(eq(vacancies.id, report.targetId))
        .limit(1);
      if (!before) throw new Error("Vacancy not found.");
      await tx
        .update(vacancies)
        .set({ status: "hidden", updatedAt: now })
        .where(eq(vacancies.id, report.targetId));
      await tx
        .update(reports)
        .set({
          status: "actioned",
          resolvedBy: session.userId,
          resolutionNote: parsed.data.note,
          resolvedAt: now,
        })
        .where(eq(reports.id, report.id));
      await tx.insert(auditLogs).values({
        actorId: session.userId,
        action: "report.hide_vacancy",
        targetType: "vacancy",
        targetId: report.targetId,
        reason: parsed.data.note,
        before,
        after: { ...before, status: "hidden", updatedAt: now },
        ipHash,
      });
    } else {
      if (report.targetType !== "vacancy") {
        throw new Error("Invalid report target.");
      }
      const [before] = await tx
        .select()
        .from(vacancies)
        .where(eq(vacancies.id, report.targetId))
        .limit(1);
      if (!before) throw new Error("Vacancy not found.");
      await tx
        .delete(vacancies)
        .where(eq(vacancies.id, report.targetId));
      await tx
        .update(reports)
        .set({
          status: "actioned",
          resolvedBy: session.userId,
          resolutionNote: parsed.data.note,
          resolvedAt: now,
        })
        .where(eq(reports.id, report.id));
      await tx.insert(auditLogs).values({
        actorId: session.userId,
        action: "report.delete_vacancy",
        targetType: "vacancy",
        targetId: report.targetId,
        reason: parsed.data.note,
        before,
        after: null,
        ipHash,
      });
    }

    if (parsed.data.action === "dismiss") {
      await tx.insert(auditLogs).values({
        actorId: session.userId,
        action: "report.dismiss",
        targetType: "report",
        targetId: report.id,
        reason: parsed.data.note,
        before: report,
        after: {
          ...report,
          status: "dismissed",
          resolvedBy: session.userId,
          resolutionNote: parsed.data.note,
          resolvedAt: now,
        },
        ipHash,
      });
    }
  });

  revalidatePath("/admin/reports");
  revalidatePath("/admin/vacancies");
  revalidatePath("/admin");
  revalidatePath("/career-hub");
  return { ok: true as const };
}
