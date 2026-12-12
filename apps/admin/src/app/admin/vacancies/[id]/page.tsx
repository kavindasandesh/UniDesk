import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@unidesk/db";
import { vacancies } from "@unidesk/db/schema";
import { VacancyForm } from "@/components/VacancyForm";

export default async function EditVacancyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [row] = await db
    .select()
    .from(vacancies)
    .where(eq(vacancies.id, id))
    .limit(1);
  if (!row) notFound();

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Vacancies</p>
          <h1>Edit vacancy</h1>
        </div>
      </header>
      <VacancyForm
        vacancy={{
          id: row.id,
          title: row.title,
          company: row.company,
          type: row.type,
          field: row.field ?? "",
          location: row.location ?? "",
          deadline: row.deadline ?? "",
          description: row.description,
          eligibility: row.eligibility ?? "",
          applyUrl: row.applyUrl,
          logoUrl: row.logoUrl ?? "",
          status: row.status,
        }}
      />
    </section>
  );
}
