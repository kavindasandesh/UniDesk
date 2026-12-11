import { and, eq, gte, isNull, lte, notInArray, or, sql } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "@/db";
import { applications, users, vacancies } from "@/db/schema";
import type { CronReminderDeps } from "@/lib/cron/reminders";

export function createDefaultCronDeps(): CronReminderDeps {
  return {
    cronSecret: process.env.CRON_SECRET,
    async findDueReminders(todayIso, maxIso) {
      const effectiveDeadline = sql<string>`COALESCE(${applications.deadline}, ${vacancies.deadline})`;
      const rows = await db
        .select({
          applicationId: applications.id,
          userEmail: users.email,
          userFullName: users.fullName,
          externalTitle: applications.externalTitle,
          externalCompany: applications.externalCompany,
          vacancyTitle: vacancies.title,
          vacancyCompany: vacancies.company,
          appDeadline: applications.deadline,
          vacDeadline: vacancies.deadline,
        })
        .from(applications)
        .innerJoin(users, eq(applications.userId, users.id))
        .leftJoin(vacancies, eq(applications.vacancyId, vacancies.id))
        .where(
          and(
            isNull(applications.reminderSentAt),
            notInArray(applications.status, ["offer", "rejected"]),
            or(
              and(
                gte(applications.deadline, todayIso),
                lte(applications.deadline, maxIso),
              ),
              and(
                gte(vacancies.deadline, todayIso),
                lte(vacancies.deadline, maxIso),
              ),
            ),
            sql`${effectiveDeadline} IS NOT NULL`,
          ),
        );

      return rows.map((row) => ({
        applicationId: row.applicationId,
        userEmail: row.userEmail,
        userFullName: row.userFullName,
        roleTitle: row.vacancyTitle ?? row.externalTitle ?? "Tracked role",
        companyName: row.vacancyCompany ?? row.externalCompany ?? "Company",
        deadline: row.appDeadline ?? row.vacDeadline ?? todayIso,
      }));
    },

    async sendReminderEmail(row) {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        return;
      }
      const resend = new Resend(apiKey);
      const from = process.env.EMAIL_FROM || "onboarding@resend.dev";
      await resend.emails.send({
        from,
        to: row.userEmail,
        subject: `Deadline reminder: ${row.roleTitle} at ${row.companyName}`,
        html: `
          <div style="font-family: Inter, Arial, sans-serif; color: #0F1014; line-height: 1.6;">
            <h2>Closing Date Reminder</h2>
            <p>Hi ${row.userFullName},</p>
            <p>Your tracked application for <strong>${row.roleTitle}</strong> at <strong>${row.companyName}</strong> has a deadline on <strong>${row.deadline}</strong>.</p>
            <p>Log in to UniDesk to review your notes and submit on time.</p>
          </div>
        `,
      });
    },

    async markReminderSent(applicationId, sentAt) {
      await db
        .update(applications)
        .set({ reminderSentAt: sentAt })
        .where(eq(applications.id, applicationId));
    },
  };
}
