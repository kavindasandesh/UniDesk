import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@unidesk/db";
import { users } from "@unidesk/db/schema";
import { AccountWorkspace } from "@/components/app/AccountWorkspace";

export const metadata: Metadata = {
  title: "Account & Security — UniDesk",
  description: "Manage your UniDesk profile, password, and account deletion settings.",
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login?callbackUrl=/account");
  }

  const [user] = await db
    .select({
      fullName: users.fullName,
      universityId: users.universityId,
      email: users.email,
      university: users.university,
      faculty: users.faculty,
      academicYear: users.academicYear,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    redirect("/login");
  }

  return (
    <AccountWorkspace
      studentName={user.fullName}
      studentId={user.universityId ?? ""}
      email={user.email}
      university={user.university}
      faculty={user.faculty}
      academicYear={user.academicYear}
    />
  );
}
