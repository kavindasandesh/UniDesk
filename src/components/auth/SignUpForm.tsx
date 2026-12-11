"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { universityConfig } from "@/config/university";
import { signUp, type AuthResult, type SignUpField } from "@/lib/api/auth";
import type { MockUserPublic } from "@/lib/mock/auth";
import {
  signUpSchema,
  type SignUpFormValues,
  type SignUpInput,
} from "@/lib/validation/auth";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormError } from "@/components/ui/FormError";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";

export interface SignUpFormProps {
  onRegister?: (
    values: SignUpFormValues,
  ) => Promise<AuthResult<SignUpField>>;
}

export function SignUpForm({ onRegister = signUp }: SignUpFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<MockUserPublic | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues, unknown, SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      universityId: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const onSubmit = async (data: SignUpInput) => {
    setServerError(null);
    setCreatedUser(null);

    const result = await onRegister(data);
    if (!result.ok) {
      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (message) {
            setError(field as SignUpField, {
              type: "server",
              message,
            });
          }
        }
      }
      setServerError(result.error);
      return;
    }

    setCreatedUser(result.user);
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      <FormError message={serverError} />

      {createdUser && (
        <div
          role="status"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--text)]"
        >
          Account created for{" "}
          <span className="font-semibold">{createdUser.fullName}</span> (
          <span className="font-mono">{createdUser.universityId}</span>).
        </div>
      )}

      <TextField
        label="Full name"
        autoComplete="name"
        placeholder="Kavinda Perera"
        error={errors.fullName?.message}
        disabled={isSubmitting}
        {...register("fullName")}
      />

      <TextField
        label="University ID"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="username"
        mono
        placeholder={universityConfig.example}
        helperText={
          <>
            Example:{" "}
            <span className="font-mono text-[var(--text)]">
              {universityConfig.example}
            </span>{" "}
            (2-letter faculty code followed by 6 digits).
          </>
        }
        error={errors.universityId?.message}
        disabled={isSubmitting}
        {...register("universityId")}
      />

      <TextField
        label="Email address"
        type="email"
        autoCapitalize="none"
        autoComplete="email"
        placeholder="you@university.lk"
        error={errors.email?.message}
        disabled={isSubmitting}
        {...register("email")}
      />

      <PasswordField
        label="Password"
        autoComplete="new-password"
        placeholder="Create a password"
        showLabel="Show password"
        hideLabel="Hide password"
        helperText="8 to 128 characters, with at least one letter and one number."
        error={errors.password?.message}
        disabled={isSubmitting}
        {...register("password")}
      />

      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        showLabel="Show confirm password"
        hideLabel="Hide confirm password"
        error={errors.confirmPassword?.message}
        disabled={isSubmitting}
        {...register("confirmPassword")}
      />

      <Checkbox
        label="I agree to the UniDesk Terms of Service and Privacy Policy."
        error={errors.acceptTerms?.message}
        disabled={isSubmitting}
        {...register("acceptTerms")}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isSubmitting}
        loadingText="Creating account…"
      >
        Create account
      </Button>
    </form>
  );
}
