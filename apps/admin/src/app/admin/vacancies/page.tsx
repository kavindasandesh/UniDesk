import { and, desc, eq, gte, ilike, lte, or } from "drizzle-orm";
import Link from "next/link";
import { db } from "@unidesk/db";
import { vacancies } from "@unidesk/db/schema";
import { VacancyActions } from "@/components/VacancyActions";

export default async function VacanciesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const type = typeof params.type === "string" ? params.type : "";
  const field = typeof params.field === "string" ? params.field.trim() : "";
  const deadlineFrom =
    typeof params.deadlineFrom === "string" ? params.deadlineFrom : "";
  const deadlineTo =
    typeof params.deadlineTo === "string" ? params.deadlineTo : "";

  const filters = [];
  if (q) {
    filters.push(or(
      ilike(vacancies.title, `%${q}%`),
      ilike(vacancies.company, `%${q}%`),
    ));
  }
  if (["draft", "published", "closed", "hidden"].includes(status)) {
    filters.push(eq(vacancies.status, status));
  }
  if (type) filters.push(eq(vacancies.type, type));
  if (field) filters.push(ilike(vacancies.field, `%${field}%`));
  if (deadlineFrom) filters.push(gte(vacancies.deadline, deadlineFrom));
  if (deadlineTo) filters.push(lte(vacancies.deadline, deadlineTo));

  const rows = await db
    .select()
    .from(vacancies)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(vacancies.updatedAt))
    .limit(100);

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Career Hub</p>
          <h1>Vacancies</h1>
        </div>
        <Link className="primary-link" href="/admin/vacancies/new">Create vacancy</Link>
      </header>

      <form className="vacancy-filters" method="get">
        <input name="q" aria-label="Search vacancies" defaultValue={q} placeholder="Search title or company" />
        <select name="status" aria-label="Filter by status" defaultValue={status}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="closed">Closed</option>
          <option value="hidden">Hidden</option>
        </select>
        <input name="field" aria-label="Filter by field" defaultValue={field} placeholder="Field" />
        <input name="deadlineFrom" aria-label="Deadline from" type="date" defaultValue={deadlineFrom} />
        <input name="deadlineTo" aria-label="Deadline to" type="date" defaultValue={deadlineTo} />
        <button type="submit">Filter</button>
      </form>

      <div className="vacancy-table">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Company</th>
              <th>Type</th>
              <th>Status</th>
              <th>Deadline</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td data-label="Title"><Link href={`/admin/vacancies/${row.id}`}>{row.title}</Link></td>
                <td data-label="Company">{row.company}</td>
                <td data-label="Type">{row.type}</td>
                <td data-label="Status"><span className={`status-pill status-${row.status}`}>{row.status}</span></td>
                <td data-label="Deadline">{row.deadline ?? "Rolling"}</td>
                <td data-label="Actions"><VacancyActions id={row.id} status={row.status as "draft" | "published" | "closed" | "hidden"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="admin-muted">No vacancies found.</p>}
    </section>
  );
}
