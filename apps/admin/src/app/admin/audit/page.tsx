import { and, desc, eq, gte, ilike, lt, lte } from "drizzle-orm";
import Link from "next/link";
import { db } from "@unidesk/db";
import { auditLogs, users } from "@unidesk/db/schema";
import { getAdminSession } from "@/lib/session";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getAdminSession();
  const params = await searchParams;
  const actor = typeof params.actor === "string" ? params.actor.trim() : "";
  const action = typeof params.action === "string" ? params.action.trim() : "";
  const target = typeof params.target === "string" ? params.target.trim() : "";
  const dateFrom =
    typeof params.dateFrom === "string" ? params.dateFrom : "";
  const dateTo = typeof params.dateTo === "string" ? params.dateTo : "";
  const cursor =
    typeof params.cursor === "string" ? params.cursor : "";

  const filters = [];
  if (actor) filters.push(ilike(users.fullName, `%${actor}%`));
  if (action) filters.push(ilike(auditLogs.action, `%${action}%`));
  if (target) filters.push(ilike(auditLogs.targetType, `%${target}%`));
  if (dateFrom) filters.push(gte(auditLogs.createdAt, new Date(`${dateFrom}T00:00:00.000Z`)));
  if (dateTo) filters.push(lte(auditLogs.createdAt, new Date(`${dateTo}T23:59:59.999Z`)));
  if (cursor) {
    const date = new Date(cursor);
    if (!Number.isNaN(date.getTime())) filters.push(lt(auditLogs.createdAt, date));
  }

  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      targetType: auditLogs.targetType,
      targetId: auditLogs.targetId,
      reason: auditLogs.reason,
      createdAt: auditLogs.createdAt,
      actorName: users.fullName,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(auditLogs.createdAt))
    .limit(51);

  const hasMore = rows.length > 50;
  const visible = hasMore ? rows.slice(0, 50) : rows;
  const nextCursor =
    hasMore && visible.length > 0
      ? visible[visible.length - 1].createdAt.toISOString()
      : "";

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Accountability</p>
          <h1>Audit log</h1>
        </div>
        {session?.role === "super_admin" && (
          <a className="primary-link" href={`/api/audit.csv?${new URLSearchParams({
            actor,
            action,
            target,
            dateFrom,
            dateTo,
          }).toString()}`}>
            Export CSV
          </a>
        )}
      </header>
      <form method="get" className="audit-filters">
        <input name="actor" aria-label="Filter by actor" defaultValue={actor} placeholder="Actor" />
        <input name="action" aria-label="Filter by action" defaultValue={action} placeholder="Action" />
        <input name="target" aria-label="Filter by target" defaultValue={target} placeholder="Target" />
        <input name="dateFrom" aria-label="Date from" type="date" defaultValue={dateFrom} />
        <input name="dateTo" aria-label="Date to" type="date" defaultValue={dateTo} />
        <button type="submit">Filter</button>
      </form>
      <div className="vacancy-table">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Target</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id}>
                <td data-label="Timestamp">{row.createdAt.toLocaleString()}</td>
                <td data-label="Actor">{row.actorName ?? "System"}</td>
                <td data-label="Action">{row.action}</td>
                <td data-label="Target">
                  {row.targetType ? `${row.targetType}:${row.targetId ?? "-"}` : "-"}
                </td>
                <td data-label="Reason">{row.reason ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && nextCursor && (
        <Link
          className="primary-link audit-next"
          href={`/admin/audit?${new URLSearchParams({
            actor,
            action,
            target,
            dateFrom,
            dateTo,
            cursor: nextCursor,
          }).toString()}`}
        >
          Next page
        </Link>
      )}
    </section>
  );
}
