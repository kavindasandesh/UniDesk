import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";
import { hashPassword } from "@unidesk/db/password";

const DB_URL =
  process.env.DATABASE_URL ??
  "postgresql://unidesk:unidesk_dev@localhost:5432/unidesk";

const testState = vi.hoisted(() => ({
  cookieToken: undefined as string | undefined,
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      name === "ud_admin_session" && testState.cookieToken
        ? { value: testState.cookieToken }
        : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  })),
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "127.0.0.10" })),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

import { beginAdminLogin } from "../src/lib/actions";
import { sha256 } from "../src/lib/crypto";
import { getAdminSession } from "../src/lib/session";
import { actOnUser } from "../src/lib/user-actions";

describe.skipIf(!process.env.DATABASE_URL)(
  "admin Postgres integration tests",
  () => {
  let pool: Pool;
  const studentId = randomUUID();
  const adminId = randomUUID();
  const studentSessionToken = `stu-sess-${randomUUID()}`;

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    pool = new Pool({ connectionString: DB_URL });

    const pwHash = await hashPassword("IntegrationPass123!");
    await pool.query(
      `INSERT INTO users (id, university_id, email, full_name, password_hash, role, email_verified_at)
       VALUES ($1, $2, $3, 'Integration Student', $4, 'student', now()),
              ($5, $6, $7, 'Integration Admin', $4, 'admin', now())`,
      [
        studentId,
        `INTSTU${studentId.slice(0, 6).toUpperCase()}`,
        `int-student-${studentId.slice(0, 8)}@uom.lk`,
        pwHash,
        adminId,
        `INTADM${adminId.slice(0, 6).toUpperCase()}`,
        `int-admin-${adminId.slice(0, 8)}@unidesk.lk`,
      ],
    );

    await pool.query(
      `INSERT INTO admin_sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, now() + interval '1 hour')`,
      [studentId, sha256(studentSessionToken)],
    );
  });

  afterAll(async () => {
    if (pool) {
      await pool.query(`DELETE FROM admin_login_attempts WHERE ip_hash = $1`, [
        sha256("127.0.0.10"),
      ]);
      await pool.query(`DELETE FROM admin_sessions WHERE user_id IN ($1, $2)`, [
        studentId,
        adminId,
      ]);
      await pool.query(`DELETE FROM users WHERE id = $1`, [studentId]);
      await pool.end();
    }
  });

  it("blocks UPDATE and DELETE on audit_logs via database trigger", async () => {
    const { rows } = await pool.query<{ id: string }>(
      `INSERT INTO audit_logs (actor_id, action, target_type, target_id, reason)
       VALUES ($1::uuid, 'integration.test', 'user', $2::text, 'Trigger test')
       RETURNING id`,
      [adminId, adminId],
    );
    const logId = rows[0]?.id;
    expect(logId).toBeDefined();

    await expect(
      pool.query(`UPDATE audit_logs SET reason = 'tampered' WHERE id = $1`, [
        logId,
      ]),
    ).rejects.toThrow(/audit_logs is append-only/i);

    await expect(
      pool.query(`DELETE FROM audit_logs WHERE id = $1`, [logId]),
    ).rejects.toThrow(/audit_logs is append-only/i);
  });

  it("rejects student session cookie in getAdminSession and admin server actions", async () => {
    testState.cookieToken = studentSessionToken;
    expect(await getAdminSession()).toBeNull();

    const res = await actOnUser({
      userId: studentId,
      action: "suspend",
      reason: "Unauthorized attempt",
    });
    expect(res).toEqual({ ok: false, error: "Forbidden." });
  });

  it("returns generic error on wrong password and locks after 5 failed attempts with audit entry", async () => {
    const adminEmail = `int-admin-${adminId.slice(0, 8)}@unidesk.lk`;
    for (let i = 1; i <= 5; i += 1) {
      const fd = new FormData();
      fd.set("email", adminEmail);
      fd.set("password", "WrongPassword999!");
      const res = await beginAdminLogin(fd);
      expect(res).toEqual({
        ok: false,
        error: "Email, password, or code is incorrect.",
      });
    }

    // 6th attempt even with right password is still locked and returns generic error
    const sixth = new FormData();
    sixth.set("email", adminEmail);
    sixth.set("password", "IntegrationPass123!");
    expect(await beginAdminLogin(sixth)).toEqual({
      ok: false,
      error: "Email, password, or code is incorrect.",
    });

    const { rows } = await pool.query<{ action: string }>(
      `SELECT action FROM audit_logs WHERE target_id = $1 AND action = 'admin.login.locked'`,
      [adminId],
    );
    expect(rows.length).toBeGreaterThanOrEqual(1);
  });
});
