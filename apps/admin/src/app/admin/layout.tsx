import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/session";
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
      {children}
    </AdminShell>
  );
}
