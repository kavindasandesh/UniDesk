import { desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@unidesk/db";
import {
  applications,
  auditLogs,
  reports,
  users,
  vacancies,
} from "@unidesk/db/schema";

export async function getDashboardData() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [
    [studentCount],
    vacancyStatusRows,
    [openReportCount],
    [applicationCount],
    recentAudit,
    deadlineVacancies,
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, "student")),
    db
      .select({
        status: vacancies.status,
        count: sql<number>`count(*)::int`,
      })
      .from(vacancies)
      .groupBy(vacancies.status),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(reports)
      .where(eq(reports.status, "open")),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(applications)
      .where(gte(applications.createdAt, weekAgo)),
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        targetType: auditLogs.targetType,
        targetId: auditLogs.targetId,
        createdAt: auditLogs.createdAt,
        actorName: users.fullName,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(10),
    db
      .select({
        id: vacancies.id,
        title: vacancies.title,
        company: vacancies.company,
        deadline: vacancies.deadline,
      })
      .from(vacancies)
      .where(eq(vacancies.status, "published")),
  ]);

  const vacancyCounts = {
    draft: 0,
    published: 0,
    closed: 0,
    hidden: 0,
  };
  for (const row of vacancyStatusRows) {
    if (row.status in vacancyCounts) {
      vacancyCounts[row.status as keyof typeof vacancyCounts] = Number(row.count);
    }
  }

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const sevenDaysLater = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const deadlines = deadlineVacancies
    .filter((vacancy) => {
      if (!vacancy.deadline) return false;
      const deadline = new Date(`${vacancy.deadline}T23:59:59`);
      return deadline >= today && deadline <= sevenDaysLater;
    })
    .sort((left, right) =>
      (left.deadline ?? "").localeCompare(right.deadline ?? ""),
    );

  return {
    activeStudents: Number(studentCount?.count ?? 0),
    vacancyCounts,
    openReports: Number(openReportCount?.count ?? 0),
    applicationsThisWeek: Number(applicationCount?.count ?? 0),
    recentAudit,
    deadlines,
  };
}
