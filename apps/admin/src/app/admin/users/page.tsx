import { ilike, or } from "drizzle-orm";
import { db } from "@unidesk/db";
import { users } from "@unidesk/db/schema";
import { normalizeUniversityId } from "@unidesk/validation/university-id";
import { UserActions } from "@/components/UserActions";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const normalized = normalizeUniversityId(q);
  const email = q.toLowerCase();

  const rows = await db
    .select({
      id: users.id,
      universityId: users.universityId,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      emailVerifiedAt: users.emailVerifiedAt,
      failedLogins: users.failedLogins,
      lockedUntil: users.lockedUntil,
    })
    .from(users)
    .where(
      q
        ? or(
            ilike(users.universityId, `%${normalized}%`),
            ilike(users.email, `%${email}%`),
          )
        : undefined,
    )
    .limit(100);

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Directory</p>
          <h1>Users</h1>
        </div>
      </header>
      <form method="get" className="vacancy-filters user-search">
        <input name="q" aria-label="Search users by university ID or email" defaultValue={q} placeholder="University ID or email" />
        <button type="submit">Search</button>
      </form>
      <div className="vacancy-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>University ID</th>
              <th>Email</th>
              <th>Verification</th>
              <th>Failed logins</th>
              <th>Lock status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const locked = Boolean(row.lockedUntil);
              return (
                <tr key={row.id}>
                  <td data-label="Name">{row.fullName}</td>
                  <td data-label="University ID">{row.universityId}</td>
                  <td data-label="Email">{row.email}</td>
                  <td data-label="Verification">
                    {row.emailVerifiedAt ? "Verified" : "Pending"}
                  </td>
                  <td data-label="Failed logins">{row.failedLogins}</td>
                  <td data-label="Lock status">
                    {locked ? "Locked" : "Active"}
                  </td>
                  <td data-label="Actions">
                    {row.role === "student" && (
                      <UserActions userId={row.id} locked={locked} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
