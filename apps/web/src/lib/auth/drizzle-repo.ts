import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@unidesk/db";
import { authTokens, users } from "@unidesk/db/schema";
import type {
  AuthRepository,
  DbAuthTokenRecord,
  DbUserRecord,
} from "@/lib/auth/service";

function mapUser(row: typeof users.$inferSelect): DbUserRecord {
  return {
    id: row.id,
    universityId: row.universityId,
    email: row.email,
    fullName: row.fullName,
    passwordHash: row.passwordHash,
    role: row.role,
    emailVerifiedAt: row.emailVerifiedAt,
    failedLogins: row.failedLogins,
    lockedUntil: row.lockedUntil,
    tokenVersion: row.tokenVersion,
  };
}

function mapToken(row: typeof authTokens.$inferSelect): DbAuthTokenRecord {
  return {
    id: row.id,
    userId: row.userId,
    purpose: row.purpose as "verify_email" | "reset_password",
    tokenHash: row.tokenHash,
    expiresAt: row.expiresAt,
    usedAt: row.usedAt,
  };
}

export function createDrizzleAuthRepo(): AuthRepository {
  return {
    async findUserByUniversityId(universityId) {
      const [row] = await db
        .select()
        .from(users)
        .where(eq(users.universityId, universityId))
        .limit(1);
      return row ? mapUser(row) : null;
    },

    async findUserByEmail(email) {
      const [row] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      return row ? mapUser(row) : null;
    },

    async findUserByIdentifier(identifier) {
      const [row] = await db
        .select()
        .from(users)
        .where(
          or(
            eq(users.universityId, identifier),
            eq(users.email, identifier),
          ),
        )
        .limit(1);
      return row ? mapUser(row) : null;
    },

    async createUser(input) {
      const profileRole =
        input.role === "lecturer"
          ? "A lecturer"
          : input.role === "mentor"
            ? "A mentor or alumni"
            : "A student";
      const [row] = await db
        .insert(users)
        .values({
          fullName: input.fullName,
          universityId: input.role === "student" ? input.universityId : null,
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role,
          profileRole,
          profileCompleted: input.role !== "student",
        })
        .returning();
      return mapUser(row);
    },

    async updateLoginFailure(userId, failedLogins, lockedUntil) {
      await db
        .update(users)
        .set({ failedLogins, lockedUntil })
        .where(eq(users.id, userId));
    },

    async resetLoginFailures(userId) {
      await db
        .update(users)
        .set({ failedLogins: 0, lockedUntil: null })
        .where(eq(users.id, userId));
    },

    async markEmailVerified(userId, verifiedAt) {
      await db
        .update(users)
        .set({ emailVerifiedAt: verifiedAt })
        .where(eq(users.id, userId));
    },

    async updatePassword(userId, passwordHash) {
      await db
        .update(users)
        .set({
          passwordHash,
          tokenVersion: sql`${users.tokenVersion} + 1`,
        })
        .where(eq(users.id, userId));
    },

    async createAuthToken(input) {
      const [row] = await db
        .insert(authTokens)
        .values({
          userId: input.userId,
          purpose: input.purpose,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        })
        .returning();
      return mapToken(row);
    },

    async consumeAuthToken(purpose, tokenHash, now) {
      const [row] = await db
        .update(authTokens)
        .set({ usedAt: now })
        .where(
          and(
            eq(authTokens.purpose, purpose),
            eq(authTokens.tokenHash, tokenHash),
            isNull(authTokens.usedAt),
            gt(authTokens.expiresAt, now),
          ),
        )
        .returning();
      return row ? mapToken(row) : null;
    },
  };
}
