"use server";

import { auth, signOut } from "@/auth";
import { createDrizzleAccountRepo } from "@/lib/account/drizzle-repo";
import {
  changeStudentPasswordWithRepo,
  deleteStudentAccountWithRepo,
} from "@/lib/account/service";

export async function changeStudentPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  return changeStudentPasswordWithRepo(
    userId,
    input,
    createDrizzleAccountRepo(),
  );
}

export async function deleteStudentAccountAction(input: {
  password: string;
  confirmation: string;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const res = await deleteStudentAccountWithRepo(
    userId,
    input,
    createDrizzleAccountRepo(),
  );
  if (!res.ok) return res;

  await signOut({ redirectTo: "/" });
  return { ok: true as const };
}
