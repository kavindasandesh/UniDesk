"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { logIn, type AuthResult, type LoginField } from "@/lib/api/auth";
import type { MockUserPublic } from "@/lib/mock/users";
import {
  loginSchema,
  type LoginFormValues,
  type LoginInput,
} from "@/lib/validation/auth";
import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";

export interface LoginFormProps {
  onAuthenticate?: (
    values: LoginFormValues,
  ) => Promise<AuthResult<LoginField>>;
}

export function LoginForm({ onAuthenticate = logIn }: LoginFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [authenticatedUser, setAuthenticatedUser] =
    useState<MockUserPublic | null>(null);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues, unknown, LoginInput>({
    resolver: zodResolver(loginSchema),
    shouldFocusError: true,
    defaultValues: {
      identifier: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    setAuthenticatedUser(null);

    const result = await onAuthenticate(data);
    if (!result.ok) {
      setServerError(result.error);
      setFocus("identifier");
      return;
    }

    setAuthenticatedUser(result.user);
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <FormError message={serverError} />

      {authenticatedUser && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--text)]"
        >
          Signed in as{" "}
          <span className="font-semibold">{authenticatedUser.fullName}</span> (
          <span className="font-mono">{authenticatedUser.universityId}</span>).
        </div>
      )}

      <TextField
        label="University ID or email"
        inputMode="text"
        autoComplete="username"
        placeholder="EN121385 or you@university.lk"
        helperText="Enter your university ID (upper or lower case) or your registered email."
        error={errors.identifier?.message}
        disabled={isSubmitting}
        {...register("identifier")}
      />

      <PasswordField
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        error={errors.password?.message}
        disabled={isSubmitting}
        {...register("password")}
      />

      <div className="flex justify-end">
        <Link
          href="/forgot-password"
          className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-[8px] px-2 text-[14px] font-medium text-[var(--text)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          Forgot password?
        </Link>
      </div>

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isSubmitting}
        loadingText="Logging in…"
      >
        Log in
      </Button>
    </form>
  );
}
