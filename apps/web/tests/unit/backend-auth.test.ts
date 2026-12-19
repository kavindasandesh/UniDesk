import { describe, expect, it, vi } from "vitest";
import {
  GENERIC_LOGIN_ERROR,
  UNVERIFIED_LOGIN_ERROR,
  authenticateWithService,
  requestPasswordResetWithService,
  resetPasswordWithService,
  signUpWithService,
  verifyEmailTokenWithService,
  type AuthRepository,
  type DbAuthTokenRecord,
  type DbUserRecord,
} from "@/lib/auth/service";

function createInMemoryAuthRepo(initialUsers: DbUserRecord[] = []): {
  repo: AuthRepository;
  users: DbUserRecord[];
  tokens: DbAuthTokenRecord[];
} {
  const users: DbUserRecord[] = [...initialUsers];
  const tokens: DbAuthTokenRecord[] = [];
  let seq = 1;

  const repo: AuthRepository = {
    async findUserByUniversityId(universityId) {
      return users.find((u) => u.universityId === universityId) ?? null;
    },
    async findUserByEmail(email) {
      return users.find((u) => u.email === email) ?? null;
    },
    async findUserByIdentifier(identifier) {
      return (
        users.find(
          (u) => u.universityId === identifier || u.email === identifier,
        ) ?? null
      );
    },
    async createUser(input) {
      const record: DbUserRecord = {
        id: `user-${seq++}`,
        fullName: input.fullName,
        universityId: input.universityId,
        email: input.email,
        passwordHash: input.passwordHash,
        role: "student",
        emailVerifiedAt: null,
        failedLogins: 0,
        lockedUntil: null,
        tokenVersion: 0,
      };
      users.push(record);
      return record;
    },
    async updateLoginFailure(userId, failedLogins, lockedUntil) {
      const user = users.find((u) => u.id === userId);
      if (user) {
        user.failedLogins = failedLogins;
        user.lockedUntil = lockedUntil;
      }
    },
    async resetLoginFailures(userId) {
      const user = users.find((u) => u.id === userId);
      if (user) {
        user.failedLogins = 0;
        user.lockedUntil = null;
      }
    },
    async markEmailVerified(userId, verifiedAt) {
      const user = users.find((u) => u.id === userId);
      if (user) {
        user.emailVerifiedAt = verifiedAt;
      }
    },
    async updatePassword(userId, passwordHash) {
      const user = users.find((u) => u.id === userId);
      if (user) {
        user.passwordHash = passwordHash;
        user.tokenVersion += 1;
      }
    },
    async createAuthToken(input) {
      const record: DbAuthTokenRecord = {
        id: `tok-${seq++}`,
        userId: input.userId,
        purpose: input.purpose,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        usedAt: null,
      };
      tokens.push(record);
      return record;
    },
    async consumeAuthToken(purpose, tokenHash, now) {
      const token = tokens.find(
        (t) =>
          t.purpose === purpose &&
          t.tokenHash === tokenHash &&
          t.usedAt === null &&
          t.expiresAt.getTime() > now.getTime(),
      );
      if (!token) return null;
      token.usedAt = now;
      return { ...token };
    },
  };

  return { repo, users, tokens };
}

describe("backend auth service (Step 3b)", () => {
  it("rejects duplicate university ID (case-insensitive) and duplicate email", async () => {
    const { repo } = createInMemoryAuthRepo();
    const sentUrls: string[] = [];
    const emailSender = {
      async sendVerificationEmail({ actionUrl }: { actionUrl: string }) {
        sentUrls.push(actionUrl);
      },
      async sendPasswordResetEmail() {},
    };

    const first = await signUpWithService(
      {
        fullName: "Nimal Perera",
        universityId: "EN121385",
        email: "nimal@uom.lk",
        password: "Password1",
        confirmPassword: "Password1",
        acceptTerms: true,
      },
      { repo, emailSender },
    );
    expect(first.ok).toBe(true);
    expect(sentUrls).toHaveLength(1);

    const dupId = await signUpWithService(
      {
        fullName: "Another Student",
        universityId: "en-121-385",
        email: "other@uom.lk",
        password: "Password1",
        confirmPassword: "Password1",
        acceptTerms: true,
      },
      { repo, emailSender },
    );
    expect(dupId.ok).toBe(true);
    expect(sentUrls).toHaveLength(1);

    const dupEmail = await signUpWithService(
      {
        fullName: "Another Student",
        universityId: "EN999999",
        email: "  NIMAL@UOM.LK ",
        password: "Password1",
        confirmPassword: "Password1",
        acceptTerms: true,
      },
      { repo, emailSender },
    );
    expect(dupEmail.ok).toBe(true);
    expect(sentUrls).toHaveLength(1);
  });

  it("refuses unverified login, allows ID-or-email login after verification, and locks after 5 failures", async () => {
    let nowMs = Date.UTC(2026, 11, 11, 10, 0, 0);
    const now = () => new Date(nowMs);
    const { repo } = createInMemoryAuthRepo();
    let verifyToken = "";
    const emailSender = {
      async sendVerificationEmail({ actionUrl }: { actionUrl: string }) {
        verifyToken = decodeURIComponent(actionUrl.split("token=")[1] ?? "");
      },
      async sendPasswordResetEmail() {},
    };

    await signUpWithService(
      {
        fullName: "Sahan Silva",
        universityId: "EN121",
        email: "sahan@uom.lk",
        password: "Password1",
        confirmPassword: "Password1",
        acceptTerms: true,
      },
      { repo, emailSender, now },
    );

    const unverified = await authenticateWithService(
      { identifier: "en121", password: "Password1" },
      { repo, now },
    );
    expect(unverified).toEqual({ ok: false, error: UNVERIFIED_LOGIN_ERROR });

    const verified = await verifyEmailTokenWithService(verifyToken, {
      repo,
      now,
    });
    expect(verified).toEqual({ ok: true });

    const byId = await authenticateWithService(
      { identifier: "en-121", password: "Password1" },
      { repo, now },
    );
    expect(byId.ok).toBe(true);

    const byEmail = await authenticateWithService(
      { identifier: "  SAHAN@UOM.LK ", password: "Password1" },
      { repo, now },
    );
    expect(byEmail.ok).toBe(true);

    for (let attempt = 1; attempt <= 4; attempt++) {
      const fail = await authenticateWithService(
        { identifier: "EN121", password: "WrongPassword1" },
        { repo, now },
      );
      expect(fail).toEqual({ ok: false, error: GENERIC_LOGIN_ERROR });
    }

    const fifthFail = await authenticateWithService(
      { identifier: "EN121", password: "WrongPassword1" },
      { repo, now },
    );
    expect(fifthFail).toEqual({ ok: false, error: GENERIC_LOGIN_ERROR });

    const lockedEvenWithRightPass = await authenticateWithService(
      { identifier: "sahan@uom.lk", password: "Password1" },
      { repo, now },
    );
    expect(lockedEvenWithRightPass).toEqual({
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    });

    nowMs += 16 * 60 * 1000;
    const unlocked = await authenticateWithService(
      { identifier: "EN121", password: "Password1" },
      { repo, now },
    );
    expect(unlocked.ok).toBe(true);
  });

  it("rejects expired or already-used verification and password-reset tokens", async () => {
    let nowMs = Date.UTC(2026, 11, 11, 10, 0, 0);
    const now = () => new Date(nowMs);
    const { repo } = createInMemoryAuthRepo();
    let verifyToken = "";
    let resetToken = "";
    const emailSender = {
      async sendVerificationEmail({ actionUrl }: { actionUrl: string }) {
        verifyToken = decodeURIComponent(actionUrl.split("token=")[1] ?? "");
      },
      async sendPasswordResetEmail({ actionUrl }: { actionUrl: string }) {
        resetToken = decodeURIComponent(actionUrl.split("token=")[1] ?? "");
      },
    };

    await signUpWithService(
      {
        fullName: "Kasun Fernando",
        universityId: "EN555",
        email: "kasun@uom.lk",
        password: "Password1",
        confirmPassword: "Password1",
        acceptTerms: true,
      },
      { repo, emailSender, now },
    );

    nowMs += 25 * 60 * 60 * 1000;
    const expiredVerify = await verifyEmailTokenWithService(verifyToken, {
      repo,
      now,
    });
    expect(expiredVerify.ok).toBe(false);

    await requestPasswordResetWithService(
      { email: "kasun@uom.lk" },
      { repo, emailSender, now },
    );
    const validReset = await resetPasswordWithService(
      {
        token: resetToken,
        password: "NewPassword1",
        confirmPassword: "NewPassword1",
      },
      { repo, now },
    );
    expect(validReset).toEqual({ ok: true });

    const reusedReset = await resetPasswordWithService(
      {
        token: resetToken,
        password: "NewPassword2",
        confirmPassword: "NewPassword2",
      },
      { repo, now },
    );
    expect(reusedReset.ok).toBe(false);
  });

  it("no environment variable can disable email verification", async () => {
    vi.stubEnv("DISABLE_EMAIL_VERIFICATION", "true");
    vi.stubEnv("DEV_BYPASS_AUTH", "true");
    try {
      const { repo } = createInMemoryAuthRepo();
      const emailSender = {
        async sendVerificationEmail() {},
        async sendPasswordResetEmail() {},
      };

      await signUpWithService(
        {
          fullName: "Nimal Perera",
          universityId: "EN777",
          email: "nimal@uom.lk",
          password: "Password1",
          confirmPassword: "Password1",
          acceptTerms: true,
        },
        { repo, emailSender },
      );

      const res = await authenticateWithService(
        { identifier: "en777", password: "Password1" },
        { repo },
      );
      expect(res).toEqual({ ok: false, error: UNVERIFIED_LOGIN_ERROR });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
