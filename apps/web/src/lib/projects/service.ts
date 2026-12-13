import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { normalizeUniversityId } from "@unidesk/validation/university-id";

export const JOIN_CODE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface ProjectsRepo {
  findProjectById(id: string): Promise<{
    id: string;
    ownerId: string;
    joinCode: string;
    joinCodeExpiresAt: Date;
  } | null>;
  findProjectByJoinCode(code: string): Promise<{
    id: string;
    ownerId: string;
    joinCode: string;
    joinCodeExpiresAt: Date;
  } | null>;
  updateProjectJoinCode(projectId: string, joinCode: string, expiresAt: Date): Promise<void>;
  findMember(
    projectId: string,
    userId: string,
  ): Promise<{
    projectId: string;
    userId: string;
    role: string;
    canEdit: boolean;
  } | null>;
  upsertMember(
    projectId: string,
    userId: string,
    role: "owner" | "member" | "mentor" | "lecturer",
    canEdit: boolean,
  ): Promise<void>;
  updateMemberCanEdit(projectId: string, userId: string, canEdit: boolean): Promise<void>;
  createMilestone(
    projectId: string,
    title: string,
    dueDate: Date | null,
  ): Promise<{ id: string }>;
  findMilestoneById(id: string): Promise<{
    id: string;
    projectId: string;
    dueDate: Date | null;
    completedAt: Date | null;
  } | null>;
  updateMilestone(
    id: string,
    patch: { dueDate?: Date | null; completedAt?: Date | null },
  ): Promise<void>;
  createTask(
    projectId: string,
    title: string,
    priority: string,
    assigneeName: string,
    userId: string,
  ): Promise<void>;
  createInvite(input: {
    projectId: string;
    invitedById: string;
    targetIdentifier: string;
    role: "mentor" | "lecturer";
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  consumeInvite(
    tokenHash: string,
    now: Date,
  ): Promise<{ id: string; projectId: string; role: string } | null>;
  addActivityLog(
    projectId: string,
    actorId: string,
    action: string,
    detail: string,
  ): Promise<void>;
}

export function hashInviteToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function isMilestoneOverdue(
  dueDate: Date | string | null,
  completedAt: Date | string | null,
  now = new Date(),
): boolean {
  if (!dueDate || completedAt) return false;
  return new Date(dueDate).getTime() < now.getTime();
}

const addMilestoneSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(2).max(140),
  dueDate: z.string().optional().default(""),
});

const updateMilestoneSchema = z.object({
  milestoneId: z.string().min(1),
  completed: z.boolean().optional(),
  dueDate: z.string().nullable().optional(),
});

const createInviteSchema = z.object({
  projectId: z.string().uuid(),
  identifier: z.string().trim().min(3).max(254),
  role: z.enum(["mentor", "lecturer"]),
});

const memberAccessSchema = z.object({
  projectId: z.string().uuid(),
  userId: z.string().min(1),
  canEdit: z.boolean(),
});

const joinCodeSchema = z.object({
  joinCode: z.string().trim().toUpperCase().min(4).max(16),
});

const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  priority: z.enum(["high", "med", "low"]).default("med"),
  assigneeName: z.string().trim().max(80).default(""),
});

export async function canEditProject(
  repo: ProjectsRepo,
  projectId: string,
  userId: string,
): Promise<boolean> {
  const member = await repo.findMember(projectId, userId);
  if (!member) return false;
  return member.role === "owner" || member.canEdit;
}

export async function addMilestoneWithRepo(
  input: z.input<typeof addMilestoneSchema>,
  userId: string,
  repo: ProjectsRepo,
) {
  const parsed = addMilestoneSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid milestone." };
  if (!(await canEditProject(repo, parsed.data.projectId, userId))) {
    return { ok: false as const, error: "Read-only access." };
  }
  const due = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
  if (due && Number.isNaN(due.getTime())) {
    return { ok: false as const, error: "Invalid due date." };
  }
  const created = await repo.createMilestone(parsed.data.projectId, parsed.data.title, due);
  return { ok: true as const, id: created.id };
}

export async function updateMilestoneWithRepo(
  input: z.input<typeof updateMilestoneSchema>,
  userId: string,
  repo: ProjectsRepo,
  now = new Date(),
) {
  const parsed = updateMilestoneSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid milestone update." };
  const ms = await repo.findMilestoneById(parsed.data.milestoneId);
  if (!ms || !(await canEditProject(repo, ms.projectId, userId))) {
    return { ok: false as const, error: "Read-only access." };
  }
  const patch: { dueDate?: Date | null; completedAt?: Date | null } = {};
  if (parsed.data.completed !== undefined) {
    patch.completedAt = parsed.data.completed ? now : null;
  }
  if (parsed.data.dueDate !== undefined) {
    patch.dueDate = parsed.data.dueDate ? new Date(parsed.data.dueDate) : null;
  }
  await repo.updateMilestone(ms.id, patch);
  return { ok: true as const };
}

export async function addProjectTaskWithRepo(
  input: z.input<typeof createTaskSchema>,
  userId: string,
  repo: ProjectsRepo,
) {
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid task details." };
  if (!(await canEditProject(repo, parsed.data.projectId, userId))) {
    return { ok: false as const, error: "Read-only access." };
  }
  await repo.createTask(
    parsed.data.projectId,
    parsed.data.title,
    parsed.data.priority,
    parsed.data.assigneeName,
    userId,
  );
  return { ok: true as const };
}

export async function createProjectInviteWithRepo(
  input: z.input<typeof createInviteSchema>,
  actorId: string,
  repo: ProjectsRepo,
  now = new Date(),
) {
  const parsed = createInviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid invite details." };
  const proj = await repo.findProjectById(parsed.data.projectId);
  if (!proj || proj.ownerId !== actorId) {
    return { ok: false as const, error: "Only the project owner can send invites." };
  }
  const targetIdentifier = parsed.data.identifier.includes("@")
    ? parsed.data.identifier.toLowerCase()
    : normalizeUniversityId(parsed.data.identifier);

  const rawToken = randomBytes(24).toString("base64url");
  const tokenHash = hashInviteToken(rawToken);
  const expiresAt = new Date(now.getTime() + INVITE_TTL_MS);

  await repo.createInvite({
    projectId: proj.id,
    invitedById: actorId,
    targetIdentifier,
    role: parsed.data.role,
    tokenHash,
    expiresAt,
  });

  await repo.addActivityLog(
    proj.id,
    actorId,
    "project.invite.created",
    `Invited ${targetIdentifier} as ${parsed.data.role}`,
  );

  return { ok: true as const, rawToken, targetIdentifier };
}

export async function acceptProjectInviteWithRepo(
  rawToken: string,
  userId: string,
  repo: ProjectsRepo,
  now = new Date(),
) {
  if (!rawToken || rawToken.length < 16) {
    return { ok: false as const, error: "Invalid invite link." };
  }
  const invite = await repo.consumeInvite(hashInviteToken(rawToken), now);
  if (!invite) {
    return { ok: false as const, error: "Invite link is invalid or expired." };
  }
  const role = invite.role === "lecturer" ? "lecturer" : "mentor";
  await repo.upsertMember(invite.projectId, userId, role, false);
  await repo.addActivityLog(
    invite.projectId,
    userId,
    "project.invite.accepted",
    `Joined as ${role} (read-only)`,
  );
  return { ok: true as const, projectId: invite.projectId, role };
}

export async function setMemberAccessWithRepo(
  input: z.input<typeof memberAccessSchema>,
  actorId: string,
  repo: ProjectsRepo,
) {
  const parsed = memberAccessSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid access update." };
  const proj = await repo.findProjectById(parsed.data.projectId);
  if (!proj || proj.ownerId !== actorId) {
    return { ok: false as const, error: "Only the project owner can change access." };
  }
  await repo.updateMemberCanEdit(proj.id, parsed.data.userId, parsed.data.canEdit);
  await repo.addActivityLog(
    proj.id,
    actorId,
    "project.member.access_changed",
    `Set ${parsed.data.userId} edit access to ${parsed.data.canEdit}`,
  );
  return { ok: true as const };
}

export async function joinProjectByCodeWithRepo(
  input: z.input<typeof joinCodeSchema>,
  userId: string,
  repo: ProjectsRepo,
  now = new Date(),
) {
  const parsed = joinCodeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Enter a valid project join code." };
  }
  const proj = await repo.findProjectByJoinCode(parsed.data.joinCode);
  if (!proj || proj.joinCodeExpiresAt.getTime() <= now.getTime()) {
    return { ok: false as const, error: "Project code is invalid or expired." };
  }
  const existing = await repo.findMember(proj.id, userId);
  if (!existing) {
    await repo.upsertMember(proj.id, userId, "member", true);
  }
  return { ok: true as const, projectId: proj.id };
}

export async function regenerateJoinCodeWithRepo(
  projectId: string,
  actorId: string,
  repo: ProjectsRepo,
  now = new Date(),
) {
  const proj = await repo.findProjectById(projectId);
  if (!proj || proj.ownerId !== actorId) {
    return { ok: false as const, error: "Only the project owner can regenerate codes." };
  }
  const newCode = randomBytes(4).toString("hex").toUpperCase();
  const expiresAt = new Date(now.getTime() + JOIN_CODE_TTL_MS);
  await repo.updateProjectJoinCode(proj.id, newCode, expiresAt);
  await repo.addActivityLog(
    proj.id,
    actorId,
    "project.code.regenerated",
    "Regenerated project join code (30-day expiry)",
  );
  return { ok: true as const, joinCode: newCode, expiresAt };
}
