import { hash, verify } from "@node-rs/argon2";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type SignUpFormValues,
} from "@/lib/validation/auth";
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
  role: "student" | "admin";
  emailVerifiedAt: Date | null;
  failedLogins: number;
  lockedUntil: Date | null;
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
  role: "student" | "admin";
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
  findValidToken(
    purpose: "verify_email" | "reset_password",
    tokenHash: string,
  ): Promise<DbAuthTokenRecord | null>;
  markTokenUsed(tokenId: string, usedAt: Date): Promise<void>;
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
  | { ok: true; user: PublicAuthUser }
  | { ok: false; error: string; fieldErrors?: AuthFieldErrors<TFields> };

function toPublicUser(user: DbUserRecord): PublicAuthUser {
  return {
    id: user.id,
    fullName: user.fullName,
    universityId: user.universityId,
    email: user.email,
    role: user.role,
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
  if (existingId) {
    return {
      ok: false,
      error: TAKEN_UNIVERSITY_ID_ERROR,
      fieldErrors: { universityId: TAKEN_UNIVERSITY_ID_ERROR },
    };
  }

  const existingEmail = await deps.repo.findUserByEmail(email);
  if (existingEmail) {
    return {
      ok: false,
      error: "An account with this email address already exists.",
      fieldErrors: { email: "This email address is already registered." },
    };
  }

  const passwordHash = await hash(password);
  const created = await deps.repo.createUser({
    fullName,
    universityId,
    email,
    passwordHash,
  });

  const now = (deps.now ?? (() => new Date()))();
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
      error: LOCKED_LOGIN_ERROR,
    };
  }

  const validPassword = await verify(user.passwordHash, parsed.data.password);
  if (!validPassword) {
    const nextFailures = user.failedLogins + 1;
    const lockedUntil =
      nextFailures >= MAX_FAILED_LOGINS
        ? new Date(now.getTime() + LOCKOUT_DURATION_MS)
        : null;
    await deps.repo.updateLoginFailure(user.id, nextFailures, lockedUntil);

    return {
      ok: false,
      error: lockedUntil ? LOCKED_LOGIN_ERROR : GENERIC_LOGIN_ERROR,
    };
  }

  if (!user.emailVerifiedAt) {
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
  const token = await deps.repo.findValidToken("verify_email", tokenHash);

  if (!token || token.usedAt !== null || token.expiresAt.getTime() <= now.getTime()) {
    return {
      ok: false,
      error: "This verification link is invalid or has expired.",
    };
  }

  await deps.repo.markEmailVerified(token.userId, now);
  await deps.repo.markTokenUsed(token.id, now);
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
  const token = await deps.repo.findValidToken("reset_password", tokenHash);

  if (!token || token.usedAt !== null || token.expiresAt.getTime() <= now.getTime()) {
    return {
      ok: false,
      error: "This password reset link is invalid or has expired.",
    };
  }

  const passwordHash = await hash(parsed.data.password);
  await deps.repo.updatePassword(token.userId, passwordHash);
  await deps.repo.resetLoginFailures(token.userId);
  await deps.repo.markTokenUsed(token.id, now);

  return { ok: true };
}
