import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@unidesk/db";
import { auditLogs, vacancies } from "@unidesk/db/schema";
import type {
  DbVacancyRecord,
  VacancyRepository,
} from "@/lib/vacancies/service";
import type { VacancyStatus } from "@unidesk/validation/vacancies";

function mapVacancy(row: typeof vacancies.$inferSelect): DbVacancyRecord {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    type: row.type,
    field: row.field,
    location: row.location,
    deadline: row.deadline,
    description: row.description,
    eligibility: row.eligibility,
    applyUrl: row.applyUrl,
    logoUrl: row.logoUrl,
    status: row.status as VacancyStatus,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createDrizzleVacancyRepo(): VacancyRepository {
  return {
    async listPublished({ q, type, field, hideClosed, sort, offset, limit }) {
      const conditions: SQL[] = [eq(vacancies.status, "published")];

      if (type) {
        conditions.push(eq(vacancies.type, type));
      }
      if (field) {
        conditions.push(eq(vacancies.field, field));
      }
      if (hideClosed) {
        const today = new Date().toISOString().slice(0, 10);
        const openCond = or(
          isNull(vacancies.deadline),
          gte(vacancies.deadline, today),
        );
        if (openCond) {
          conditions.push(openCond);
        }
      }
      if (q) {
        const pattern = `%${q}%`;
        const searchCond = or(
          ilike(vacancies.title, pattern),
          ilike(vacancies.company, pattern),
          ilike(vacancies.location, pattern),
          ilike(vacancies.field, pattern),
          ilike(vacancies.description, pattern),
        );
        if (searchCond) {
          conditions.push(searchCond);
        }
      }

      const orderClause =
        sort === "newest"
          ? [desc(vacancies.createdAt)]
          : sort === "deadline-desc"
            ? [sql`${vacancies.deadline} DESC NULLS LAST`, desc(vacancies.createdAt)]
            : [sql`${vacancies.deadline} ASC NULLS LAST`, desc(vacancies.createdAt)];

      const rows = await db
        .select()
        .from(vacancies)
        .where(and(...conditions))
        .orderBy(...orderClause)
        .limit(limit)
        .offset(offset);

      return rows.map(mapVacancy);
    },

    async listAllForAdmin() {
      const rows = await db
        .select()
        .from(vacancies)
        .orderBy(desc(vacancies.updatedAt), asc(vacancies.title));
      return rows.map(mapVacancy);
    },

    async findById(id) {
      const [row] = await db
        .select()
        .from(vacancies)
        .where(eq(vacancies.id, id))
        .limit(1);
      return row ? mapVacancy(row) : null;
    },

    async createDraft(input) {
      const [row] = await db
        .insert(vacancies)
        .values({
          title: input.title,
          company: input.company,
          type: input.type,
          field: input.field || null,
          location: input.location || null,
          deadline: input.deadline || null,
          description: input.description,
          eligibility: input.eligibility || null,
          applyUrl: input.applyUrl,
          logoUrl: input.logoUrl || null,
          status: "draft",
          createdBy: input.createdBy,
        })
        .returning();
      return mapVacancy(row);
    },

    async updateById(id, input) {
      const [row] = await db
        .update(vacancies)
        .set({
          title: input.title,
          company: input.company,
          type: input.type,
          field: input.field || null,
          location: input.location || null,
          deadline: input.deadline || null,
          description: input.description,
          eligibility: input.eligibility || null,
          applyUrl: input.applyUrl,
          logoUrl: input.logoUrl || null,
          updatedAt: new Date(),
        })
        .where(eq(vacancies.id, id))
        .returning();
      return row ? mapVacancy(row) : null;
    },

    async updateStatus(id, status) {
      const [row] = await db
        .update(vacancies)
        .set({
          status,
          updatedAt: new Date(),
        })
        .where(eq(vacancies.id, id))
        .returning();
      return row ? mapVacancy(row) : null;
    },

    async writeAuditLog(entry) {
      await db.insert(auditLogs).values({
        actorId: entry.actorId,
        action: entry.action,
        targetId: entry.targetId,
        detail: entry.detail ?? null,
      });
    },
  };
}
