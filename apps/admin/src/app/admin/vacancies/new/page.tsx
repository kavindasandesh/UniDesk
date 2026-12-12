import { VacancyForm } from "@/components/VacancyForm";

export default function NewVacancyPage() {
  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Vacancies</p>
          <h1>Create vacancy</h1>
        </div>
      </header>
      <VacancyForm />
    </section>
  );
}
