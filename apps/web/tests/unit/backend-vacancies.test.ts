import { describe, expect, it } from "vitest";
import {
  createVacancyWithService,
  getPublicVacancyWithService,
  listAdminVacanciesWithService,
  listPublicVacanciesWithService,
  requestLogoUploadWithService,
  setVacancyStatusWithService,
  updateVacancyWithService,
  type DbVacancyRecord,
  type VacancyActor,
  type VacancyRepository,
} from "@/lib/vacancies/service";
import type { R2Presigner } from "@/lib/storage/r2";

function createInMemoryVacancyRepo(): {
  repo: VacancyRepository;
  rows: DbVacancyRecord[];
  audits: Array<{
    actorId: string;
    action: string;
    targetId: string;
    detail?: string;
  }>;
} {
  const rows: DbVacancyRecord[] = [];
  const audits: Array<{
    actorId: string;
    action: string;
    targetId: string;
    detail?: string;
  }> = [];
  let seq = 1;

  const repo: VacancyRepository = {
    async listPublished({ q, type, field, offset, limit }) {
      return rows
        .filter((r) => r.status === "published")
        .filter((r) => (!type || r.type === type) && (!field || r.field === field))
        .filter((r) =>
          !q
            ? true
            : [r.title, r.company, r.location ?? "", r.field ?? "", r.description]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
        )
        .slice(offset, offset + limit);
    },
    async listAllForAdmin() {
      return [...rows];
    },
    async findById(id) {
      return rows.find((r) => r.id === id) ?? null;
    },
    async createDraft(input) {
      const now = new Date();
      const record: DbVacancyRecord = {
        id: `00000000-0000-4000-8000-${String(seq++).padStart(12, "0")}`,
        title: input.title,
        company: input.company,
        type: input.type,
        field: input.field ?? null,
        location: input.location ?? null,
        deadline: input.deadline || null,
        description: input.description,
        eligibility: input.eligibility ?? null,
        applyUrl: input.applyUrl,
        logoUrl: input.logoUrl || null,
        status: "draft",
        createdBy: input.createdBy,
        createdAt: now,
        updatedAt: now,
      };
      rows.push(record);
      return record;
    },
    async updateById(id, input) {
      const existing = rows.find((r) => r.id === id);
      if (!existing) return null;
      existing.title = input.title;
      existing.company = input.company;
      existing.type = input.type;
      existing.field = input.field ?? null;
      existing.location = input.location ?? null;
      existing.deadline = input.deadline || null;
      existing.description = input.description;
      existing.eligibility = input.eligibility ?? null;
      existing.applyUrl = input.applyUrl;
      existing.logoUrl = input.logoUrl || null;
      existing.updatedAt = new Date();
      return existing;
    },
    async updateStatus(id, status) {
      const existing = rows.find((r) => r.id === id);
      if (!existing) return null;
      existing.status = status;
      existing.updatedAt = new Date();
      return existing;
    },
    async writeAuditLog(entry) {
      audits.push(entry);
    },
  };

  return { repo, rows, audits };
}

const ADMIN: VacancyActor = { id: "admin-1", role: "admin" };
const STUDENT: VacancyActor = { id: "student-1", role: "student" };

const SAMPLE_INPUT = {
  title: "Software Engineering Intern",
  company: "WSO2",
  type: "Internship" as const,
  field: "Software & Computing",
  location: "Colombo 03",
  deadline: "2027-01-15",
  description: "Work with distributed engineering squads on open-source APIs.",
  eligibility: "3rd-year Computing undergraduates",
  applyUrl: "https://wso2.com/careers",
  logoUrl: "",
};

const fakePresigner: R2Presigner = {
  async createLogoUploadUrl({ contentType }) {
    return {
      uploadUrl: `https://r2.example.com/presigned?ct=${encodeURIComponent(contentType)}`,
      objectKey: "logos/mock-logo.png",
    };
  },
};

describe("backend vacancies & admin (Step 3c)", () => {
  it("blocks students and unauthenticated callers from admin vacancy mutations", async () => {
    const { repo } = createInMemoryVacancyRepo();
    const createdByAdmin = await createVacancyWithService(
      ADMIN,
      SAMPLE_INPUT,
      repo,
    );
    expect(createdByAdmin.ok).toBe(true);
    if (!createdByAdmin.ok) return;

    const studentCreate = await createVacancyWithService(
      STUDENT,
      SAMPLE_INPUT,
      repo,
    );
    expect(studentCreate).toEqual({
      ok: false,
      error: "Admin access required.",
      status: 403,
    });

    const studentPublish = await setVacancyStatusWithService(
      STUDENT,
      createdByAdmin.data.id,
      "published",
      repo,
    );
    expect(studentPublish).toEqual({
      ok: false,
      error: "Admin access required.",
      status: 403,
    });

    const studentListAdmin = await listAdminVacanciesWithService(STUDENT, repo);
    expect(studentListAdmin).toEqual({
      ok: false,
      error: "Admin access required.",
      status: 403,
    });

    const anonPublish = await setVacancyStatusWithService(
      null,
      createdByAdmin.data.id,
      "published",
      repo,
    );
    expect(anonPublish).toEqual({
      ok: false,
      error: "Authentication required.",
      status: 401,
    });
  });

  it("never exposes draft, closed, or hidden vacancies in public queries and logs every status change", async () => {
    const { repo, audits } = createInMemoryVacancyRepo();
    const created = await createVacancyWithService(ADMIN, SAMPLE_INPUT, repo);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const vacancyId = created.data.id;

    // Draft must not appear in public list or detail
    expect((await listPublicVacanciesWithService({}, repo)).items).toHaveLength(0);
    expect(await getPublicVacancyWithService(vacancyId, repo)).toBeNull();

    // Publish -> appears in public queries + audit log recorded
    const published = await setVacancyStatusWithService(
      ADMIN,
      vacancyId,
      "published",
      repo,
    );
    expect(published.ok).toBe(true);
    expect((await listPublicVacanciesWithService({}, repo)).items).toHaveLength(1);
    expect(await getPublicVacancyWithService(vacancyId, repo)).not.toBeNull();

    // Edit -> audit log recorded
    const edited = await updateVacancyWithService(
      ADMIN,
      vacancyId,
      { ...SAMPLE_INPUT, title: "Platform Engineering Intern" },
      repo,
    );
    expect(edited.ok).toBe(true);

    // Close & Hide -> removed from public queries + audit log recorded
    await setVacancyStatusWithService(ADMIN, vacancyId, "closed", repo);
    expect((await listPublicVacanciesWithService({}, repo)).items).toHaveLength(0);

    await setVacancyStatusWithService(ADMIN, vacancyId, "hidden", repo);
    expect(await getPublicVacancyWithService(vacancyId, repo)).toBeNull();

    expect(audits.map((a) => a.action)).toEqual([
      "vacancy.create",
      "vacancy.publish",
      "vacancy.edit",
      "vacancy.close",
      "vacancy.hide",
    ]);
  });

  it("enforces admin role, PNG/JPG/WebP type, and 1 MB size limit on presigned R2 logo uploads", async () => {
    const studentAttempt = await requestLogoUploadWithService(
      STUDENT,
      { filename: "logo.png", contentType: "image/png", sizeBytes: 1024 },
      fakePresigner,
    );
    expect(studentAttempt.ok).toBe(false);
    if (!studentAttempt.ok) {
      expect(studentAttempt.status).toBe(403);
    }

    const badMime = await requestLogoUploadWithService(
      ADMIN,
      {
        filename: "logo.svg",
        contentType: "image/svg+xml" as "image/png",
        sizeBytes: 1024,
      },
      fakePresigner,
    );
    expect(badMime.ok).toBe(false);

    const tooBig = await requestLogoUploadWithService(
      ADMIN,
      {
        filename: "logo.png",
        contentType: "image/png",
        sizeBytes: 1_048_577,
      },
      fakePresigner,
    );
    expect(tooBig.ok).toBe(false);

    const valid = await requestLogoUploadWithService(
      ADMIN,
      { filename: "logo.webp", contentType: "image/webp", sizeBytes: 250_000 },
      fakePresigner,
    );
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.objectKey).toBe("logos/mock-logo.png");
    }
  });
});
