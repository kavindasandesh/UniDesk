import { z } from "zod";
import {
  trackApplicationSchema,
  updateApplicationStatusSchema,
  updateNoteSchema,
  type ApplicationStatusValue,
  type TrackApplicationInput,
} from "@unidesk/validation/applications";

export interface StudentActor {
  id: string;
}

export interface DbApplicationRecord {
  id: string;
  userId: string;
  vacancyId: string | null;
  externalTitle: string | null;
  externalCompany: string | null;
  externalUrl: string | null;
  status: ApplicationStatusValue;
  note: string | null;
  deadline: string | null;
  createdAt: Date;
  updatedAt: Date;
  vacancyTitle?: string | null;
  vacancyCompany?: string | null;
  vacancyDeadline?: string | null;
}

export interface DbApplicationEventRecord {
  id: string;
  applicationId: string;
  userId: string;
  fromStatus: string | null;
  toStatus: string;
  createdAt: Date;
}

export interface ApplicationRepository {
  isPublishedVacancy(vacancyId: string): Promise<boolean>;
  listSavedVacancyIds(userId: string): Promise<string[]>;
  saveVacancy(userId: string, vacancyId: string): Promise<void>;
  unsaveVacancy(userId: string, vacancyId: string): Promise<void>;
  listApplicationsForUser(userId: string): Promise<DbApplicationRecord[]>;
  findApplicationForUser(
    userId: string,
    applicationId: string,
  ): Promise<DbApplicationRecord | null>;
  createApplication(
    userId: string,
    input: {
      vacancyId?: string | null;
      externalTitle?: string | null;
      externalCompany?: string | null;
      externalUrl?: string | null;
      status: ApplicationStatusValue;
      note?: string | null;
      deadline?: string | null;
    },
  ): Promise<DbApplicationRecord>;
  updateApplicationStatusForUser(
    userId: string,
    applicationId: string,
    status: ApplicationStatusValue,
  ): Promise<DbApplicationRecord | null>;
  updateApplicationNoteForUser(
    userId: string,
    applicationId: string,
    note: string,
  ): Promise<DbApplicationRecord | null>;
  deleteApplicationForUser(
    userId: string,
    applicationId: string,
  ): Promise<boolean>;
  writeApplicationEvent(input: {
    applicationId: string;
    userId: string;
    fromStatus: string | null;
    toStatus: string;
  }): Promise<DbApplicationEventRecord>;
}

export type ApplicationServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: 400 | 401 | 404 };

function requireStudent(
  actor: StudentActor | null | undefined,
): { ok: true; userId: string } | { ok: false; error: string; status: 401 } {
  if (!actor || !actor.id) {
    return { ok: false, error: "Authentication required.", status: 401 };
  }
  return { ok: true, userId: actor.id };
}

export async function listSavedVacancyIdsWithService(
  actor: StudentActor | null | undefined,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<string[]>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;
  const ids = await repo.listSavedVacancyIds(authCheck.userId);
  return { ok: true, data: ids };
}

export async function saveVacancyWithService(
  actor: StudentActor | null | undefined,
  vacancyId: string,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<{ vacancyId: string }>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;
  const parsedId = z.string().uuid().safeParse(vacancyId.trim());
  if (!parsedId.success) {
    return { ok: false, error: "Invalid vacancy ID.", status: 400 };
  }
  const published = await repo.isPublishedVacancy(parsedId.data);
  if (!published) {
    return { ok: false, error: "Vacancy not found.", status: 404 };
  }
  await repo.saveVacancy(authCheck.userId, parsedId.data);
  return { ok: true, data: { vacancyId: parsedId.data } };
}

export async function unsaveVacancyWithService(
  actor: StudentActor | null | undefined,
  vacancyId: string,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<{ vacancyId: string }>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;
  const parsedId = z.string().uuid().safeParse(vacancyId.trim());
  if (!parsedId.success) {
    return { ok: false, error: "Invalid vacancy ID.", status: 400 };
  }
  await repo.unsaveVacancy(authCheck.userId, parsedId.data);
  return { ok: true, data: { vacancyId: parsedId.data } };
}

export async function listApplicationsWithService(
  actor: StudentActor | null | undefined,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<DbApplicationRecord[]>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;
  const rows = await repo.listApplicationsForUser(authCheck.userId);
  return { ok: true, data: rows };
}

export async function trackApplicationWithService(
  actor: StudentActor | null | undefined,
  rawInput: TrackApplicationInput,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<DbApplicationRecord>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;

  const parsed = trackApplicationSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid application details.",
      status: 400,
    };
  }

  if (parsed.data.vacancyId) {
    const published = await repo.isPublishedVacancy(parsed.data.vacancyId);
    if (!published) {
      return { ok: false, error: "Vacancy not found.", status: 404 };
    }
  }

  const created = await repo.createApplication(authCheck.userId, {
    vacancyId: parsed.data.vacancyId ?? null,
    externalTitle: parsed.data.externalTitle ?? null,
    externalCompany: parsed.data.externalCompany ?? null,
    externalUrl: parsed.data.externalUrl || null,
    status: parsed.data.status,
    note: parsed.data.note ?? null,
    deadline: parsed.data.deadline || null,
  });

  await repo.writeApplicationEvent({
    applicationId: created.id,
    userId: authCheck.userId,
    fromStatus: null,
    toStatus: created.status,
  });

  return { ok: true, data: created };
}

export async function updateApplicationStatusWithService(
  actor: StudentActor | null | undefined,
  applicationId: string,
  status: ApplicationStatusValue,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<DbApplicationRecord>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;

  const parsed = updateApplicationStatusSchema.safeParse({
    applicationId,
    status,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid status.",
      status: 400,
    };
  }

  const existing = await repo.findApplicationForUser(
    authCheck.userId,
    parsed.data.applicationId,
  );
  if (!existing) {
    return { ok: false, error: "Application not found.", status: 404 };
  }

  const updated = await repo.updateApplicationStatusForUser(
    authCheck.userId,
    parsed.data.applicationId,
    parsed.data.status,
  );
  if (!updated) {
    return { ok: false, error: "Application not found.", status: 404 };
  }

  if (existing.status !== updated.status) {
    await repo.writeApplicationEvent({
      applicationId: updated.id,
      userId: authCheck.userId,
      fromStatus: existing.status,
      toStatus: updated.status,
    });
  }

  return { ok: true, data: updated };
}

export async function updateNoteWithService(
  actor: StudentActor | null | undefined,
  applicationId: string,
  note: string,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<DbApplicationRecord>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;

  const parsed = updateNoteSchema.safeParse({ applicationId, note });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid note.",
      status: 400,
    };
  }

  const updated = await repo.updateApplicationNoteForUser(
    authCheck.userId,
    parsed.data.applicationId,
    parsed.data.note,
  );
  if (!updated) {
    return { ok: false, error: "Application not found.", status: 404 };
  }

  return { ok: true, data: updated };
}

export async function deleteApplicationWithService(
  actor: StudentActor | null | undefined,
  applicationId: string,
  repo: ApplicationRepository,
): Promise<ApplicationServiceResult<{ applicationId: string }>> {
  const authCheck = requireStudent(actor);
  if (!authCheck.ok) return authCheck;

  const deleted = await repo.deleteApplicationForUser(
    authCheck.userId,
    applicationId,
  );
  if (!deleted) {
    return { ok: false, error: "Application not found.", status: 404 };
  }

  return { ok: true, data: { applicationId } };
}
