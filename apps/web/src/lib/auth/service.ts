import { hashPassword, verifyPassword } from "@unidesk/db/password";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type SignUpFormValues,
} from "@unidesk/validation/auth";
import { createAuthToken, hashAuthToken } from "@/lib/auth/tokens";
import type { AuthEmailSender } from "@/lib/email/resend";

export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
export const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

export const GENERIC_LOGIN_ERROR =
  "University ID/email or password is incorrect.";
export const LOCKED_LOGIN_ERROR =
  "Too many failed login attempts. Try again in 15 minutes.";
export const UNVERIFIED_LOGIN_ERROR =
  "Please verify your email address before logging in.";
export const TAKEN_UNIVERSITY_ID_ERROR =
  "This university ID is already registered. If it is yours, log in or reset your password.";

export interface DbUserRecord {
  id: string;
  universityId: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: "student" | "admin" | "super_admin";
  emailVerifiedAt: Date | null;
  failedLogins: number;
  lockedUntil: Date | null;
  tokenVersion: number;
}

export interface DbAuthTokenRecord {
  id: string;
  userId: string;
  purpose: "verify_email" | "reset_password";
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface PublicAuthUser {
  id: string;
  fullName: string;
  universityId: string;
  email: string;
  role: "student" | "admin" | "super_admin";
  tokenVersion?: number;
}

export interface AuthRepository {
  findUserByUniversityId(universityId: string): Promise<DbUserRecord | null>;
  findUserByEmail(email: string): Promise<DbUserRecord | null>;
  findUserByIdentifier(identifier: string): Promise<DbUserRecord | null>;
  createUser(input: {
    fullName: string;
    universityId: string;
    email: string;
    passwordHash: string;
  }): Promise<DbUserRecord>;
  updateLoginFailure(
    userId: string,
    failedLogins: number,
    lockedUntil: Date | null,
  ): Promise<void>;
  resetLoginFailures(userId: string): Promise<void>;
  markEmailVerified(userId: string, verifiedAt: Date): Promise<void>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  createAuthToken(input: {
    userId: string;
    purpose: "verify_email" | "reset_password";
    tokenHash: string;
    expiresAt: Date;
  }): Promise<DbAuthTokenRecord>;
  consumeAuthToken(
    purpose: "verify_email" | "reset_password",
    tokenHash: string,
    now: Date,
  ): Promise<DbAuthTokenRecord | null>;
}

export interface AuthServiceDeps {
  repo: AuthRepository;
  emailSender: AuthEmailSender;
  baseUrl?: string;
  now?: () => Date;
}

export type AuthFieldErrors<TFields extends string> = Partial<
  Record<TFields, string>
>;

export type SignUpField =
  | "fullName"
  | "universityId"
  | "email"
  | "password"
  | "confirmPassword"
  | "acceptTerms";

export type LoginField = "identifier" | "password";

export type AuthServiceResult<TFields extends string = string> =
  | { ok: true; user: PublicAuthUser; verificationSkipped?: boolean }
  | { ok: false; error: string; fieldErrors?: AuthFieldErrors<TFields> };

function isEmailVerificationDisabled(): boolean {
  return process.env.DISABLE_EMAIL_VERIFICATION === "true";
}

function toPublicUser(user: DbUserRecord): PublicAuthUser {
  return {
    id: user.id,
    fullName: user.fullName,
    universityId: user.universityId,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion,
  };
}

function getBaseUrl(override?: string): string {
  return (override ?? process.env.AUTH_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
}

export async function signUpWithService(
  input: SignUpFormValues,
  deps: AuthServiceDeps,
): Promise<AuthServiceResult<SignUpField>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: AuthFieldErrors<SignUpField> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as SignUpField | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      ok: false,
      error: "Please fix the highlighted fields and try again.",
      fieldErrors,
    };
  }

  const { fullName, universityId, email, password } = parsed.data;

  const existingId = await deps.repo.findUserByUniversityId(universityId);
  const existingEmail = await deps.repo.findUserByEmail(email);
  if (existingId || existingEmail) {
    return {
      ok: true,
      user: {
        id: "pending",
        fullName,
        universityId,
        email,
        role: "student",
      },
    };
  }

  const passwordHash = await hashPassword(password);
  const created = await deps.repo.createUser({
    fullName,
    universityId,
    email,
    passwordHash,
  });

  const now = (deps.now ?? (() => new Date()))();
  if (isEmailVerificationDisabled()) {
    await deps.repo.markEmailVerified(created.id, now);
    return {
      ok: true,
      user: toPublicUser(created),
      verificationSkipped: true,
    };
  }

  const { rawToken, tokenHash } = createAuthToken();
  await deps.repo.createAuthToken({
    userId: created.id,
    purpose: "verify_email",
    tokenHash,
    expiresAt: new Date(now.getTime() + VERIFY_TOKEN_TTL_MS),
  });

  const verifyUrl = `${getBaseUrl(deps.baseUrl)}/verify?token=${encodeURIComponent(rawToken)}`;
  await deps.emailSender.sendVerificationEmail({
    to: created.email,
    fullName: created.fullName,
    actionUrl: verifyUrl,
  });

  return {
    ok: true,
    user: toPublicUser(created),
  };
}

export async function authenticateWithService(
  input: LoginFormValues,
  deps: Omit<AuthServiceDeps, "emailSender" | "baseUrl">,
): Promise<AuthServiceResult<LoginField>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  const now = (deps.now ?? (() => new Date()))();
  const user = await deps.repo.findUserByIdentifier(parsed.data.identifier);
  if (!user) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  if (user.lockedUntil && user.lockedUntil.getTime() > now.getTime()) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  const validPassword = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!validPassword) {
    const nextFailures = user.failedLogins + 1;
    const lockedUntil =
      nextFailures >= MAX_FAILED_LOGINS
        ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
        : null;
    await deps.repo.updateLoginFailure(user.id, nextFailures, lockedUntil);

    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  if (!user.emailVerifiedAt && !isEmailVerificationDisabled()) {
    return {
      ok: false,
      error: UNVERIFIED_LOGIN_ERROR,
    };
  }

  if (user.failedLogins > 0 || user.lockedUntil) {
    await deps.repo.resetLoginFailures(user.id);
  }

  return {
    ok: true,
    user: toPublicUser(user),
  };
}

export async function verifyEmailTokenWithService(
  rawToken: string,
  deps: Pick<AuthServiceDeps, "repo" | "now">,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const trimmed = rawToken.trim();
  if (!trimmed) {
    return { ok: false, error: "Verification token is missing." };
  }

  const now = (deps.now ?? (() => new Date()))();
  const tokenHash = hashAuthToken(trimmed);
  const token = await deps.repo.consumeAuthToken("verify_email", tokenHash, now);

  if (!token) {
    return {
      ok: false,
      error: "This verification link is invalid or has expired.",
    };
  }

  await deps.repo.markEmailVerified(token.userId, now);
  return { ok: true };
}

export async function requestPasswordResetWithService(
  input: ForgotPasswordFormValues,
  deps: AuthServiceDeps,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const genericMessage =
    "If an account exists for that email, we've sent a password reset link.";
  const user = await deps.repo.findUserByEmail(parsed.data.email);
  if (!user) {
    return { ok: true, message: genericMessage };
  }

  const now = (deps.now ?? (() => new Date()))();
  const { rawToken, tokenHash } = createAuthToken();
  await deps.repo.createAuthToken({
    userId: user.id,
    purpose: "reset_password",
    tokenHash,
    expiresAt: new Date(now.getTime() + RESET_TOKEN_TTL_MS),
  });

  const resetUrl = `${getBaseUrl(deps.baseUrl)}/reset-password?token=${encodeURIComponent(rawToken)}`;
  await deps.emailSender.sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    actionUrl: resetUrl,
  });

  return { ok: true, message: genericMessage };
}

export async function resetPasswordWithService(
  input: ResetPasswordFormValues,
  deps: Pick<AuthServiceDeps, "repo" | "now">,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Check your password details and try again.",
    };
  }

  const now = (deps.now ?? (() => new Date()))();
  const tokenHash = hashAuthToken(parsed.data.token.trim());
  const token = await deps.repo.consumeAuthToken("reset_password", tokenHash, now);

  if (!token) {
    return {
      ok: false,
      error: "This password reset link is invalid or has expired.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await deps.repo.updatePassword(token.userId, passwordHash);
  await deps.repo.resetLoginFailures(token.userId);

  return { ok: true };
}
