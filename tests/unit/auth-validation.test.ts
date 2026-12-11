import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  GENERIC_LOGIN_ERROR,
  TAKEN_UNIVERSITY_ID_ERROR,
  logIn,
  signUp,
} from "@/lib/api/auth";
import { INITIAL_TAKEN_UNIVERSITY_IDS } from "@/lib/mock/users";
import {
  UNIVERSITY_ID_MAX_LENGTH,
  UNIVERSITY_ID_MIN_LENGTH,
  normalizeUniversityId,
} from "@/lib/university-id";
import {
  emailSchema,
  fullNameSchema,
  loginIdentifierSchema,
  loginSchema,
  passwordSchema,
  signUpSchema,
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

describe("normalizeUniversityId & universityIdSchema", () => {
  it("normalises lowercase, mixed case, spaces, and hyphens to uppercase", () => {
    expect(normalizeUniversityId("en121385")).toBe("EN121385");
    expect(normalizeUniversityId("EN121385")).toBe("EN121385");
    expect(normalizeUniversityId("En121385")).toBe("EN121385");
    expect(normalizeUniversityId(" en 121385 ")).toBe("EN121385");
    expect(normalizeUniversityId("en-121-385")).toBe("EN121385");
    expect(normalizeUniversityId("EN121")).toBe("EN121");
  });

  it("enforces min (3) and max (20) length bounds after normalisation", () => {
    expect(UNIVERSITY_ID_MIN_LENGTH).toBe(3);
    expect(UNIVERSITY_ID_MAX_LENGTH).toBe(20);

    expect(universityIdSchema.safeParse("AB").success).toBe(false);
    expect(universityIdSchema.safeParse("ABC")).toEqual({
      success: true,
      data: "ABC",
    });

    const twentyChars = "A1B2C3D4E5F6G7H8I9J0";
    const twentyOneChars = "A1B2C3D4E5F6G7H8I9J0K";
    expect(twentyChars).toHaveLength(20);
    expect(twentyOneChars).toHaveLength(21);

    expect(universityIdSchema.safeParse(twentyChars)).toEqual({
      success: true,
      data: twentyChars,
    });
    expect(universityIdSchema.safeParse(twentyOneChars).success).toBe(false);
  });

  it("rejects non-alphanumeric symbols with a plain message", () => {
    for (const invalid of ["EN/121", "EN_121", "EN@121"]) {
      const result = universityIdSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          "University ID can only contain letters and numbers.",
        );
      }
    }
  });

  it("rejects empty input with a required message", () => {
    const empty = universityIdSchema.safeParse("   ");
    expect(empty.success).toBe(false);
    if (!empty.success) {
      expect(empty.error.issues[0]?.message).toBe("Enter your university ID.");
    }
  });

  it("rejects 10,000-character inputs quickly before mock API execution", () => {
    const huge = "A".repeat(10_000);
    const start = performance.now();
    const idResult = signUpSchema.safeParse({
      fullName: "Kavinda Perera",
      universityId: huge,
      email: "kavinda@uom.lk",
      password: "Password1",
      confirmPassword: "Password1",
      acceptTerms: true,
    });
    const loginResult = loginSchema.safeParse({
      identifier: huge,
      password: "Password1",
    });
    const elapsedMs = performance.now() - start;

    expect(idResult.success).toBe(false);
    expect(loginResult.success).toBe(false);
    expect(elapsedMs).toBeLessThan(100);
  });
});

describe("loginIdentifier routing", () => {
  it('lowercases "A@B.COM" to "a@b.com" and routes to email validation', () => {
    const validEmail = loginIdentifierSchema.safeParse("A@B.COM");
    expect(validEmail).toEqual({ success: true, data: "a@b.com" });

    const invalidEmail = loginIdentifierSchema.safeParse("not-valid@");
    expect(invalidEmail.success).toBe(false);
    if (!invalidEmail.success) {
      expect(invalidEmail.error.issues[0]?.message).toContain("email");
    }
  });

  it('routes "EN121" (no @) to university ID validation and normalises', () => {
    expect(loginIdentifierSchema.safeParse("en121")).toEqual({
      success: true,
      data: "EN121",
    });
    expect(loginIdentifierSchema.safeParse("EN-121 385")).toEqual({
      success: true,
      data: "EN121385",
    });
  });
});

describe("password, email, and fullName validation", () => {
  it("validates password rules", () => {
    expect(passwordSchema.safeParse("abcdef1").success).toBe(false);
    expect(passwordSchema.safeParse("abcdefgh").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse("abcdefg1")).toEqual({
      success: true,
      data: "abcdefg1",
    });
  });

  it("lowercases and trims email and enforces fullName bounds", () => {
    expect(emailSchema.safeParse("   Student.User@UOM.LK   ")).toEqual({
      success: true,
      data: "student.user@uom.lk",
    });
    expect(fullNameSchema.safeParse("  A ").success).toBe(false);
    expect(fullNameSchema.safeParse("  Kavinda Perera  ")).toEqual({
      success: true,
      data: "Kavinda Perera",
    });
  });
});

describe("clean removal of old university config and pattern", () => {
  it("has deleted src/config/university.ts and removed the old fixed regex", () => {
    expect(
      existsSync(path.resolve(process.cwd(), "src/config/university.ts")),
    ).toBe(false);

    const srcRoot = path.resolve(process.cwd(), "src");
    const files = collectSourceFiles(srcRoot);
    for (const filePath of files) {
      const content = readFileSync(filePath, "utf8");
      expect(content).not.toContain("universityConfig");
      expect(content).not.toContain("[A-Z]{2}\\d{3}\\d{3}");
      expect(content).not.toContain("[A-Z]{2}\\d{6}");
    }
  });
});

describe("mock auth API & taken IDs", () => {
  it('includes "EN121385" and "EN121" as taken and rejects "en121385" on sign-up', async () => {
    expect(INITIAL_TAKEN_UNIVERSITY_IDS).toContain("EN121385");
    expect(INITIAL_TAKEN_UNIVERSITY_IDS).toContain("EN121");

    const takenResult = await signUp({
      fullName: "Test Student",
      universityId: "en121385",
      email: "new-student@uom.lk",
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
    });

    expect(takenResult).toEqual({
      ok: false,
      error: TAKEN_UNIVERSITY_ID_ERROR,
      fieldErrors: {
        universityId: TAKEN_UNIVERSITY_ID_ERROR,
      },
    });
  });

  it('finds an account stored as "EN121" when logging in with "en121"', async () => {
    const result = await logIn({
      identifier: "en121",
      password: "UniDesk2026",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.user.universityId).toBe("EN121");
    }
  });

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
});
