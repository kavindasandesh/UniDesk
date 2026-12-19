import { z } from "zod";
import { hashPassword, verifyPassword } from "@unidesk/db/password";

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(128),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128)
    .refine(
      (v) => /[A-Za-z]/.test(v) && /\d/.test(v),
      "Password must include at least one letter and one number.",
    ),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Enter your password.").max(128),
  confirmation: z
    .string()
    .trim()
    .refine((v) => v === "DELETE", 'Type DELETE in all caps to confirm.'),
});

export interface AccountRepo {
  findUserById(id: string): Promise<{
    id: string;
    passwordHash: string;
    tokenVersion: number;
  } | null>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  deleteUserAndPersonalData(id: string): Promise<void>;
}

export async function changeStudentPasswordWithRepo(
  userId: string,
  input: z.input<typeof changePasswordSchema>,
  repo: AccountRepo,
) {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid password input.",
    };
  }
  const user = await repo.findUserById(userId);
  if (!user) return { ok: false as const, error: "Forbidden." };

  const valid = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
  if (!valid) {
    return { ok: false as const, error: "Current password is incorrect." };
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await repo.updatePassword(user.id, nextHash);
  return { ok: true as const };
}

export async function deleteStudentAccountWithRepo(
  userId: string,
  input: z.input<typeof deleteAccountSchema>,
  repo: AccountRepo,
) {
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid confirmation.",
    };
  }
  const user = await repo.findUserById(userId);
  if (!user) return { ok: false as const, error: "Forbidden." };

  const valid = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!valid) {
    return { ok: false as const, error: "Password is incorrect." };
  }

  await repo.deleteUserAndPersonalData(user.id);
  return { ok: true as const };
}
