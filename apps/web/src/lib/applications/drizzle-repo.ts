import { and, desc, eq } from "drizzle-orm";
import { db } from "@unidesk/db";
import {
  applicationEvents,
  applications,
  vacancies,
  vacancySaves,
} from "@unidesk/db/schema";
import type {
  ApplicationRepository,
  DbApplicationEventRecord,
  DbApplicationRecord,
} from "@/lib/applications/service";
import type { ApplicationStatusValue } from "@unidesk/validation/applications";

function mapApplication(
  row: typeof applications.$inferSelect,
  vacancy?: {
    title: string | null;
    company: string | null;
    deadline: string | null;
  },
): DbApplicationRecord {
  return {
    id: row.id,
    userId: row.userId,
    vacancyId: row.vacancyId,
    externalTitle: row.externalTitle,
    externalCompany: row.externalCompany,
    externalUrl: row.externalUrl,
    status: row.status as ApplicationStatusValue,
    note: row.note,
    deadline: row.deadline,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    vacancyTitle: vacancy?.title ?? null,
    vacancyCompany: vacancy?.company ?? null,
    vacancyDeadline: vacancy?.deadline ?? null,
  };
}

function mapEvent(
  row: typeof applicationEvents.$inferSelect,
): DbApplicationEventRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    userId: row.userId,
    fromStatus: row.fromStatus,
    toStatus: row.toStatus,
    createdAt: row.createdAt,
  };
}

export function createDrizzleApplicationRepo(): ApplicationRepository {
  return {
    async isPublishedVacancy(vacancyId) {
      const [row] = await db
        .select({ id: vacancies.id })
        .from(vacancies)
        .where(
          and(
            eq(vacancies.id, vacancyId),
            eq(vacancies.status, "published"),
          ),
        )
        .limit(1);
      return Boolean(row);
    },

    async listSavedVacancyIds(userId) {
      const rows = await db
        .select({ vacancyId: vacancySaves.vacancyId })
        .from(vacancySaves)
        .where(eq(vacancySaves.userId, userId));
      return rows.map((r) => r.vacancyId);
    },

    async saveVacancy(userId, vacancyId) {
      await db
        .insert(vacancySaves)
        .values({ userId, vacancyId })
        .onConflictDoNothing();
    },

    async unsaveVacancy(userId, vacancyId) {
      await db
        .delete(vacancySaves)
        .where(
          and(
            eq(vacancySaves.userId, userId),
            eq(vacancySaves.vacancyId, vacancyId),
          ),
        );
    },

    async listApplicationsForUser(userId) {
      const rows = await db
        .select({
          app: applications,
          vacancyTitle: vacancies.title,
          vacancyCompany: vacancies.company,
          vacancyDeadline: vacancies.deadline,
        })
        .from(applications)
        .leftJoin(
          vacancies,
          and(
            eq(applications.vacancyId, vacancies.id),
            eq(vacancies.status, "published"),
          ),
        )
        .where(eq(applications.userId, userId))
        .orderBy(desc(applications.updatedAt));

      return rows.map((r) =>
        mapApplication(r.app, {
          title: r.vacancyTitle,
          company: r.vacancyCompany,
          deadline: r.vacancyDeadline,
        }),
      );
    },

    async findApplicationForUser(userId, applicationId) {
      const [row] = await db
        .select()
        .from(applications)
        .where(
          and(
            eq(applications.id, applicationId),
            eq(applications.userId, userId),
          ),
        )
        .limit(1);
      return row ? mapApplication(row) : null;
    },

    async createApplication(userId, input) {
      const [row] = await db
        .insert(applications)
        .values({
          userId,
          vacancyId: input.vacancyId ?? null,
          externalTitle: input.externalTitle ?? null,
          externalCompany: input.externalCompany ?? null,
          externalUrl: input.externalUrl ?? null,
          status: input.status,
          note: input.note ?? null,
          deadline: input.deadline ?? null,
        })
        .returning();
      return mapApplication(row);
    },

    async updateApplicationStatusForUser(userId, applicationId, status) {
      const [row] = await db
        .update(applications)
        .set({ status, updatedAt: new Date() })
        .where(
          and(
            eq(applications.id, applicationId),
            eq(applications.userId, userId),
          ),
        )
        .returning();
      return row ? mapApplication(row) : null;
    },

    async updateApplicationNoteForUser(userId, applicationId, note) {
      const [row] = await db
        .update(applications)
        .set({ note, updatedAt: new Date() })
        .where(
          and(
            eq(applications.id, applicationId),
            eq(applications.userId, userId),
          ),
        )
        .returning();
      return row ? mapApplication(row) : null;
    },

    async deleteApplicationForUser(userId, applicationId) {
      const deleted = await db
        .delete(applications)
        .where(
          and(
            eq(applications.id, applicationId),
            eq(applications.userId, userId),
          ),
        )
        .returning({ id: applications.id });
      return deleted.length > 0;
    },

    async writeApplicationEvent(input) {
      const [row] = await db
        .insert(applicationEvents)
        .values({
          applicationId: input.applicationId,
          userId: input.userId,
          fromStatus: input.fromStatus,
          toStatus: input.toStatus,
        })
        .returning();
      return mapEvent(row);
    },
  };
}
