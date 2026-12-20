"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@unidesk/db";
import { users } from "@unidesk/db/schema";

const profileSetupSchema = z.object({
  role: z.enum(["A student", "A lecturer", "A mentor or alumni"]),
  university: z.string().trim().min(1).max(160),
  country: z.string().trim().min(1).max(80),
  faculty: z.string().trim().min(1).max(120),
  academicYear: z.string().trim().min(1).max(60),
});

export type ProfileSetupPayload = z.infer<typeof profileSetupSchema>;

export interface PersistedProfileSetup extends ProfileSetupPayload {
  completed: boolean;
}

const DEFAULT_PROFILE_SETUP: PersistedProfileSetup = {
  role: "A student",
  university: "",
  country: "Sri Lanka",
  faculty: "",
  academicYear: "",
  completed: false,
};

export async function getMyProfileSetup(): Promise<PersistedProfileSetup> {
  const session = await auth();
  if (!session?.user?.id || !process.env.DATABASE_URL) {
    return DEFAULT_PROFILE_SETUP;
  }

  const parsedId = z.string().uuid().safeParse(session.user.id);
  if (!parsedId.success) {
    return DEFAULT_PROFILE_SETUP;
  }

  const [row] = await db
    .select({
      role: users.role,
      profileRole: users.profileRole,
      university: users.university,
      country: users.country,
      faculty: users.faculty,
      academicYear: users.academicYear,
      profileCompleted: users.profileCompleted,
    })
    .from(users)
    .where(eq(users.id, parsedId.data))
    .limit(1);

  if (!row) {
    return DEFAULT_PROFILE_SETUP;
  }

  const role =
    row.profileRole === "A lecturer" || row.role === "lecturer"
      ? "A lecturer"
      : row.profileRole === "A mentor or alumni" || row.role === "mentor"
        ? "A mentor or alumni"
        : "A student";

  return {
    role,
    university: row.university ?? "",
    country: row.country ?? "Sri Lanka",
    faculty: row.faculty ?? "",
    academicYear: row.academicYear ?? "",
    completed: row.role !== "student" ? true : row.profileCompleted,
  };
}

export async function saveMyProfileSetup(
  input: ProfileSetupPayload,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Authentication required." };
  }

  const parsedId = z.string().uuid().safeParse(session.user.id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid session." };
  }

  const parsed = profileSetupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid profile details.",
    };
  }

  await db
    .update(users)
    .set({
      profileRole: parsed.data.role,
      university: parsed.data.university,
      country: parsed.data.country,
      faculty: parsed.data.faculty,
      academicYear: parsed.data.academicYear,
      profileCompleted: true,
    })
    .where(eq(users.id, parsedId.data));

  revalidatePath("/dashboard");
  return { ok: true };
}
