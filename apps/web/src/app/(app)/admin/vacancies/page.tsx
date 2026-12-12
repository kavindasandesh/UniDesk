import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminVacanciesManager } from "@/components/admin/AdminVacanciesManager";
import { listAdminVacancies } from "@/lib/api/vacancies";

export const metadata: Metadata = {
  title: "Admin Vacancies",
  description: "Create, edit, publish, close, and hide Career Hub vacancies.",
};

export const dynamic = "force-dynamic";

export default async function AdminVacanciesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=%2Fadmin%2Fvacancies");
  }
  if (session.user.role !== "admin" && session.user.role !== "super_admin") {
    redirect("/dashboard");
  }

  const result = await listAdminVacancies();
  const initialVacancies = result.ok ? result.data : [];

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1">
        <p className="font-mono text-[12px] text-[var(--text-muted)]">
          Admin Workspace
        </p>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--text)] sm:text-[32px]">
          Admin Vacancies
        </h1>
      </section>

      <AdminVacanciesManager initialVacancies={initialVacancies} />
    </div>
  );
}
