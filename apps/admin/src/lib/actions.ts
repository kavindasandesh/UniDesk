"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { verifyPassword } from "@unidesk/db/password";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  adminCredentials,
  adminLoginAttempts,
  adminSessions,
  adminTotpReplays,
  auditLogs,
  users,
} from "@unidesk/db/schema";
import { getRequestIpHash } from "@/lib/audit";
import {
  decryptSecret,
  encryptSecret,
  randomToken,
  sha256,
} from "@/lib/crypto";
import {
  clearPendingLogin,
  getPendingLogin,
  setPendingLogin,
  type PendingLogin,
} from "@/lib/pending";
import {
  clearAdminSessionCookie,
  getAdminSession,
  setAdminSessionCookie,
} from "@/lib/session";
import { generateTotpSecret, otpauthUri, verifyTotp } from "@/lib/totp";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
});

const totpSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(z.string().regex(/^(?:\d{6}|[A-Z0-9_-]{8})$/)),
});

const GENERIC_LOGIN_ERROR = "Email, password, or code is incorrect.";

async function getLoginFailureCounts(
  identifierHash: string,
  ipHash: string,
  now: Date,
) {
  const identifierWindow = new Date(now.getTime() - 15 * 60 * 1000);
  const ipWindow = new Date(now.getTime() - 60 * 60 * 1000);
  const [identifierFailures, ipFailures] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(adminLoginAttempts)
      .where(
        and(
          eq(adminLoginAttempts.identifierHash, identifierHash),
          eq(adminLoginAttempts.success, false),
          gte(adminLoginAttempts.createdAt, identifierWindow),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(adminLoginAttempts)
      .where(
        and(
          eq(adminLoginAttempts.ipHash, ipHash),
          eq(adminLoginAttempts.success, false),
          gte(adminLoginAttempts.createdAt, ipWindow),
        ),
      ),
  ]);
  return {
    identifier: Number(identifierFailures[0]?.count ?? 0),
    ip: Number(ipFailures[0]?.count ?? 0),
  };
}

async function recordAdminLoginFailure({
  identifierHash,
  ipHash,
  userId,
  now,
}: {
  identifierHash: string;
  ipHash: string;
  userId?: string;
  now: Date;
}) {
  await db.transaction(async (tx) => {
    if (userId) {
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .for("update");
    }

    await tx.insert(adminLoginAttempts).values({
      identifierHash,
      ipHash,
      success: false,
      createdAt: now,
    });

    if (!userId) return;

    const [failures] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(adminLoginAttempts)
      .where(
        and(
          eq(adminLoginAttempts.identifierHash, identifierHash),
          eq(adminLoginAttempts.success, false),
          gte(
            adminLoginAttempts.createdAt,
            new Date(now.getTime() - 15 * 60 * 1000),
          ),
        ),
      );
    const failureCount = Number(failures?.count ?? 0);
    if (failureCount < 5) return;

    await tx
      .update(users)
      .set({
        lockedUntil: new Date(now.getTime() + 15 * 60 * 1000),
        failedLogins: failureCount,
      })
      .where(eq(users.id, userId));
    await tx.insert(auditLogs).values({
      actorId: userId,
      action: "admin.login.locked",
      targetType: "user",
      targetId: userId,
      reason: "Repeated failed admin login attempts",
      ipHash,
      createdAt: now,
    });
  });
}

export async function beginAdminLogin(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  const email = parsed.data.email.toLowerCase();
  const identifierHash = sha256(email);
  const ipHash = await getRequestIpHash();
  const now = new Date();
  const failures = await getLoginFailureCounts(identifierHash, ipHash, now);

  if (failures.identifier >= 5 || failures.ip >= 20) {
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (
    !user ||
    (user.role !== "admin" && user.role !== "super_admin") ||
    (user.lockedUntil && user.lockedUntil.getTime() > now.getTime())
  ) {
    await recordAdminLoginFailure({
      identifierHash,
      ipHash,
      userId:
        user?.role === "admin" || user?.role === "super_admin"
          ? user.id
          : undefined,
      now,
    });
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  let passwordValid = false;
  try {
    passwordValid = await verifyPassword(user.passwordHash, parsed.data.password);
  } catch {
    passwordValid = false;
  }
  if (!passwordValid) {
    await recordAdminLoginFailure({
      identifierHash,
      ipHash,
      userId: user.id,
      now,
    });
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  await db.insert(adminLoginAttempts).values({
    identifierHash,
    ipHash,
    success: true,
    createdAt: now,
  });
  await db
    .update(users)
    .set({ failedLogins: 0, lockedUntil: null })
    .where(eq(users.id, user.id));

  const [credential] = await db
    .select()
    .from(adminCredentials)
    .where(eq(adminCredentials.userId, user.id))
    .limit(1);

  if (!credential || !credential.totpEnabledAt) {
    const secret = generateTotpSecret();
    const encryptedSecret = encryptSecret(secret);
    const pending: PendingLogin = {
      userId: user.id,
      email,
      expiresAt: Date.now() + 10 * 60 * 1000,
      identifierHash,
      ipHash,
      setupEncryptedSecret: encryptedSecret,
    };
    await setPendingLogin(pending);
    const uri = otpauthUri(secret, email);
    const qrDataUrl = await QRCode.toDataURL(uri);
    return {
      ok: true as const,
      mode: "setup" as const,
      qrDataUrl,
      manualKey: secret,
    };
  }

  await setPendingLogin({
    userId: user.id,
    email,
    expiresAt: Date.now() + 10 * 60 * 1000,
    identifierHash,
    ipHash,
  });
  return { ok: true as const, mode: "totp" as const };
}

async function createAdminSession(
  userId: string,
  authentication:
    | { timestep: string }
    | { recoveryCodeHash: string },
): Promise<boolean> {
  const token = randomToken();
  const now = new Date();

  const created = await db.transaction(async (tx) => {
    if ("timestep" in authentication) {
      const [replay] = await tx
        .insert(adminTotpReplays)
        .values({ userId, timestep: authentication.timestep })
        .onConflictDoNothing()
        .returning({ timestep: adminTotpReplays.timestep });
      if (!replay) return false;
    } else {
      const [consumed] = await tx
        .update(adminCredentials)
        .set({
          recoveryCodesHashed: sql`array_remove(${adminCredentials.recoveryCodesHashed}, ${authentication.recoveryCodeHash})`,
        })
        .where(
          and(
            eq(adminCredentials.userId, userId),
            sql`${adminCredentials.recoveryCodesHashed} @> ARRAY[${authentication.recoveryCodeHash}]::text[]`,
          ),
        )
        .returning({ userId: adminCredentials.userId });
      if (!consumed) return false;
    }

    await tx.insert(adminSessions).values({
      userId,
      tokenHash: sha256(token),
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000),
    });
    return true;
  });
  if (!created) return false;

  await setAdminSessionCookie(token);
  await clearPendingLogin();
  return true;
}

export async function confirmAdminTotp(formData: FormData) {
  const pending = await getPendingLogin();
  if (!pending) {
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }
  const now = new Date();
  const failures = await getLoginFailureCounts(
    pending.identifierHash,
    pending.ipHash,
    now,
  );
  if (failures.identifier >= 5 || failures.ip >= 20) {
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  const parsed = totpSchema.safeParse({
    code: formData.get("code"),
  });
  if (!parsed.success) {
    await recordAdminLoginFailure({
      identifierHash: pending.identifierHash,
      ipHash: pending.ipHash,
      userId: pending.userId,
      now,
    });
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  if (pending.setupEncryptedSecret) {
    if (!/^\d{6}$/.test(parsed.data.code)) {
      await recordAdminLoginFailure({
        identifierHash: pending.identifierHash,
        ipHash: pending.ipHash,
        userId: pending.userId,
        now,
      });
      return { ok: false as const, error: GENERIC_LOGIN_ERROR };
    }

    const secret = decryptSecret(pending.setupEncryptedSecret);
    const timestep = verifyTotp(secret, parsed.data.code);
    if (!timestep) {
      await recordAdminLoginFailure({
        identifierHash: pending.identifierHash,
        ipHash: pending.ipHash,
        userId: pending.userId,
        now,
      });
      return { ok: false as const, error: GENERIC_LOGIN_ERROR };
    }
    const recoveryCodes = Array.from({ length: 10 }, () =>
      randomToken(6).toUpperCase(),
    );
    const sessionToken = randomToken();
    const created = await db.transaction(async (tx) => {
      const [replay] = await tx
        .insert(adminTotpReplays)
        .values({ userId: pending.userId, timestep })
        .onConflictDoNothing()
        .returning({ timestep: adminTotpReplays.timestep });
      if (!replay) return false;

      await tx
        .insert(adminCredentials)
        .values({
          userId: pending.userId,
          totpSecretEncrypted: pending.setupEncryptedSecret!,
          totpEnabledAt: now,
          recoveryCodesHashed: recoveryCodes.map((code) => sha256(code)),
        })
        .onConflictDoUpdate({
          target: adminCredentials.userId,
          set: {
            totpSecretEncrypted: pending.setupEncryptedSecret!,
            totpEnabledAt: now,
            recoveryCodesHashed: recoveryCodes.map((code) => sha256(code)),
          },
        });
      await tx.insert(adminSessions).values({
        userId: pending.userId,
        tokenHash: sha256(sessionToken),
        createdAt: now,
        lastSeenAt: now,
        expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000),
      });
      return true;
    });
    if (!created) {
      await recordAdminLoginFailure({
        identifierHash: pending.identifierHash,
        ipHash: pending.ipHash,
        userId: pending.userId,
        now,
      });
      return { ok: false as const, error: GENERIC_LOGIN_ERROR };
    }

    await setAdminSessionCookie(sessionToken);
    await clearPendingLogin();
    return {
      ok: true as const,
      recoveryCodes,
    };
  }

  const [credential] = await db
    .select()
    .from(adminCredentials)
    .where(eq(adminCredentials.userId, pending.userId))
    .limit(1);
  if (!credential?.totpEnabledAt) {
    await recordAdminLoginFailure({
      identifierHash: pending.identifierHash,
      ipHash: pending.ipHash,
      userId: pending.userId,
      now,
    });
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }

  let created = false;
  if (/^\d{6}$/.test(parsed.data.code)) {
    const secret = decryptSecret(credential.totpSecretEncrypted);
    const timestep = verifyTotp(secret, parsed.data.code);
    if (timestep) {
      created = await createAdminSession(pending.userId, { timestep });
    }
  } else {
    created = await createAdminSession(pending.userId, {
      recoveryCodeHash: sha256(parsed.data.code),
    });
  }

  if (!created) {
    await recordAdminLoginFailure({
      identifierHash: pending.identifierHash,
      ipHash: pending.ipHash,
      userId: pending.userId,
      now,
    });
    return { ok: false as const, error: GENERIC_LOGIN_ERROR };
  }
  return { ok: true as const };
}

export async function signOutAdmin() {
  const session = await getAdminSession();
  if (session) {
    await db
      .update(adminSessions)
      .set({ revokedAt: new Date() })
      .where(eq(adminSessions.id, session.id));
  }
  await clearAdminSessionCookie();
  redirect("/login");
}
