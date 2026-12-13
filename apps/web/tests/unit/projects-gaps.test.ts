import { describe, expect, it } from "vitest";
import {
  acceptProjectInviteWithRepo,
  addMilestoneWithRepo,
  addProjectTaskWithRepo,
  createProjectInviteWithRepo,
  isMilestoneOverdue,
  joinProjectByCodeWithRepo,
  regenerateJoinCodeWithRepo,
  setMemberAccessWithRepo,
  updateMilestoneWithRepo,
  type ProjectsRepo,
} from "@/lib/projects/service";

function createInMemoryProjectsRepo(): ProjectsRepo & {
  projects: Array<{
    id: string;
    ownerId: string;
    joinCode: string;
    joinCodeExpiresAt: Date;
  }>;
  members: Array<{
    projectId: string;
    userId: string;
    role: "owner" | "member" | "mentor" | "lecturer";
    canEdit: boolean;
  }>;
  milestones: Array<{
    id: string;
    projectId: string;
    title: string;
    dueDate: Date | null;
    completedAt: Date | null;
  }>;
  invites: Array<{
    id: string;
    projectId: string;
    role: "mentor" | "lecturer";
    tokenHash: string;
    expiresAt: Date;
    usedAt: Date | null;
  }>;
  tasks: Array<{ id: string; projectId: string; title: string }>;
  logs: Array<{ projectId: string; actorId: string; action: string; detail: string }>;
} {
  const state = {
    projects: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        ownerId: "owner-1",
        joinCode: "OLDCODE1",
        joinCodeExpiresAt: new Date("2026-12-20T00:00:00Z"),
      },
    ],
    members: [
      {
        projectId: "11111111-1111-4111-8111-111111111111",
        userId: "owner-1",
        role: "owner",
        canEdit: true,
      },
    ] as Array<{
      projectId: string;
      userId: string;
      role: "owner" | "member" | "mentor" | "lecturer";
      canEdit: boolean;
    }>,
    milestones: [] as Array<{
      id: string;
      projectId: string;
      title: string;
      dueDate: Date | null;
      completedAt: Date | null;
    }>,
    invites: [] as Array<{
      id: string;
      projectId: string;
      role: "mentor" | "lecturer";
      tokenHash: string;
      expiresAt: Date;
      usedAt: Date | null;
    }>,
    tasks: [] as Array<{ id: string; projectId: string; title: string }>,
    logs: [] as Array<{ projectId: string; actorId: string; action: string; detail: string }>,
    async findProjectById(id: string) {
      return state.projects.find((p) => p.id === id) ?? null;
    },
    async findProjectByJoinCode(code: string) {
      return state.projects.find((p) => p.joinCode === code) ?? null;
    },
    async updateProjectJoinCode(projectId: string, joinCode: string, expiresAt: Date) {
      const p = state.projects.find((x) => x.id === projectId);
      if (p) {
        p.joinCode = joinCode;
        p.joinCodeExpiresAt = expiresAt;
      }
    },
    async findMember(projectId: string, userId: string) {
      return (
        state.members.find(
          (m) => m.projectId === projectId && m.userId === userId,
        ) ?? null
      );
    },
    async upsertMember(
      projectId: string,
      userId: string,
      role: "owner" | "member" | "mentor" | "lecturer",
      canEdit: boolean,
    ) {
      const existing = state.members.find(
        (m) => m.projectId === projectId && m.userId === userId,
      );
      if (existing) {
        existing.role = role;
        existing.canEdit = canEdit;
      } else {
        state.members.push({ projectId, userId, role, canEdit });
      }
    },
    async updateMemberCanEdit(projectId: string, userId: string, canEdit: boolean) {
      const m = state.members.find(
        (x) => x.projectId === projectId && x.userId === userId,
      );
      if (m) m.canEdit = canEdit;
    },
    async createMilestone(projectId: string, title: string, dueDate: Date | null) {
      const row = {
        id: `ms-${state.milestones.length + 1}`,
        projectId,
        title,
        dueDate,
        completedAt: null,
      };
      state.milestones.push(row);
      return row;
    },
    async findMilestoneById(id: string) {
      return state.milestones.find((m) => m.id === id) ?? null;
    },
    async updateMilestone(
      id: string,
      patch: { dueDate?: Date | null; completedAt?: Date | null },
    ) {
      const m = state.milestones.find((x) => x.id === id);
      if (m) {
        if (patch.dueDate !== undefined) m.dueDate = patch.dueDate;
        if (patch.completedAt !== undefined) m.completedAt = patch.completedAt;
      }
    },
    async createTask(
      projectId: string,
      title: string,
      _priority: string,
      _assigneeName: string,
      _userId: string,
    ) {
      state.tasks.push({ id: `t-${state.tasks.length + 1}`, projectId, title });
    },
    async createInvite(input: {
      projectId: string;
      invitedById: string;
      targetIdentifier: string;
      role: "mentor" | "lecturer";
      tokenHash: string;
      expiresAt: Date;
    }) {
      state.invites.push({
        id: `inv-${state.invites.length + 1}`,
        projectId: input.projectId,
        role: input.role,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        usedAt: null,
      });
    },
    async consumeInvite(tokenHash: string, now: Date) {
      const inv = state.invites.find(
        (i) =>
          i.tokenHash === tokenHash &&
          i.usedAt === null &&
          i.expiresAt.getTime() > now.getTime(),
      );
      if (!inv) return null;
      inv.usedAt = now;
      return inv;
    },
    async addActivityLog(
      projectId: string,
      actorId: string,
      action: string,
      detail: string,
    ) {
      state.logs.push({ projectId, actorId, action, detail });
    },
  };
  return state;
}

const PID = "11111111-1111-4111-8111-111111111111";

describe("Projects gaps (milestones, mentor/lecturer invites, 30-day join codes)", () => {
  it("handles milestones add, complete, due-date edit, and overdue detection", async () => {
    const repo = createInMemoryProjectsRepo();
    const now = new Date("2026-12-13T12:00:00Z");

    const added = await addMilestoneWithRepo(
      { projectId: PID, title: "Prototype Demo", dueDate: "2026-12-10T00:00:00Z" },
      "owner-1",
      repo,
    );
    expect(added.ok).toBe(true);
    expect(isMilestoneOverdue(repo.milestones[0]!.dueDate, repo.milestones[0]!.completedAt, now)).toBe(true);

    await updateMilestoneWithRepo(
      { milestoneId: repo.milestones[0]!.id, completed: true },
      "owner-1",
      repo,
      now,
    );
    expect(isMilestoneOverdue(repo.milestones[0]!.dueDate, repo.milestones[0]!.completedAt, now)).toBe(false);

    await updateMilestoneWithRepo(
      {
        milestoneId: repo.milestones[0]!.id,
        completed: false,
        dueDate: "2026-12-25T00:00:00Z",
      },
      "owner-1",
      repo,
      now,
    );
    expect(isMilestoneOverdue(repo.milestones[0]!.dueDate, repo.milestones[0]!.completedAt, now)).toBe(false);
  });

  it("enforces single-use 7-day mentor/lecturer invites, read-only default, access grant, and audit log", async () => {
    const repo = createInMemoryProjectsRepo();
    const t0 = new Date("2026-12-01T00:00:00Z");

    const inv = await createProjectInviteWithRepo(
      { projectId: PID, identifier: "EN121385", role: "mentor" },
      "owner-1",
      repo,
      t0,
    );
    expect(inv.ok).toBe(true);
    if (!inv.ok) return;
    expect(repo.logs.some((l) => l.action === "project.invite.created")).toBe(true);

    // Expired after 7 days
    const day8 = new Date("2026-12-09T00:00:00Z");
    const expired = await acceptProjectInviteWithRepo(inv.rawToken, "mentor-1", repo, day8);
    expect(expired.ok).toBe(false);

    // Valid within 7 days
    const inv2 = await createProjectInviteWithRepo(
      { projectId: PID, identifier: "mentor@uni.lk", role: "lecturer" },
      "owner-1",
      repo,
      t0,
    );
    expect(inv2.ok).toBe(true);
    if (!inv2.ok) return;

    const day2 = new Date("2026-12-03T00:00:00Z");
    const accepted = await acceptProjectInviteWithRepo(inv2.rawToken, "lecturer-1", repo, day2);
    expect(accepted.ok).toBe(true);
    expect(repo.logs.some((l) => l.action === "project.invite.accepted")).toBe(true);

    // Single-use: second attempt fails
    const reused = await acceptProjectInviteWithRepo(inv2.rawToken, "lecturer-2", repo, day2);
    expect(reused.ok).toBe(false);

    // Read-only by default
    const blockedTask = await addProjectTaskWithRepo(
      { projectId: PID, title: "Unauthorized task", priority: "med", assigneeName: "" },
      "lecturer-1",
      repo,
    );
    expect(blockedTask.ok).toBe(false);

    // Owner grants edit access -> logged -> edit succeeds
    const granted = await setMemberAccessWithRepo(
      { projectId: PID, userId: "lecturer-1", canEdit: true },
      "owner-1",
      repo,
    );
    expect(granted.ok).toBe(true);
    expect(repo.logs.some((l) => l.action === "project.member.access_changed")).toBe(true);

    const allowedTask = await addProjectTaskWithRepo(
      { projectId: PID, title: "Mentor approved task", priority: "high", assigneeName: "" },
      "lecturer-1",
      repo,
    );
    expect(allowedTask.ok).toBe(true);
  });

  it("rejects expired and replaced project join codes", async () => {
    const repo = createInMemoryProjectsRepo();
    const afterExpiry = new Date("2026-12-21T00:00:00Z");

    const expiredJoin = await joinProjectByCodeWithRepo(
      { joinCode: "OLDCODE1" },
      "student-2",
      repo,
      afterExpiry,
    );
    expect(expiredJoin.ok).toBe(false);

    const regenTime = new Date("2026-12-13T00:00:00Z");
    const regen = await regenerateJoinCodeWithRepo(PID, "owner-1", repo, regenTime);
    expect(regen.ok).toBe(true);
    if (!regen.ok) return;
    expect(regen.joinCode).not.toBe("OLDCODE1");
    expect(repo.logs.some((l) => l.action === "project.code.regenerated")).toBe(true);

    // Old replaced code fails even before expiry
    const oldJoin = await joinProjectByCodeWithRepo(
      { joinCode: "OLDCODE1" },
      "student-2",
      repo,
      regenTime,
    );
    expect(oldJoin.ok).toBe(false);

    // New code succeeds within 30 days
    const newJoin = await joinProjectByCodeWithRepo(
      { joinCode: regen.joinCode },
      "student-2",
      repo,
      regenTime,
    );
    expect(newJoin.ok).toBe(true);
  });
});
