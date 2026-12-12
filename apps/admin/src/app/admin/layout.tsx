import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/session";
import { signOutAdmin } from "@/lib/actions";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getAdminSession();
  if (!session) notFound();

  return (
    <AdminShell
      fullName={session.fullName}
      email={session.email}
      role={session.role}
    >
      <form action={signOutAdmin} className="admin-signout">
        <button type="submit">Sign out</button>
      </form>
      {children}
    </AdminShell>
  );
}
