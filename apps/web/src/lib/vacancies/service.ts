import { z } from "zod";
import {
  logoUploadRequestSchema,
  vacancyFilterSchema,
  vacancyInputSchema,
  vacancyStatusSchema,
  type LogoUploadRequestInput,
  type VacancyFilterInput,
  type VacancyInput,
  type VacancyStatus,
} from "@unidesk/validation/vacancies";
import type { PresignedUploadResult, R2Presigner } from "@/lib/storage/r2";

export interface VacancyActor {
  id: string;
  role: "student" | "admin" | "super_admin";
}

export interface DbVacancyRecord {
  id: string;
  title: string;
  company: string;
  type: string;
  field: string | null;
  location: string | null;
  deadline: string | null;
  description: string;
  eligibility: string | null;
  applyUrl: string;
  logoUrl: string | null;
  status: VacancyStatus;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface VacancyListResult {
  items: DbVacancyRecord[];
  nextCursor: string | null;
}

export interface VacancyRepository {
  listPublished(params: {
    q?: string;
    type?: string;
    field?: string;
    hideClosed?: boolean;
    sort: "deadline-asc" | "deadline-desc" | "newest";
    offset: number;
    limit: number;
  }): Promise<DbVacancyRecord[]>;
  listAllForAdmin(): Promise<DbVacancyRecord[]>;
  findById(id: string): Promise<DbVacancyRecord | null>;
  createDraft(
    input: VacancyInput & { createdBy: string },
  ): Promise<DbVacancyRecord>;
  updateById(
    id: string,
    input: VacancyInput,
  ): Promise<DbVacancyRecord | null>;
  updateStatus(
    id: string,
    status: VacancyStatus,
  ): Promise<DbVacancyRecord | null>;
  writeAuditLog(entry: {
    actorId: string;
    action: string;
    targetId: string;
    detail?: string;
  }): Promise<void>;
}

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: 400 | 401 | 403 | 404 };

function requireAdmin(
  actor: VacancyActor | null | undefined,
): { ok: true; actor: VacancyActor } | { ok: false; error: string; status: 401 | 403 } {
  if (!actor || !actor.id) {
    return { ok: false, error: "Authentication required.", status: 401 };
  }
  if (actor.role !== "admin" && actor.role !== "super_admin") {
    return { ok: false, error: "Admin access required.", status: 403 };
  }
  return { ok: true, actor };
}

function statusActionName(status: VacancyStatus): string {
  switch (status) {
    case "published":
      return "vacancy.publish";
    case "closed":
      return "vacancy.close";
    case "hidden":
      return "vacancy.hide";
    case "draft":
      return "vacancy.draft";
  }
}

export async function listPublicVacanciesWithService(
  rawFilters: VacancyFilterInput,
  repo: VacancyRepository,
): Promise<VacancyListResult> {
  const parsed = vacancyFilterSchema.parse(rawFilters ?? {});
  const offset = parsed.cursor ? Math.max(0, Number.parseInt(parsed.cursor, 10) || 0) : 0;

  const rows = await repo.listPublished({
    q: parsed.q || undefined,
    type: parsed.type,
    field: parsed.field || undefined,
    hideClosed: parsed.hideClosed,
    sort: parsed.sort ?? "deadline-asc",
    offset,
    limit: parsed.limit + 1,
  });

  const hasMore = rows.length > parsed.limit;
  const items = hasMore ? rows.slice(0, parsed.limit) : rows;
  const nextCursor = hasMore ? String(offset + parsed.limit) : null;

  return { items, nextCursor };
}

export async function getPublicVacancyWithService(
  id: string,
  repo: VacancyRepository,
): Promise<DbVacancyRecord | null> {
  const parsedId = z.string().uuid().safeParse(id.trim());
  if (!parsedId.success) {
    return null;
  }
  const row = await repo.findById(parsedId.data);
  if (!row || row.status !== "published") {
    return null;
  }
  return row;
}

export async function listAdminVacanciesWithService(
  actor: VacancyActor | null | undefined,
  repo: VacancyRepository,
): Promise<ServiceResult<DbVacancyRecord[]>> {
  const authCheck = requireAdmin(actor);
  if (!authCheck.ok) {
    return authCheck;
  }
  const rows = await repo.listAllForAdmin();
  return { ok: true, data: rows };
}

export async function createVacancyWithService(
  actor: VacancyActor | null | undefined,
  rawInput: VacancyInput,
  repo: VacancyRepository,
): Promise<ServiceResult<DbVacancyRecord>> {
  const authCheck = requireAdmin(actor);
  if (!authCheck.ok) {
    return authCheck;
  }

  const parsed = vacancyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid vacancy details.",
      status: 400,
    };
  }

  const created = await repo.createDraft({
    ...parsed.data,
    createdBy: authCheck.actor.id,
  });

  await repo.writeAuditLog({
    actorId: authCheck.actor.id,
    action: "vacancy.create",
    targetId: created.id,
    detail: `${created.title} (${created.company})`,
  });

  return { ok: true, data: created };
}

export async function updateVacancyWithService(
  actor: VacancyActor | null | undefined,
  id: string,
  rawInput: VacancyInput,
  repo: VacancyRepository,
): Promise<ServiceResult<DbVacancyRecord>> {
  const authCheck = requireAdmin(actor);
  if (!authCheck.ok) {
    return authCheck;
  }

  const parsed = vacancyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid vacancy details.",
      status: 400,
    };
  }

  const updated = await repo.updateById(id, parsed.data);
  if (!updated) {
    return { ok: false, error: "Vacancy not found.", status: 404 };
  }

  await repo.writeAuditLog({
    actorId: authCheck.actor.id,
    action: "vacancy.edit",
    targetId: updated.id,
    detail: `${updated.title} (${updated.company})`,
  });

  return { ok: true, data: updated };
}

export async function setVacancyStatusWithService(
  actor: VacancyActor | null | undefined,
  id: string,
  rawStatus: VacancyStatus,
  repo: VacancyRepository,
): Promise<ServiceResult<DbVacancyRecord>> {
  const authCheck = requireAdmin(actor);
  if (!authCheck.ok) {
    return authCheck;
  }

  const parsedStatus = vacancyStatusSchema.safeParse(rawStatus);
  if (!parsedStatus.success) {
    return { ok: false, error: "Invalid vacancy status.", status: 400 };
  }

  const updated = await repo.updateStatus(id, parsedStatus.data);
  if (!updated) {
    return { ok: false, error: "Vacancy not found.", status: 404 };
  }

  await repo.writeAuditLog({
    actorId: authCheck.actor.id,
    action: statusActionName(parsedStatus.data),
    targetId: updated.id,
    detail: `status -> ${parsedStatus.data}`,
  });

  return { ok: true, data: updated };
}

export async function requestLogoUploadWithService(
  actor: VacancyActor | null | undefined,
  rawInput: LogoUploadRequestInput,
  presigner: R2Presigner,
): Promise<ServiceResult<PresignedUploadResult>> {
  const authCheck = requireAdmin(actor);
  if (!authCheck.ok) {
    return authCheck;
  }

  const parsed = logoUploadRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid logo file.",
      status: 400,
    };
  }

  const result = await presigner.createLogoUploadUrl(parsed.data);
  return { ok: true, data: result };
}
