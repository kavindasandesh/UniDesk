import { inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@unidesk/db";
import { users } from "@unidesk/db/schema";
import { AdminManager } from "@/components/AdminManager";
import { getAdminSession } from "@/lib/session";

export default async function AdminsPage() {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") notFound();
  const admins = await db
    .select({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
    })
    .from(users)
    .where(inArray(users.role, ["admin", "super_admin"]));

  const normalized = admins.filter(
    (admin): admin is typeof admin & { role: "admin" | "super_admin" } =>
      admin.role === "admin" || admin.role === "super_admin",
  );

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Access</p>
          <h1>Admins</h1>
        </div>
      </header>
      <AdminManager admins={normalized} />
    </section>
  );
}
