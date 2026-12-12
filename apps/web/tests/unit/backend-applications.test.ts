import { describe, expect, it } from "vitest";
import {
  deleteApplicationWithService,
  listApplicationsWithService,
  listSavedVacancyIdsWithService,
  saveVacancyWithService,
  trackApplicationWithService,
  unsaveVacancyWithService,
  updateApplicationStatusWithService,
  updateNoteWithService,
  type ApplicationRepository,
  type DbApplicationEventRecord,
  type DbApplicationRecord,
  type StudentActor,
} from "@/lib/applications/service";

const PUB_VAC_ID = "00000000-0000-4000-8000-000000000001";
const DRAFT_VAC_ID = "00000000-0000-4000-8000-000000000002";

function createInMemoryApplicationRepo(
  publishedIds: Set<string> = new Set([PUB_VAC_ID]),
): {
  repo: ApplicationRepository;
  apps: DbApplicationRecord[];
  events: DbApplicationEventRecord[];
} {
  const saves = new Set<string>();
  const apps: DbApplicationRecord[] = [];
  const events: DbApplicationEventRecord[] = [];
  let seq = 1;

  const repo: ApplicationRepository = {
    async isPublishedVacancy(vacancyId) {
      return publishedIds.has(vacancyId);
    },
    async listSavedVacancyIds(userId) {
      return Array.from(saves)
        .filter((k) => k.startsWith(`${userId}:`))
        .map((k) => k.split(":")[1]);
    },
    async saveVacancy(userId, vacancyId) {
      saves.add(`${userId}:${vacancyId}`);
    },
    async unsaveVacancy(userId, vacancyId) {
      saves.delete(`${userId}:${vacancyId}`);
    },
    async listApplicationsForUser(userId) {
      return apps.filter((a) => a.userId === userId);
    },
    async findApplicationForUser(userId, applicationId) {
      const app = apps.find(
        (a) => a.id === applicationId && a.userId === userId,
      );
      return app ? { ...app } : null;
    },
    async createApplication(userId, input) {
      const now = new Date();
      const record: DbApplicationRecord = {
        id: `app-${seq++}`,
        userId,
        vacancyId: input.vacancyId ?? null,
        externalTitle: input.externalTitle ?? null,
        externalCompany: input.externalCompany ?? null,
        externalUrl: input.externalUrl ?? null,
        status: input.status,
        note: input.note ?? null,
        deadline: input.deadline ?? null,
        createdAt: now,
        updatedAt: now,
      };
      apps.push(record);
      return record;
    },
    async updateApplicationStatusForUser(userId, applicationId, status) {
      const app = apps.find(
        (a) => a.id === applicationId && a.userId === userId,
      );
      if (!app) return null;
      app.status = status;
      app.updatedAt = new Date();
      return { ...app };
    },
    async updateApplicationNoteForUser(userId, applicationId, note) {
      const app = apps.find(
        (a) => a.id === applicationId && a.userId === userId,
      );
      if (!app) return null;
      app.note = note;
      app.updatedAt = new Date();
      return { ...app };
    },
    async deleteApplicationForUser(userId, applicationId) {
      const idx = apps.findIndex(
        (a) => a.id === applicationId && a.userId === userId,
      );
      if (idx === -1) return false;
      apps.splice(idx, 1);
      return true;
    },
    async writeApplicationEvent(input) {
      const event: DbApplicationEventRecord = {
        id: `evt-${seq++}`,
        applicationId: input.applicationId,
        userId: input.userId,
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
        createdAt: new Date(),
      };
      events.push(event);
      return event;
    },
  };

  return { repo, apps, events };
}

const STUDENT_A: StudentActor = { id: "student-a" };
const STUDENT_B: StudentActor = { id: "student-b" };

describe("backend applications tracker (Step 3d)", () => {
  it("prevents one student from reading, modifying, or deleting another student's applications", async () => {
    const { repo } = createInMemoryApplicationRepo();

    const created = await trackApplicationWithService(
      STUDENT_A,
      {
        externalTitle: "Embedded Firmware Intern",
        externalCompany: "Vega Innovations",
        status: "applied",
        note: "Submitted CV via portal",
      },
      repo,
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const appId = created.data.id;

    // Student B cannot list Student A's applications
    const bList = await listApplicationsWithService(STUDENT_B, repo);
    expect(bList).toEqual({ ok: true, data: [] });

    // Student B cannot change status, update note, or delete Student A's application
    const bStatus = await updateApplicationStatusWithService(
      STUDENT_B,
      appId,
      "offer",
      repo,
    );
    expect(bStatus.ok).toBe(false);

    const bNote = await updateNoteWithService(
      STUDENT_B,
      appId,
      "Tampered note",
      repo,
    );
    expect(bNote.ok).toBe(false);

    const bDelete = await deleteApplicationWithService(STUDENT_B, appId, repo);
    expect(bDelete.ok).toBe(false);

    // Student A's row remains untouched
    const aList = await listApplicationsWithService(STUDENT_A, repo);
    expect(aList.ok).toBe(true);
    if (aList.ok) {
      expect(aList.data).toHaveLength(1);
      expect(aList.data[0]?.note).toBe("Submitted CV via portal");
    }
  });

  it("records an application_events row on creation and each status change, and isolates saved vacancies", async () => {
    const { repo, events } = createInMemoryApplicationRepo();

    await saveVacancyWithService(STUDENT_A, PUB_VAC_ID, repo);
    expect(await listSavedVacancyIdsWithService(STUDENT_A, repo)).toEqual({
      ok: true,
      data: [PUB_VAC_ID],
    });
    expect(await listSavedVacancyIdsWithService(STUDENT_B, repo)).toEqual({
      ok: true,
      data: [],
    });

    await unsaveVacancyWithService(STUDENT_A, PUB_VAC_ID, repo);
    expect(await listSavedVacancyIdsWithService(STUDENT_A, repo)).toEqual({
      ok: true,
      data: [],
    });

    const created = await trackApplicationWithService(
      STUDENT_A,
      {
        externalTitle: "Software Intern",
        externalCompany: "WSO2",
        status: "saved",
      },
      repo,
    );
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await updateApplicationStatusWithService(
      STUDENT_A,
      created.data.id,
      "applied",
      repo,
    );
    await updateApplicationStatusWithService(
      STUDENT_A,
      created.data.id,
      "interview",
      repo,
    );

    expect(
      events.map((e) => `${e.fromStatus ?? "none"}->${e.toStatus}`),
    ).toEqual(["none->saved", "saved->applied", "applied->interview"]);
  });

  it("rejects invalid UUIDs, unpublished vacancies, and non-HTTP(S) external URLs", async () => {
    const { repo } = createInMemoryApplicationRepo();

    const badUuid = await saveVacancyWithService(STUDENT_A, "not-a-uuid", repo);
    expect(badUuid).toEqual({ ok: false, error: "Invalid vacancy ID.", status: 400 });

    const draftSave = await saveVacancyWithService(STUDENT_A, DRAFT_VAC_ID, repo);
    expect(draftSave).toEqual({ ok: false, error: "Vacancy not found.", status: 404 });

    const draftTrack = await trackApplicationWithService(
      STUDENT_A,
      { vacancyId: DRAFT_VAC_ID, status: "saved" },
      repo,
    );
    expect(draftTrack).toEqual({ ok: false, error: "Vacancy not found.", status: 404 });

    const xssUrl = await trackApplicationWithService(
      STUDENT_A,
      {
        externalTitle: "Role",
        externalCompany: "Co",
        externalUrl: "javascript:alert(1)",
        status: "saved",
      },
      repo,
    );
    expect(xssUrl.ok).toBe(false);
  });
});
