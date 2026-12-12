import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@unidesk/db";
import { adminSessions, users } from "@unidesk/db/schema";
import { sha256 } from "@/lib/crypto";

const SESSION_COOKIE = "ud_admin_session";
const IDLE_MS = 30 * 60 * 1000;
const ABSOLUTE_MS = 12 * 60 * 60 * 1000;

export interface AdminSession {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: "admin" | "super_admin";
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const now = new Date();
  const [row] = await db
    .select({
      sessionId: adminSessions.id,
      userId: users.id,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      createdAt: adminSessions.createdAt,
      lastSeenAt: adminSessions.lastSeenAt,
      expiresAt: adminSessions.expiresAt,
    })
    .from(adminSessions)
    .innerJoin(users, eq(adminSessions.userId, users.id))
    .where(
      and(
        eq(adminSessions.tokenHash, sha256(token)),
        isNull(adminSessions.revokedAt),
        gt(adminSessions.expiresAt, now),
      ),
    )
    .limit(1);

  if (
    !row ||
    (row.role !== "admin" && row.role !== "super_admin") ||
    now.getTime() - row.lastSeenAt.getTime() > IDLE_MS ||
    now.getTime() - row.createdAt.getTime() > ABSOLUTE_MS
  ) {
    if (row) {
      await db
        .update(adminSessions)
        .set({ revokedAt: now })
        .where(eq(adminSessions.id, row.sessionId));
    }
    return null;
  }

  await db
    .update(adminSessions)
    .set({ lastSeenAt: now })
    .where(eq(adminSessions.id, row.sessionId));

  return {
    id: row.sessionId,
    userId: row.userId,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
  };
}

export async function setAdminSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: Math.floor(ABSOLUTE_MS / 1000),
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
