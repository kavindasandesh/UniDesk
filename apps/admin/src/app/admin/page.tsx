import { getDashboardData } from "@/lib/dashboard";

export default async function AdminDashboardPage() {
  const data = await getDashboardData();
  return (
    <section className="admin-dashboard">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Overview</p>
          <h1>Dashboard</h1>
        </div>
      </header>

      <div className="admin-stat-grid">
        <article className="admin-card">
          <p>Active students</p>
          <strong>{data.activeStudents}</strong>
        </article>
        <article className="admin-card">
          <p>Published vacancies</p>
          <strong>{data.vacancyCounts.published}</strong>
        </article>
        <article className="admin-card">
          <p>Open reports</p>
          <strong>{data.openReports}</strong>
        </article>
        <article className="admin-card">
          <p>Applications this week</p>
          <strong>{data.applicationsThisWeek}</strong>
        </article>
      </div>

      <div className="admin-content-grid">
        <article className="admin-card">
          <h2>Recent audit activity</h2>
          {data.recentAudit.length === 0 ? (
            <p className="admin-muted">No audit activity yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Actor</th>
                    <th>Target</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentAudit.map((entry) => (
                    <tr key={entry.id}>
                      <td>{entry.action}</td>
                      <td>{entry.actorName ?? "System"}</td>
                      <td>{entry.targetType ? `${entry.targetType}:${entry.targetId ?? "-"}` : "-"}</td>
                      <td>{entry.createdAt.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="admin-card">
          <h2>Deadlines in 7 days</h2>
          {data.deadlines.length === 0 ? (
            <p className="admin-muted">No upcoming deadlines.</p>
          ) : (
            <div className="admin-list">
              {data.deadlines.map((vacancy) => (
                <a key={vacancy.id} href={`/admin/vacancies?vacancy=${vacancy.id}`}>
                  <span>
                    <strong>{vacancy.title}</strong>
                    <small>{vacancy.company}</small>
                  </span>
                  <time>{vacancy.deadline}</time>
                </a>
              ))}
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
