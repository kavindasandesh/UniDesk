import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256 } from "../src/lib/crypto";

const mockState = vi.hoisted(() => ({
  session: null as {
    id: string;
    userId: string;
    email: string;
    fullName: string;
    role: "admin" | "super_admin";
  } | null,
  cookieToken: undefined as string | undefined,
  selectQueue: [] as unknown[][],
  insertAuditCount: 0,
  updateCalls: 0,
  insertCalls: 0,
  deleteCalls: 0,
  argon2VerifyResult: true,
  lastWhereQueries: [] as unknown[],
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      name === "ud_admin_session" && mockState.cookieToken
        ? { value: mockState.cookieToken }
        : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  })),
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "127.0.0.1" })),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("@unidesk/db/password", () => ({
  hashPassword: vi.fn(async (pw: string) => `hashed:${pw}`),
  verifyPassword: vi.fn(async () => mockState.argon2VerifyResult),
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: vi.fn(async () => ({ error: null })),
    };
  },
}));

vi.mock("@/lib/pending", () => ({
  getPendingLogin: vi.fn(async () => null),
  setPendingLogin: vi.fn(async () => {}),
  clearPendingLogin: vi.fn(async () => {}),
}));

function makeDbProxy() {
  const nextResult = () => mockState.selectQueue.shift() ?? [];
  const makeSelectChain = () => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      leftJoin: () => chain,
      where: (q: unknown) => {
        mockState.lastWhereQueries.push(q);
        return chain;
      },
      orderBy: () => chain,
      limit: async () => nextResult(),
      for: async () => nextResult(),
      then: (resolve: (value: unknown) => void) => resolve(nextResult()),
    };
    return chain;
  };

  const makeInsertChain = (tableName?: string) => {
    const chain: Record<string, unknown> = {
      values: (vals: Record<string, unknown>) => {
        mockState.insertCalls += 1;
        if (tableName === "audit_logs" || "action" in vals) {
          mockState.insertAuditCount += 1;
        }
        return chain;
      },
      onConflictDoNothing: () => chain,
      onConflictDoUpdate: () => chain,
      returning: async () => nextResult(),
      then: (resolve: (value: unknown) => void) => resolve(nextResult()),
    };
    return chain;
  };

  const makeUpdateChain = () => {
    const chain: Record<string, unknown> = {
      set: () => {
        mockState.updateCalls += 1;
        return chain;
      },
      where: () => chain,
      returning: async () => nextResult(),
      then: (resolve: (value: unknown) => void) => resolve(nextResult()),
    };
    return chain;
  };

  const makeDeleteChain = () => {
    const chain: Record<string, unknown> = {
      where: () => {
        mockState.deleteCalls += 1;
        return chain;
      },
      then: (resolve: (value: unknown) => void) => resolve(undefined),
    };
    return chain;
  };

  const dbObj: {
    select: () => ReturnType<typeof makeSelectChain>;
    insert: (tbl?: { _?: { name?: string } }) => ReturnType<typeof makeInsertChain>;
    update: () => ReturnType<typeof makeUpdateChain>;
    delete: () => ReturnType<typeof makeDeleteChain>;
    transaction: <T>(fn: (tx: typeof dbObj) => Promise<T>) => Promise<T>;
  } = {
    select: () => makeSelectChain(),
    insert: (tbl?: { _?: { name?: string } }) =>
      makeInsertChain(tbl?._?.name),
    update: () => makeUpdateChain(),
    delete: () => makeDeleteChain(),
    transaction: async <T>(fn: (tx: typeof dbObj) => Promise<T>) => fn(dbObj),
  };
  return dbObj;
}

vi.mock("@unidesk/db", () => ({
  db: makeDbProxy(),
}));

import {
  changeAdminPassword,
  resetAdminTotp,
  signOutAllAdminSessions,
} from "../src/lib/account-actions";
import { beginAdminLogin } from "../src/lib/actions";
import {
  acceptAdminInvite,
  actOnAdmin,
  inviteAdmin,
} from "../src/lib/admin-actions";
import { actOnReport } from "../src/lib/report-actions";
import { getAdminSession } from "../src/lib/session";
import { updateSettings } from "../src/lib/settings-actions";
import { actOnUser } from "../src/lib/user-actions";
import {
  changeAdminVacancyStatus,
  createAdminVacancy,
  updateAdminVacancy,
} from "../src/lib/vacancy-actions";

const ADMIN_SESSION = {
  id: "sess-1",
  userId: "00000000-0000-4000-8000-000000000001",
  email: "admin@unidesk.lk",
  fullName: "Admin User",
  role: "admin" as const,
};

const SUPER_ADMIN_SESSION = {
  ...ADMIN_SESSION,
  role: "super_admin" as const,
};

describe("admin security unit tests", () => {
  beforeEach(() => {
    mockState.session = null;
    mockState.cookieToken = undefined;
    mockState.selectQueue = [];
    mockState.insertAuditCount = 0;
    mockState.updateCalls = 0;
    mockState.insertCalls = 0;
    mockState.deleteCalls = 0;
    mockState.argon2VerifyResult = true;
    mockState.lastWhereQueries = [];
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-12T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("role gating (table-driven)", () => {
    const validUuid = "00000000-0000-4000-8000-000000000099";
    const vacancyFd = new FormData();
    vacancyFd.set("title", "Backend Intern");
    vacancyFd.set("company", "WSO2");
    vacancyFd.set("type", "Internship");
    vacancyFd.set("description", "Build backend services.");
    vacancyFd.set("applyUrl", "https://example.com/apply");

    const superAdminOnlyCases: Array<{
      name: string;
      run: () => Promise<{ ok: boolean; error?: string }>;
    }> = [
      {
        name: "inviteAdmin",
        run: () => inviteAdmin({ email: "new@unidesk.lk", role: "admin" }),
      },
      {
        name: "actOnAdmin",
        run: () =>
          actOnAdmin({
            userId: validUuid,
            action: "revoke",
            reason: "Security review",
            password: "Password1234",
          }),
      },
      {
        name: "updateSettings",
        run: () =>
          updateSettings({
            maintenanceEnabled: false,
            maintenanceMessage: "",
            announcementEnabled: false,
            announcementMessage: "",
            careerHub: true,
            projects: false,
            events: false,
            resources: false,
            news: false,
            gpa: false,
            play: false,
            studio: false,
          }),
      },
    ];

    it.each(superAdminOnlyCases)(
      "rejects admin role for super_admin action $name",
      async ({ run }) => {
        mockState.session = ADMIN_SESSION;
        mockState.cookieToken = "raw-token";
        // getAdminSession DB lookup returns admin role
        mockState.selectQueue.push([
          {
            sessionId: ADMIN_SESSION.id,
            userId: ADMIN_SESSION.userId,
            email: ADMIN_SESSION.email,
            fullName: ADMIN_SESSION.fullName,
            role: "admin",
            createdAt: new Date(),
            lastSeenAt: new Date(),
            expiresAt: new Date(Date.now() + 3600_000),
          },
        ]);

        const res = await run();
        expect(res.ok).toBe(false);
        expect(mockState.insertAuditCount).toBe(0);
      },
    );

    const adminActionCases: Array<{
      name: string;
      run: () => Promise<{ ok: boolean; error?: string }>;
    }> = [
      {
        name: "createAdminVacancy",
        run: () => createAdminVacancy(vacancyFd),
      },
      {
        name: "updateAdminVacancy",
        run: () => updateAdminVacancy(validUuid, vacancyFd),
      },
      {
        name: "changeAdminVacancyStatus",
        run: () =>
          changeAdminVacancyStatus({ id: validUuid, status: "published" }),
      },
      {
        name: "actOnReport",
        run: () =>
          actOnReport({
            reportId: validUuid,
            action: "dismiss",
            note: "Reviewed",
          }),
      },
      {
        name: "actOnUser",
        run: () =>
          actOnUser({
            userId: validUuid,
            action: "suspend",
            reason: "Violation",
          }),
      },
      {
        name: "changeAdminPassword",
        run: () =>
          changeAdminPassword({
            currentPassword: "OldPassword123",
            newPassword: "NewPassword1234",
          }),
      },
      {
        name: "resetAdminTotp",
        run: () => resetAdminTotp({ password: "OldPassword123", code: "123456" }),
      },
      {
        name: "signOutAllAdminSessions",
        run: () => signOutAllAdminSessions(),
      },
      ...superAdminOnlyCases,
    ];

    it.each(adminActionCases)(
      "rejects student/unauthenticated session for admin action $name",
      async ({ run }) => {
        // Student role in DB should be rejected by getAdminSession
        mockState.cookieToken = "student-token";
        mockState.selectQueue.push([
          {
            sessionId: "sess-stu",
            userId: validUuid,
            email: "student@uom.lk",
            fullName: "Student",
            role: "student",
            createdAt: new Date(),
            lastSeenAt: new Date(),
            expiresAt: new Date(Date.now() + 3600_000),
          },
        ]);

        const res = await run();
        expect(res.ok).toBe(false);
        expect(mockState.insertAuditCount).toBe(0);
      },
    );
  });

  describe("audit atomicity", () => {
    it("writes exactly one audit row on success and zero on failure across modules", async () => {
      mockState.cookieToken = "super-token";
      const validUuid = "00000000-0000-4000-8000-000000000088";

      // 1. Failed vacancy status update (missing vacancy -> 0 audit rows)
      mockState.selectQueue.push(
        [
          {
            sessionId: SUPER_ADMIN_SESSION.id,
            userId: SUPER_ADMIN_SESSION.userId,
            email: SUPER_ADMIN_SESSION.email,
            fullName: SUPER_ADMIN_SESSION.fullName,
            role: "super_admin",
            createdAt: new Date(),
            lastSeenAt: new Date(),
            expiresAt: new Date(Date.now() + 3600_000),
          },
        ],
        [],
      );
      const failVac = await changeAdminVacancyStatus({
        id: validUuid,
        status: "published",
      });
      expect(failVac.ok).toBe(false);
      expect(mockState.insertAuditCount).toBe(0);

      // 2. Successful settings update (writes 1 audit row)
      mockState.selectQueue.push(
        [
          {
            sessionId: SUPER_ADMIN_SESSION.id,
            userId: SUPER_ADMIN_SESSION.userId,
            email: SUPER_ADMIN_SESSION.email,
            fullName: SUPER_ADMIN_SESSION.fullName,
            role: "super_admin",
            createdAt: new Date(),
            lastSeenAt: new Date(),
            expiresAt: new Date(Date.now() + 3600_000),
          },
        ],
        [{ key: "maintenance_mode", value: { enabled: false, message: "" } }],
      );
      const okSettings = await updateSettings({
        maintenanceEnabled: false,
        maintenanceMessage: "",
        announcementEnabled: false,
        announcementMessage: "",
        careerHub: true,
        projects: false,
        events: false,
        resources: false,
        news: false,
        gpa: false,
        play: false,
        studio: false,
      });
      expect(okSettings.ok).toBe(true);
      expect(mockState.insertAuditCount).toBe(1);
    });
  });

  describe("sessions", () => {
    it("enforces 30-minute idle timeout, 12-hour absolute timeout, and hashes tokens", async () => {
      const rawToken = "secret-admin-session-token";
      mockState.cookieToken = rawToken;
      const now = Date.now();

      // Idle > 30 minutes
      mockState.selectQueue.push([
        {
          sessionId: "s-idle",
          userId: ADMIN_SESSION.userId,
          email: ADMIN_SESSION.email,
          fullName: ADMIN_SESSION.fullName,
          role: "admin",
          createdAt: new Date(now - 60 * 60 * 1000),
          lastSeenAt: new Date(now - 31 * 60 * 1000),
          expiresAt: new Date(now + 10 * 60 * 60 * 1000),
        },
      ]);
      expect(await getAdminSession()).toBeNull();
      expect(mockState.updateCalls).toBe(1); // revokedAt set
      expect(inspect(mockState.lastWhereQueries, { depth: 4 })).not.toContain(
        rawToken,
      );
      expect(sha256(rawToken)).toHaveLength(64);

      // Absolute > 12 hours
      mockState.selectQueue.push([
        {
          sessionId: "s-abs",
          userId: ADMIN_SESSION.userId,
          email: ADMIN_SESSION.email,
          fullName: ADMIN_SESSION.fullName,
          role: "admin",
          createdAt: new Date(now - (12 * 60 + 1) * 60 * 1000),
          lastSeenAt: new Date(now - 1000),
          expiresAt: new Date(now + 60 * 60 * 1000),
        },
      ]);
      expect(await getAdminSession()).toBeNull();
    });
  });

  describe("re-auth and invites", () => {
    it("rejects destructive report actions without valid password confirmation", async () => {
      mockState.cookieToken = "admin-token";
      mockState.argon2VerifyResult = false;
      const reportId = "00000000-0000-4000-8000-000000000077";

      mockState.selectQueue.push(
        [
          {
            sessionId: ADMIN_SESSION.id,
            userId: ADMIN_SESSION.userId,
            email: ADMIN_SESSION.email,
            fullName: ADMIN_SESSION.fullName,
            role: "admin",
            createdAt: new Date(),
            lastSeenAt: new Date(),
            expiresAt: new Date(Date.now() + 3600_000),
          },
        ],
        [{ passwordHash: "hashed:correct" }],
      );

      const res = await actOnReport({
        reportId,
        action: "delete_vacancy",
        note: "Spam vacancy",
        password: "WrongPassword123",
      });
      expect(res.ok).toBe(false);
      expect(mockState.insertAuditCount).toBe(0);
    });

    it("rejects expired or reused invite tokens", async () => {
      const fd = new FormData();
      fd.set("token", "expired-or-reused-token");
      fd.set("fullName", "Invited Admin");
      fd.set("password", "StrongPassword1234");
      fd.set("confirmPassword", "StrongPassword1234");

      mockState.selectQueue.push([]); // no matching unused, non-expired invite
      const res = await acceptAdminInvite(fd);
      expect(res.ok).toBe(false);
    });
  });

  describe("login rate limit and generic error", () => {
    it("blocks 6th failed attempt in 15 minutes and returns generic error", async () => {
      const fd = new FormData();
      fd.set("email", "admin@unidesk.lk");
      fd.set("password", "WrongPass123");

      // 5+ prior identifier failures
      mockState.selectQueue.push([{ count: 5 }], [{ count: 1 }]);
      const res = await beginAdminLogin(fd);
      expect(res).toEqual({
        ok: false,
        error: "Email, password, or code is incorrect.",
      });
    });
  });
});
