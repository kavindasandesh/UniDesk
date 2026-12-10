import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { universityConfig } from "@/config/university";
import { GENERIC_LOGIN_ERROR, logIn, signUp } from "@/lib/api/auth";
import {
  emailSchema,
  fullNameSchema,
  loginIdentifierSchema,
  passwordSchema,
  universityIdSchema,
} from "@/lib/validation/auth";

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const results: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }

  return results;
}

describe("universityId validation", () => {
  it('normalises "en121385" to "EN121385" and passes', () => {
    const result = universityIdSchema.safeParse("en121385");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe("EN121385");
    }
  });

  it('rejects too-short serial "EN12138"', () => {
    expect(universityIdSchema.safeParse("EN12138").success).toBe(false);
  });

  it('rejects too-long serial "EN1213855"', () => {
    expect(universityIdSchema.safeParse("EN1213855").success).toBe(false);
  });

  it('rejects reversed format "121385EN"', () => {
    expect(universityIdSchema.safeParse("121385EN").success).toBe(false);
  });

  it('normalises spaces and hyphens in "EN 121 385" and "EN-121-385" and passes', () => {
    const spaced = universityIdSchema.safeParse("  en 121 385 ");
    const hyphenated = universityIdSchema.safeParse("EN-121-385");

    expect(spaced).toEqual({ success: true, data: "EN121385" });
    expect(hyphenated).toEqual({ success: true, data: "EN121385" });
  });
});

describe("loginIdentifier routing", () => {
  it('routes "EN121385" (no @) to university ID validation', () => {
    const validId = loginIdentifierSchema.safeParse("en121385");
    expect(validId).toEqual({ success: true, data: "EN121385" });

    const invalidId = loginIdentifierSchema.safeParse("EN121");
    expect(invalidId.success).toBe(false);
    if (!invalidId.success) {
      expect(invalidId.error.issues[0]?.message).toContain("university ID");
    }
  });

  it('routes "a@b.com" (contains @) to email validation', () => {
    const validEmail = loginIdentifierSchema.safeParse("  A@B.com ");
    expect(validEmail).toEqual({ success: true, data: "a@b.com" });

    const invalidEmail = loginIdentifierSchema.safeParse("not-valid@");
    expect(invalidEmail.success).toBe(false);
    if (!invalidEmail.success) {
      expect(invalidEmail.error.issues[0]?.message).toContain("email");
    }
  });
});

describe("password validation", () => {
  it("rejects 7-character passwords", () => {
    expect(passwordSchema.safeParse("abcdef1").success).toBe(false);
  });

  it('rejects "abcdefgh" when no digit is present', () => {
    expect(passwordSchema.safeParse("abcdefgh").success).toBe(false);
  });

  it('rejects "12345678" when no letter is present', () => {
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
  });

  it('accepts "abcdefg1"', () => {
    expect(passwordSchema.safeParse("abcdefg1")).toEqual({
      success: true,
      data: "abcdefg1",
    });
  });
});

describe("email and fullName validation", () => {
  it("lowercases uppercase email characters and trims surrounding spaces", () => {
    const parsed = emailSchema.safeParse("   Student.User@UOM.LK   ");
    expect(parsed).toEqual({
      success: true,
      data: "student.user@uom.lk",
    });
  });

  it("trims fullName and enforces 2..80 length bounds", () => {
    expect(fullNameSchema.safeParse("  A ").success).toBe(false);
    expect(fullNameSchema.safeParse("  Kavinda Perera  ")).toEqual({
      success: true,
      data: "Kavinda Perera",
    });
  });
});

describe("university ID pattern single source of truth", () => {
  it("defines the university ID regex pattern only in src/config/university.ts", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const files = collectSourceFiles(srcRoot);
    const patternSource = universityConfig.pattern.source;

    const matchingFiles = files
      .filter((filePath) => readFileSync(filePath, "utf8").includes(patternSource))
      .map((filePath) =>
        path.relative(process.cwd(), filePath).replace(/\\/g, "/"),
      );

    expect(matchingFiles).toEqual(["src/config/university.ts"]);
  });
});

describe("mock auth API", () => {
  it("returns one generic error message for every login failure without leaking passwords", async () => {
    const secretAttempt = "WrongPass99";
    const badPasswordResult = await logIn({
      identifier: "EN121385",
      password: secretAttempt,
    });
    const unknownUserResult = await logIn({
      identifier: "nobody@unidesk.lk",
      password: secretAttempt,
    });

    expect(badPasswordResult).toEqual({
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    });
    expect(unknownUserResult).toEqual({
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    });
    expect(JSON.stringify(badPasswordResult)).not.toContain(secretAttempt);
  });

  it("allows signing up a new student and logging in by ID or email", async () => {
    const created = await signUp({
      fullName: "Tharushi Fernando",
      universityId: "en 123 456",
      email: "  THARUSHI@UOM.LK ",
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
    });

    expect(created.ok).toBe(true);

    const byId = await logIn({
      identifier: "en123456",
      password: "Password123",
    });
    const byEmail = await logIn({
      identifier: "tharushi@uom.lk",
      password: "Password123",
    });

    expect(byId.ok).toBe(true);
    expect(byEmail.ok).toBe(true);
  });
});
