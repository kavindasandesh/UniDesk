"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signUp, type AuthResult, type SignUpField } from "@/lib/api/auth";
import type { PublicAuthUser } from "@/lib/auth/service";
import {
  signUpSchema,
  type SignUpFormValues,
  type SignUpInput,
} from "@unidesk/validation/auth";
import { Button } from "@unidesk/ui/Button";
import { Checkbox } from "@unidesk/ui/Checkbox";
import { FormError } from "@unidesk/ui/FormError";
import { PasswordField } from "@unidesk/ui/PasswordField";
import { TextField } from "@unidesk/ui/TextField";

export interface SignUpFormProps {
  onRegister?: (
    values: SignUpFormValues,
  ) => Promise<AuthResult<SignUpField>>;
}

const SIGNUP_FIELD_ORDER: readonly SignUpField[] = [
  "fullName",
  "universityId",
  "email",
  "password",
  "confirmPassword",
  "acceptTerms",
];

export function SignUpForm({ onRegister = signUp }: SignUpFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<PublicAuthUser | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues, unknown, SignUpInput>({
    resolver: zodResolver(signUpSchema),
    shouldFocusError: true,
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
        let firstInvalidField: SignUpField | null = null;
        for (const field of SIGNUP_FIELD_ORDER) {
          const message = result.fieldErrors[field];
          if (message) {
            setError(field, {
              type: "server",
              message,
            });
            if (!firstInvalidField) {
              firstInvalidField = field;
            }
          }
        }
        if (firstInvalidField) {
          setFocus(firstInvalidField);
        }
      }
      setServerError(result.error);
      return;
    }

    setCreatedUser(result.user);
    router.push(result.verificationSkipped ? "/login" : "/check-email");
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
          aria-live="polite"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-[14px] text-[var(--text)]"
        >
          Account created for{" "}
          <span className="font-semibold">{createdUser.fullName}</span> (
          <span className="font-mono">{createdUser.universityId}</span>). Check
          your email to verify your account before logging in.
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Your Name"
          error={errors.fullName?.message}
          disabled={isSubmitting}
          {...register("fullName")}
        />

        <TextField
          label="University ID / Registration No"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="username"
          mono
          placeholder="yyxxxxxx"
          error={errors.universityId?.message}
          disabled={isSubmitting}
          {...register("universityId")}
        />
      </div>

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

      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 whitespace-pre-line">
        <PasswordField
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          showLabel="Show password"
          hideLabel="Hide password"
          helperText={
            "8 - 128 characters" + 
            "\nat least one letter and one number"
          }
          error={errors.password?.message}
          disabled={isSubmitting}
          {...register("password")}
        />

        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter password"
          showLabel="Show confirm password"
          hideLabel="Hide confirm password"
          error={errors.confirmPassword?.message}
          disabled={isSubmitting}
          {...register("confirmPassword")}
        />
      </div>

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
        loadingText="Creating Your Account…"
      >
        Create Account
      </Button>
    </form>
  );
}
