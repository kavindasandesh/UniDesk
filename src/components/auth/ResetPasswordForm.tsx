"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { PasswordField } from "@/components/ui/PasswordField";
import { resetPassword } from "@/lib/api/auth";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/validation/auth";

export function ResetPasswordForm({ token }: { token: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token,
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: ResetPasswordFormValues) => {
    setServerError(null);
    const result = await resetPassword(data);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <div
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--text)]"
        >
          Password updated. You can now log in with your new password.
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          Log In
        </Link>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <input type="hidden" {...register("token")} />
      <FormError message={serverError} />

      <PasswordField
        label="New password"
        autoComplete="new-password"
        placeholder="Create a new password"
        showLabel="Show password"
        hideLabel="Hide password"
        helperText="8 to 128 characters (at least one letter and one number)"
        error={errors.password?.message}
        disabled={isSubmitting}
        {...register("password")}
      />

      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        showLabel="Show confirm password"
        hideLabel="Hide confirm password"
        error={errors.confirmPassword?.message}
        disabled={isSubmitting}
        {...register("confirmPassword")}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isSubmitting}
        loadingText="Updating password…"
      >
        Update Password
      </Button>
    </form>
  );
}
