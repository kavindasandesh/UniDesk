"use server";

import { verifyPassword } from "@unidesk/db/password";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import { auditLogs, users, vacancies } from "@unidesk/db/schema";
import {
  vacancyInputSchema,
  vacancyStatusSchema,
} from "@unidesk/validation/vacancies";
import { getRequestIpHash } from "@/lib/audit";
import { getAdminSession } from "@/lib/session";

const actionSchema = z.object({
  id: z.string().uuid(),
  status: vacancyStatusSchema,
  reason: z.string().trim().max(500).optional(),
  password: z.string().max(1024).optional(),
});

function vacancyValues(input: z.infer<typeof vacancyInputSchema>) {
  return {
    title: input.title,
    company: input.company,
    type: input.type,
    field: input.field || null,
    location: input.location || null,
    deadline: input.deadline || null,
    description: input.description,
    eligibility: input.eligibility || null,
    applyUrl: input.applyUrl,
    logoUrl: input.logoUrl || null,
  };
}

export async function createAdminVacancy(formData: FormData) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = vacancyInputSchema.safeParse({
    title: formData.get("title"),
    company: formData.get("company"),
    type: formData.get("type"),
    field: formData.get("field") || null,
    location: formData.get("location") || null,
    deadline: formData.get("deadline") || null,
    description: formData.get("description"),
    eligibility: formData.get("eligibility") || null,
    applyUrl: formData.get("applyUrl"),
    logoUrl: formData.get("logoUrl") || null,
  });
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid vacancy.",
    };
  }

  const ipHashValue = await getRequestIpHash();
  const [created] = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(vacancies)
      .values({
        ...vacancyValues(parsed.data),
        status: "draft",
        createdBy: session.userId,
      })
      .returning();
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "vacancy.create",
      targetType: "vacancy",
      targetId: row.id,
      reason: "Created vacancy draft",
      after: row,
      ipHash: ipHashValue,
    });
    return [row];
  });
  revalidatePath("/admin/vacancies");
  return { ok: true as const, id: created.id };
}

export async function updateAdminVacancy(id: string, formData: FormData) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = vacancyInputSchema.safeParse({
    title: formData.get("title"),
    company: formData.get("company"),
    type: formData.get("type"),
    field: formData.get("field") || null,
    location: formData.get("location") || null,
    deadline: formData.get("deadline") || null,
    description: formData.get("description"),
    eligibility: formData.get("eligibility") || null,
    applyUrl: formData.get("applyUrl"),
    logoUrl: formData.get("logoUrl") || null,
  });
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid vacancy.",
    };
  }

  const [before] = await db
    .select()
    .from(vacancies)
    .where(eq(vacancies.id, id))
    .limit(1);
  if (!before) return { ok: false as const, error: "Vacancy not found." };

  const ipHashValue = await getRequestIpHash();
  const [updated] = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(vacancies)
      .set({
        ...vacancyValues(parsed.data),
        updatedAt: new Date(),
      })
      .where(eq(vacancies.id, id))
      .returning();
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "vacancy.update",
      targetType: "vacancy",
      targetId: id,
      reason: "Updated vacancy",
      before,
      after: row,
      ipHash: ipHashValue,
    });
    return [row];
  });
  revalidatePath("/admin/vacancies");
  revalidatePath(`/admin/vacancies/${id}`);
  revalidatePath("/career-hub");
  return { ok: true as const, id: updated.id };
}

export async function changeAdminVacancyStatus(input: z.input<typeof actionSchema>) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid status action." };
  }
  if (parsed.data.status === "hidden") {
    if (!parsed.data.reason || parsed.data.reason.length < 10) {
      return {
        ok: false as const,
        error: "A reason of at least 10 characters is required.",
      };
    }
    if (!parsed.data.password) {
      return { ok: false as const, error: "Password confirmation is required." };
    }
    const [account] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);
    if (!account) return { ok: false as const, error: "Forbidden." };
    let valid = false;
    try {
      valid = await verifyPassword(account.passwordHash, parsed.data.password);
    } catch {
      valid = false;
    }
    if (!valid) return { ok: false as const, error: "Password confirmation is required." };
  }

  const [before] = await db
    .select()
    .from(vacancies)
    .where(eq(vacancies.id, parsed.data.id))
    .limit(1);
  if (!before) return { ok: false as const, error: "Vacancy not found." };

  const actionName =
    parsed.data.status === "published"
      ? "vacancy.publish"
      : parsed.data.status === "closed"
        ? "vacancy.close"
        : "vacancy.hide";
  const ipHashValue = await getRequestIpHash();
  await db.transaction(async (tx) => {
    const [after] = await tx
      .update(vacancies)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(vacancies.id, parsed.data.id))
      .returning();
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: actionName,
      targetType: "vacancy",
      targetId: parsed.data.id,
      reason: parsed.data.reason || `${parsed.data.status} vacancy`,
      before,
      after,
      ipHash: ipHashValue,
    });
  });
  revalidatePath("/admin/vacancies");
  revalidatePath(`/admin/vacancies/${parsed.data.id}`);
  revalidatePath("/career-hub");
  revalidatePath(`/career-hub/${parsed.data.id}`);
  return { ok: true as const };
}
