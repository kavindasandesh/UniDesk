"use server";

import { verifyPassword } from "@unidesk/db/password";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Resend } from "resend";
import { db } from "@unidesk/db";
import {
  adminSessions,
  auditLogs,
  authTokens,
  users,
} from "@unidesk/db/schema";
import { randomToken, sha256 } from "@/lib/crypto";
import { getRequestIpHash } from "@/lib/audit";
import { getAdminSession } from "@/lib/session";

const actionSchema = z.object({
  userId: z.string().uuid(),
  action: z.enum(["suspend", "unsuspend", "unlock", "reset_password"]),
  reason: z.string().trim().min(10).max(500).optional(),
  password: z.string().max(1024).optional(),
});

export async function actOnUser(input: z.infer<typeof actionSchema>) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = actionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid user action.",
    };
  }

  if (parsed.data.action !== "reset_password") {
    if (!parsed.data.reason) {
      return {
        ok: false as const,
        error: "A reason of at least 10 characters is required.",
      };
    }
  }

  if (parsed.data.action === "suspend") {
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
    if (!valid) {
      return { ok: false as const, error: "Password confirmation is required." };
    }
  }

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, parsed.data.userId))
    .limit(1);
  if (!target) return { ok: false as const, error: "User not found." };

  const isPasswordReset = parsed.data.action === "reset_password";
  const resendApiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  const webUrl = process.env.AUTH_URL;
  if (isPasswordReset && (!resendApiKey || !emailFrom || !webUrl)) {
    return {
      ok: false as const,
      error: "Password reset email is not configured.",
    };
  }

  let resetUrl: URL | null = null;
  if (isPasswordReset && webUrl) {
    try {
      resetUrl = new URL("/reset-password", webUrl);
    } catch {
      return {
        ok: false as const,
        error: "Password reset email is not configured correctly.",
      };
    }
    if (resetUrl.protocol !== "https:" && resetUrl.protocol !== "http:") {
      return {
        ok: false as const,
        error: "Password reset email is not configured correctly.",
      };
    }
  }

  const ipHash = await getRequestIpHash();
  const resetToken = isPasswordReset ? randomToken() : null;
  const resetTokenHash = resetToken ? sha256(resetToken) : null;
  await db.transaction(async (tx) => {
    if (parsed.data.action === "suspend") {
      await tx
        .update(users)
        .set({
          lockedUntil: new Date("2999-01-01T00:00:00.000Z"),
          tokenVersion: target.tokenVersion + 1,
        })
        .where(eq(users.id, target.id));
      await tx
        .update(adminSessions)
        .set({ revokedAt: new Date() })
        .where(eq(adminSessions.userId, target.id));
    } else if (parsed.data.action === "unsuspend") {
      await tx
        .update(users)
        .set({ lockedUntil: null, failedLogins: 0 })
        .where(eq(users.id, target.id));
    } else if (parsed.data.action === "unlock") {
      await tx
        .update(users)
        .set({ lockedUntil: null, failedLogins: 0 })
        .where(eq(users.id, target.id));
    } else {
      if (!resetTokenHash) throw new Error("Reset token generation failed.");
      await tx.insert(authTokens).values({
        userId: target.id,
        purpose: "reset_password",
        tokenHash: resetTokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
    }

    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: `user.${parsed.data.action}`,
      targetType: "user",
      targetId: target.id,
      reason: parsed.data.reason ?? "Password reset link issued",
      before: {
        id: target.id,
        email: target.email,
        fullName: target.fullName,
        role: target.role,
        lockedUntil: target.lockedUntil,
        failedLogins: target.failedLogins,
      },
      after:
        parsed.data.action === "suspend"
          ? {
              id: target.id,
              email: target.email,
              fullName: target.fullName,
              role: target.role,
              lockedUntil: new Date("2999-01-01T00:00:00.000Z"),
              failedLogins: target.failedLogins,
            }
          : parsed.data.action === "unsuspend" || parsed.data.action === "unlock"
            ? {
                id: target.id,
                email: target.email,
                fullName: target.fullName,
                role: target.role,
                lockedUntil: null,
                failedLogins: 0,
              }
            : null,
      ipHash,
    });
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  if (
    isPasswordReset &&
    resetToken &&
    resetTokenHash &&
    resetUrl &&
    resendApiKey &&
    emailFrom
  ) {
    resetUrl.searchParams.set("token", resetToken);
    let delivered = false;
    try {
      const result = await new Resend(resendApiKey).emails.send({
        from: emailFrom,
        to: target.email,
        subject: "Reset your UniDesk password",
        html: `<p>A password reset was requested for your UniDesk account.</p><p><a href="${resetUrl.toString()}">Reset password</a></p><p>This link expires in 1 hour.</p>`,
      });
      delivered = !result.error;
    } catch {
      delivered = false;
    }

    if (!delivered) {
      await db.transaction(async (tx) => {
        await tx
          .delete(authTokens)
          .where(
            and(
              eq(authTokens.tokenHash, resetTokenHash),
              eq(authTokens.purpose, "reset_password"),
              isNull(authTokens.usedAt),
            ),
          );
        await tx.insert(auditLogs).values({
          actorId: session.userId,
          action: "user.reset_password.email_failed",
          targetType: "user",
          targetId: target.id,
          reason: "Password reset email delivery failed",
          ipHash,
        });
      });
      return {
        ok: false as const,
        error: "Password reset email could not be sent.",
      };
    }
  }
  return { ok: true as const };
}
