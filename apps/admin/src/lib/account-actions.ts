"use server";

import { hashPassword, verifyPassword } from "@unidesk/db/password";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  adminCredentials,
  adminSessions,
  auditLogs,
  users,
} from "@unidesk/db/schema";
import { decryptSecret, encryptSecret, randomToken, sha256 } from "@/lib/crypto";
import { getRequestIpHash } from "@/lib/audit";
import {
  clearAdminSessionCookie,
  getAdminSession,
} from "@/lib/session";
import { generateTotpSecret, otpauthUri, verifyTotp } from "@/lib/totp";

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(1024),
  newPassword: z.string().min(12).max(1024),
});

const totpResetSchema = z.object({
  password: z.string().min(1).max(1024),
  code: z.string().trim().regex(/^\d{6}$/),
});

export async function changeAdminPassword(input: z.infer<typeof passwordSchema>) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid password.",
    };
  }
  const [account] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  if (!account) return { ok: false as const, error: "Forbidden." };
  let valid = false;
  try {
    valid = await verifyPassword(account.passwordHash, parsed.data.currentPassword);
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false as const, error: "Current password is incorrect." };

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const ipHash = await getRequestIpHash();
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        passwordHash,
        tokenVersion: account.tokenVersion + 1,
      })
      .where(eq(users.id, account.id));
    await tx
      .update(adminSessions)
      .set({ revokedAt: new Date() })
      .where(eq(adminSessions.userId, account.id));
    await tx.insert(auditLogs).values({
      actorId: account.id,
      action: "account.password_change",
      targetType: "user",
      targetId: account.id,
      reason: "Changed account password",
      ipHash,
    });
  });
  await clearAdminSessionCookie();
  revalidatePath("/login");
  redirect("/login");
}

export async function resetAdminTotp(input: z.infer<typeof totpResetSchema>) {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const parsed = totpResetSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid password or code." };
  }

  const [account] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  const [credential] = await db
    .select()
    .from(adminCredentials)
    .where(eq(adminCredentials.userId, session.userId))
    .limit(1);
  if (!account || !credential) return { ok: false as const, error: "Forbidden." };

  let passwordValid = false;
  try {
    passwordValid = await verifyPassword(account.passwordHash, parsed.data.password);
  } catch {
    passwordValid = false;
  }
  if (!passwordValid) {
    return { ok: false as const, error: "Invalid password or code." };
  }

  let currentSecret: string;
  try {
    currentSecret = decryptSecret(credential.totpSecretEncrypted);
  } catch {
    return { ok: false as const, error: "Invalid password or code." };
  }
  if (!verifyTotp(currentSecret, parsed.data.code)) {
    return { ok: false as const, error: "Invalid password or code." };
  }

  const newSecret = generateTotpSecret();
  const recoveryCodes = Array.from({ length: 10 }, () =>
    randomToken(6).toUpperCase(),
  );
  const ipHash = await getRequestIpHash();
  await db.transaction(async (tx) => {
    await tx
      .update(adminCredentials)
      .set({
        totpSecretEncrypted: encryptSecret(newSecret),
        totpEnabledAt: new Date(),
        recoveryCodesHashed: recoveryCodes.map((code) => sha256(code)),
      })
      .where(eq(adminCredentials.userId, session.userId));
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "account.totp_reset",
      targetType: "user",
      targetId: session.userId,
      reason: "Reset authenticator enrollment",
      ipHash,
    });
  });

  const uri = otpauthUri(newSecret, session.email);
  return {
    ok: true as const,
    qrDataUrl: await QRCode.toDataURL(uri),
    manualKey: newSecret,
    recoveryCodes,
  };
}

export async function signOutAllAdminSessions() {
  const session = await getAdminSession();
  if (!session) return { ok: false as const, error: "Forbidden." };
  const ipHash = await getRequestIpHash();
  await db.transaction(async (tx) => {
    await tx
      .update(adminSessions)
      .set({ revokedAt: new Date() })
      .where(eq(adminSessions.userId, session.userId));
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "account.signout_all",
      targetType: "user",
      targetId: session.userId,
      reason: "Signed out all admin sessions",
      ipHash,
    });
  });
  await clearAdminSessionCookie();
  revalidatePath("/login");
  return { ok: true as const };
}
