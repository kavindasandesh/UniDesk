"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { TextField } from "@/components/ui/TextField";
import { requestPasswordReset } from "@/lib/api/auth";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setServerError(null);
    setStatusMessage(null);
    const result = await requestPasswordReset(data);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    setStatusMessage(result.message);
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <FormError message={serverError} />

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--text)]"
        >
          {statusMessage}
        </div>
      )}

      <TextField
        label="Email address"
        type="email"
        autoCapitalize="none"
        autoComplete="email"
        placeholder="you@university.lk"
        helperText="We'll send a 1 hour password reset link if an account matches."
        error={errors.email?.message}
        disabled={isSubmitting}
        {...register("email")}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isSubmitting}
        loadingText="Sending reset link…"
      >
        Send Reset Link
      </Button>

      <div className="flex justify-center">
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center px-2 text-[14px] font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          Back to log In
        </Link>
      </div>
    </form>
  );
}
