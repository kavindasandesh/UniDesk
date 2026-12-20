"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signUp, type AuthResult, type SignUpField } from "@/lib/api/auth";
import type { PublicAuthUser } from "@/lib/auth/service";
import {
  SIGN_UP_ROLES,
  signUpSchema,
  type SignUpFormValues,
  type SignUpInput,
  type SignUpRole,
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
  "role",
  "fullName",
  "universityId",
  "email",
  "password",
  "confirmPassword",
  "acceptTerms",
];

const ROLE_LABELS: Record<SignUpRole, string> = {
  student: "Student",
  lecturer: "Lecturer",
  mentor: "Mentor",
};

export function SignUpForm({ onRegister = signUp }: SignUpFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<PublicAuthUser | null>(null);
  const [selectedRole, setSelectedRole] = useState<SignUpRole>("student");

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues, unknown, SignUpInput>({
    resolver: zodResolver(signUpSchema),
    shouldFocusError: true,
    defaultValues: {
      role: "student",
      fullName: "",
      universityId: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const isStudent = selectedRole === "student";

  const onSubmit = async (data: SignUpInput) => {
    setServerError(null);
    setCreatedUser(null);

    const result = await onRegister({
      ...data,
      universityId: data.universityId ?? "",
    });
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
    router.push("/check-email");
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
          <span className="font-semibold">{createdUser.fullName}</span>
          {createdUser.universityId ? (
            <>
              {" "}
              (<span className="font-mono">{createdUser.universityId}</span>)
            </>
          ) : null}
          . Check your email to verify your account before logging in.
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <span
          id="signup-role-label"
          className="text-[14px] font-medium text-[var(--text)]"
        >
          I am signing up as
        </span>
        <div
          role="radiogroup"
          aria-labelledby="signup-role-label"
          className="grid grid-cols-3 gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)] p-1"
        >
          {SIGN_UP_ROLES.map((roleOption) => {
            const active = selectedRole === roleOption;
            return (
              <button
                key={roleOption}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={isSubmitting}
                onClick={() => {
                  setSelectedRole(roleOption);
                  setValue("role", roleOption, { shouldValidate: true });
                  if (roleOption !== "student") {
                    setValue("universityId", "");
                    clearErrors("universityId");
                  }
                }}
                className={`min-h-[40px] cursor-pointer rounded-full px-3 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  active
                    ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {ROLE_LABELS[roleOption]}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 items-start gap-4 ${
          isStudent ? "sm:grid-cols-2" : ""
        }`}
      >
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Your Name"
          error={errors.fullName?.message}
          disabled={isSubmitting}
          {...register("fullName")}
        />

        {isStudent && (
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
        )}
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
