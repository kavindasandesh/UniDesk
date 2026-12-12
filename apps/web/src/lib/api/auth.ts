"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { createDrizzleAuthRepo } from "@/lib/auth/drizzle-repo";
import { checkPostgresRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import {
  GENERIC_LOGIN_ERROR,
  UNVERIFIED_LOGIN_ERROR,
  requestPasswordResetWithService,
  resetPasswordWithService,
  signUpWithService,
  type AuthServiceResult,
  type LoginField,
  type SignUpField,
} from "@/lib/auth/service";
import { resendAuthEmailSender } from "@/lib/email/resend";
import {
  forgotPasswordSchema,
  loginSchema,
  signUpSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type SignUpFormValues,
} from "@unidesk/validation/auth";

export type {
  AuthFieldErrors,
  AuthServiceResult as AuthResult,
  LoginField,
  SignUpField,
} from "@/lib/auth/service";

export async function signUp(
  input: SignUpFormValues,
): Promise<AuthServiceResult<SignUpField>> {
  const parsed = signUpSchema.safeParse(input);
  if (parsed.success) {
    const ip = await getClientIp();
    const [ipAllowed, emailAllowed] = await Promise.all([
      checkPostgresRateLimit({
        key: `signup:ip:${ip}`,
        max: 10,
        windowMs: 60 * 60_000,
      }),
      checkPostgresRateLimit({
        key: `signup:email:${parsed.data.email}`,
        max: 5,
        windowMs: 60 * 60_000,
      }),
    ]);
    if (!ipAllowed || !emailAllowed) {
      return {
        ok: false,
        error: "Too many sign-up attempts. Please try again later.",
      };
    }
  }

  return signUpWithService(input, {
    repo: createDrizzleAuthRepo(),
    emailSender: resendAuthEmailSender,
  });
}

export async function logIn(
  input: LoginFormValues,
): Promise<AuthServiceResult<LoginField>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: GENERIC_LOGIN_ERROR,
    };
  }

  const ip = await getClientIp();
  const [ipAllowed, idAllowed] = await Promise.all([
    checkPostgresRateLimit({
      key: `login:ip:${ip}`,
      max: 20,
      windowMs: 15 * 60_000,
    }),
    checkPostgresRateLimit({
      key: `login:id:${parsed.data.identifier}`,
      max: 10,
      windowMs: 15 * 60_000,
    }),
  ]);
  if (!ipAllowed || !idAllowed) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  try {
    await signIn("credentials", {
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      if (error.code === "unverified") {
        return { ok: false, error: UNVERIFIED_LOGIN_ERROR };
      }
      return { ok: false, error: GENERIC_LOGIN_ERROR };
    }
    if (error instanceof AuthError) {
      return { ok: false, error: GENERIC_LOGIN_ERROR };
    }
    throw error;
  }

  const repo = createDrizzleAuthRepo();
  const user = await repo.findUserByIdentifier(parsed.data.identifier);
  if (!user) {
    return { ok: false, error: GENERIC_LOGIN_ERROR };
  }

  redirect("/dashboard");
}

export async function requestPasswordReset(
  input: ForgotPasswordFormValues,
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (parsed.success) {
    const ip = await getClientIp();
    const [ipAllowed, emailAllowed] = await Promise.all([
      checkPostgresRateLimit({
        key: `reset:ip:${ip}`,
        max: 10,
        windowMs: 15 * 60_000,
      }),
      checkPostgresRateLimit({
        key: `reset:email:${parsed.data.email}`,
        max: 3,
        windowMs: 15 * 60_000,
      }),
    ]);
    if (!ipAllowed || !emailAllowed) {
      return {
        ok: true,
        message:
          "If an account exists for that email, we've sent a password reset link.",
      };
    }
  }

  return requestPasswordResetWithService(input, {
    repo: createDrizzleAuthRepo(),
    emailSender: resendAuthEmailSender,
  });
}

export async function resetPassword(
  input: ResetPasswordFormValues,
): Promise<{ ok: true } | { ok: false; error: string }> {
  return resetPasswordWithService(input, {
    repo: createDrizzleAuthRepo(),
  });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
