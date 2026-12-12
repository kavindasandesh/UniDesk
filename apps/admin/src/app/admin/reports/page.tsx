import { asc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { db } from "@unidesk/db";
import { reports, users, vacancies } from "@unidesk/db/schema";
import { ReportActions } from "@/components/ReportActions";

export default async function ReportsPage() {
  const rows = await db
    .select({
      id: reports.id,
      reporterId: reports.reporterId,
      targetType: reports.targetType,
      targetId: reports.targetId,
      reason: reports.reason,
      details: reports.details,
      status: reports.status,
      createdAt: reports.createdAt,
      reporterName: users.fullName,
    })
    .from(reports)
    .leftJoin(users, eq(reports.reporterId, users.id))
    .where(eq(reports.status, "open"))
    .orderBy(asc(reports.createdAt));

  const vacancyIds = rows
    .filter((row) => row.targetType === "vacancy")
    .map((row) => row.targetId);
  const vacancyRows =
    vacancyIds.length > 0
      ? await db
          .select({
            id: vacancies.id,
            title: vacancies.title,
            company: vacancies.company,
            status: vacancies.status,
          })
          .from(vacancies)
          .where(inArray(vacancies.id, vacancyIds))
      : [];
  const vacancyById = new Map(vacancyRows.map((row) => [row.id, row]));

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Moderation</p>
          <h1>Reports</h1>
        </div>
      </header>

      {rows.length === 0 ? (
        <article className="admin-card">
          <p className="admin-muted">No open reports.</p>
        </article>
      ) : (
        <div className="report-list">
          {rows.map((row) => {
            const vacancy =
              row.targetType === "vacancy"
                ? vacancyById.get(row.targetId)
                : null;
            return (
              <article key={row.id} className="admin-card report-card">
                <div className="report-card-header">
                  <div>
                    <p className="admin-eyebrow">
                      {row.targetType} report
                    </p>
                    <h2>{vacancy?.title ?? "Unavailable target"}</h2>
                  </div>
                  <time>{row.createdAt.toLocaleString()}</time>
                </div>
                {vacancy && (
                  <p className="admin-muted">
                    {vacancy.company} · {vacancy.status}
                    {" · "}
                    <Link href={`/admin/vacancies/${vacancy.id}`}>
                      View vacancy
                    </Link>
                  </p>
                )}
                <dl className="report-details">
                  <div>
                    <dt>Reported by</dt>
                    <dd>{row.reporterName ?? "Unknown user"}</dd>
                  </div>
                  <div>
                    <dt>Reason</dt>
                    <dd>{row.reason}</dd>
                  </div>
                  {row.details && (
                    <div>
                      <dt>Details</dt>
                      <dd>{row.details}</dd>
                    </div>
                  )}
                </dl>
                <ReportActions reportId={row.id} />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
