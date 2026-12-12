"use server";

import { hashPassword, verifyPassword } from "@unidesk/db/password";
import { and, eq, gt, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Resend } from "resend";
import { db } from "@unidesk/db";
import {
  adminInvites,
  adminSessions,
  auditLogs,
  users,
} from "@unidesk/db/schema";
import { randomToken, sha256 } from "@/lib/crypto";
import { getRequestIpHash } from "@/lib/audit";
import { getAdminSession } from "@/lib/session";

const inviteSchema = z.object({
  email: z.string().trim().email().max(254),
  role: z.enum(["admin", "super_admin"]),
});

const acceptInviteSchema = z
  .object({
    token: z.string().min(32).max(128).regex(/^[A-Za-z0-9_-]+$/),
    fullName: z.string().trim().min(2).max(120),
    password: z.string().min(12).max(1024),
    confirmPassword: z.string().min(12).max(1024),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

const targetSchema = z.object({
  userId: z.string().uuid(),
  action: z.enum(["revoke", "remove", "role_change"]),
  role: z.enum(["admin", "super_admin"]).optional(),
  reason: z.string().trim().min(10).max(500),
  password: z.string().min(1).max(1024),
});

async function requireSuperAdmin() {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") return null;
  return session;
}

async function verifyReauth(userId: string, password: string) {
  const [account] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!account) return false;
  try {
    return await verifyPassword(account.passwordHash, password);
  } catch {
    return false;
  }
}

export async function inviteAdmin(input: z.infer<typeof inviteSchema>) {
  const session = await requireSuperAdmin();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid invite.",
    };
  }
  const email = parsed.data.email.toLowerCase();
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const configuredAdminUrl = process.env.ADMIN_APP_URL;
  if (!apiKey || !from || !configuredAdminUrl) {
    return {
      ok: false as const,
      error: "Admin invite email is not configured.",
    };
  }

  let adminUrl: URL;
  try {
    adminUrl = new URL(configuredAdminUrl);
  } catch {
    return {
      ok: false as const,
      error: "Admin invite email is not configured correctly.",
    };
  }
  if (adminUrl.protocol !== "https:" && adminUrl.protocol !== "http:") {
    return {
      ok: false as const,
      error: "Admin invite email is not configured correctly.",
    };
  }

  const ipHash = await getRequestIpHash();
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) return { ok: false as const, error: "User already exists." };

  const token = randomToken();
  const tokenHash = sha256(token);
  await db.transaction(async (tx) => {
    await tx.insert(adminInvites).values({
      email,
      role: parsed.data.role,
      tokenHash,
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      createdBy: session.userId,
    });
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "admin.invite",
      targetType: "admin_invite",
      targetId: tokenHash,
      reason: `Invited ${email} as ${parsed.data.role}`,
      ipHash,
    });
  });

  const inviteUrl = new URL("/invite", adminUrl);
  inviteUrl.searchParams.set("token", token);
  let deliveryError: Error | null = null;
  try {
    const result = await new Resend(apiKey).emails.send({
      from,
      to: email,
      subject: "Your UniDesk admin invite",
      html: `<p>You have been invited to the UniDesk admin panel.</p><p><a href="${inviteUrl.toString()}">Accept invite</a></p><p>This link expires in 48 hours.</p>`,
    });
    if (result.error) {
      deliveryError = new Error(result.error.message);
    }
  } catch (error) {
    deliveryError =
      error instanceof Error ? error : new Error("Email delivery failed.");
  }

  if (deliveryError) {
    await db.transaction(async (tx) => {
      await tx.delete(adminInvites).where(eq(adminInvites.tokenHash, tokenHash));
      await tx.insert(auditLogs).values({
        actorId: session.userId,
        action: "admin.invite.email_failed",
        targetType: "admin_invite",
        targetId: tokenHash,
        reason: "Admin invitation email delivery failed",
        ipHash,
      });
    });
    return {
      ok: false as const,
      error: "The admin invite email could not be sent. Please try again.",
    };
  }

  revalidatePath("/admin/admins");
  return { ok: true as const };
}

export async function acceptAdminInvite(formData: FormData) {
  const parsed = acceptInviteSchema.safeParse({
    token: formData.get("token"),
    fullName: formData.get("fullName"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid invitation details.",
    };
  }

  const tokenHash = sha256(parsed.data.token);
  const now = new Date();
  const [availableInvite] = await db
    .select({ id: adminInvites.id })
    .from(adminInvites)
    .where(
      and(
        eq(adminInvites.tokenHash, tokenHash),
        isNull(adminInvites.usedAt),
        gt(adminInvites.expiresAt, now),
      ),
    )
    .limit(1);
  if (!availableInvite) {
    return {
      ok: false as const,
      error: "This invitation is invalid or has expired.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const ipHash = await getRequestIpHash();

  class ExistingAccountError extends Error {}

  let accepted: boolean;
  try {
    accepted = await db.transaction(async (tx) => {
      const [invite] = await tx
        .update(adminInvites)
        .set({ usedAt: now })
        .where(
          and(
            eq(adminInvites.tokenHash, tokenHash),
            isNull(adminInvites.usedAt),
            gt(adminInvites.expiresAt, now),
          ),
        )
        .returning({
          id: adminInvites.id,
          email: adminInvites.email,
          role: adminInvites.role,
        });
      if (!invite) return false;

      const [created] = await tx
        .insert(users)
        .values({
          universityId: `ADMIN-${randomToken(12)
            .replace(/[-_]/g, "")
            .toUpperCase()}`,
          email: invite.email,
          fullName: parsed.data.fullName,
          passwordHash,
          role: invite.role,
          emailVerifiedAt: now,
        })
        .onConflictDoNothing()
        .returning({ id: users.id });
      if (!created) throw new ExistingAccountError();

      await tx.insert(auditLogs).values({
        actorId: created.id,
        action: "admin.invite.accepted",
        targetType: "admin_invite",
        targetId: invite.id,
        reason: "Accepted admin invitation",
        ipHash,
        createdAt: now,
      });
      return true;
    });
  } catch (error) {
    if (error instanceof ExistingAccountError) {
      return { ok: false as const, error: "This account already exists." };
    }
    throw error;
  }

  if (!accepted) {
    return {
      ok: false as const,
      error: "This invitation is invalid or has expired.",
    };
  }

  return { ok: true as const };
}

export async function actOnAdmin(input: z.infer<typeof targetSchema>) {
  const session = await requireSuperAdmin();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = targetSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid admin action." };
  }
  if (!(await verifyReauth(session.userId, parsed.data.password))) {
    return { ok: false as const, error: "Password confirmation is required." };
  }
  const ipHash = await getRequestIpHash();

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1);
  if (
    !target ||
    (target.role !== "admin" && target.role !== "super_admin")
  ) {
    return { ok: false as const, error: "Admin not found." };
  }
  const before = {
    id: target.id,
    email: target.email,
    fullName: target.fullName,
    role: target.role,
    lockedUntil: target.lockedUntil,
    tokenVersion: target.tokenVersion,
  };

  await db.transaction(async (tx) => {
    if (parsed.data.action === "revoke") {
      await tx
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(eq(adminSessions.userId, target.id));
    } else if (parsed.data.action === "remove") {
      await tx
        .update(users)
        .set({ role: "student", tokenVersion: target.tokenVersion + 1 })
        .where(eq(users.id, target.id));
      await tx
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(eq(adminSessions.userId, target.id));
    } else {
      if (!parsed.data.role) throw new Error("Role is required.");
      await tx
        .update(users)
        .set({ role: parsed.data.role, tokenVersion: target.tokenVersion + 1 })
        .where(eq(users.id, target.id));
      await tx
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(eq(adminSessions.userId, target.id));
    }
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: `admin.${parsed.data.action}`,
      targetType: "user",
      targetId: target.id,
      reason: parsed.data.reason,
      before,
      after:
        parsed.data.action === "remove"
          ? { ...before, role: "student", tokenVersion: target.tokenVersion + 1 }
          : parsed.data.action === "role_change"
            ? {
                ...before,
                role: parsed.data.role,
                tokenVersion: target.tokenVersion + 1,
              }
            : before,
      ipHash,
    });
  });

  revalidatePath("/admin/admins");
  return { ok: true as const };
}
