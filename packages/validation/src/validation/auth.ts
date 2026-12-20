import { z } from "zod";
import {
  normalizeUniversityId,
  validateUniversityId,
} from "../university-id";

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Full name must be at least 2 characters.")
  .max(80, "Full name must be 80 characters or fewer.");

export const universityIdSchema = z
  .string()
  .superRefine((raw, ctx) => {
    const result = validateUniversityId(raw);
    if (!result.ok) {
      ctx.addIssue({
        code: "custom",
        message: result.message,
      });
    }
  })
  .transform((raw) => normalizeUniversityId(raw));

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "Email address must be 254 characters or fewer.")
  .email("Enter a valid email address.");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password must be 128 characters or fewer.")
  .refine((value) => /[A-Za-z]/.test(value), {
    message: "Password must include at least one letter.",
  })
  .refine((value) => /\d/.test(value), {
    message: "Password must include at least one number.",
  });

export const loginIdentifierSchema = z
  .string()
  .superRefine((raw, ctx) => {
    if (raw.length > 254) {
      ctx.addIssue({
        code: "custom",
        message: "University ID or email is too long.",
      });
      return;
    }

    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "Enter your university ID or email address.",
      });
      return;
    }

    if (trimmed.includes("@")) {
      const result = emailSchema.safeParse(raw);
      if (!result.success) {
        for (const issue of result.error.issues) {
          ctx.addIssue({
            code: "custom",
            message: issue.message,
          });
        }
      }
      return;
    }

    const result = validateUniversityId(raw);
    if (!result.ok) {
      ctx.addIssue({
        code: "custom",
        message: result.message,
      });
    }
  })
  .transform((raw) =>
    raw.includes("@") ? emailSchema.parse(raw) : normalizeUniversityId(raw),
  );

export const loginSchema = z.object({
  identifier: loginIdentifierSchema,
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(128, "Password must be 128 characters or fewer."),
});

export const SIGN_UP_ROLES = ["student", "lecturer", "mentor"] as const;
export type SignUpRole = (typeof SIGN_UP_ROLES)[number];

export const signUpRoleSchema = z.enum(SIGN_UP_ROLES);

export const signUpSchema = z
  .object({
    role: signUpRoleSchema.optional().default("student"),
    fullName: fullNameSchema,
    universityId: z.string().optional().default(""),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
    acceptTerms: z.boolean().refine((checked) => checked === true, {
      message: "You must accept the terms and privacy policy.",
    }),
  })
  .superRefine((data, ctx) => {
    if (data.role === "student") {
      const result = validateUniversityId(data.universityId ?? "");
      if (!result.ok) {
        ctx.addIssue({
          code: "custom",
          path: ["universityId"],
          message: result.message,
        });
      }
    }
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  })
  .transform((data) => ({
    ...data,
    universityId:
      data.role === "student"
        ? normalizeUniversityId(data.universityId ?? "")
        : null,
  }));

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is missing."),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type FullName = z.infer<typeof fullNameSchema>;
export type UniversityId = z.infer<typeof universityIdSchema>;
export type Email = z.infer<typeof emailSchema>;
export type Password = z.infer<typeof passwordSchema>;
export type LoginIdentifier = z.infer<typeof loginIdentifierSchema>;
export type LoginFormValues = z.input<typeof loginSchema>;
export type LoginInput = z.output<typeof loginSchema>;
export type SignUpFormValues = z.input<typeof signUpSchema>;
export type SignUpInput = z.output<typeof signUpSchema>;
export type ForgotPasswordFormValues = z.input<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.input<typeof resetPasswordSchema>;
