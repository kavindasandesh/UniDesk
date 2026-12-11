"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { createDrizzleAuthRepo } from "@/lib/auth/drizzle-repo";
import {
  GENERIC_LOGIN_ERROR,
  LOCKED_LOGIN_ERROR,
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
  loginSchema,
  type ForgotPasswordFormValues,
  type LoginFormValues,
  type ResetPasswordFormValues,
  type SignUpFormValues,
} from "@/lib/validation/auth";

export type {
  AuthFieldErrors,
  AuthServiceResult as AuthResult,
  LoginField,
  SignUpField,
} from "@/lib/auth/service";

export async function signUp(
  input: SignUpFormValues,
): Promise<AuthServiceResult<SignUpField>> {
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

  try {
    await signIn("credentials", {
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      redirect: false,
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      if (error.code === "locked") {
        return { ok: false, error: LOCKED_LOGIN_ERROR };
      }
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
