"use server";

import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  projectActivityLogs,
  projectExpenses,
  projectMembers,
  projectMessages,
  projects,
  projectTasks,
} from "@unidesk/db/schema";
import { auth } from "@/auth";
import { createDrizzleProjectsRepo } from "@/lib/projects/drizzle-repo";
import { listProjectsForUser } from "@/lib/projects/queries";
import {
  acceptProjectInviteWithRepo,
  addMilestoneWithRepo,
  addProjectTaskWithRepo,
  canEditProject,
  createProjectInviteWithRepo,
  JOIN_CODE_TTL_MS,
  joinProjectByCodeWithRepo,
  regenerateJoinCodeWithRepo,
  setMemberAccessWithRepo,
  updateMilestoneWithRepo,
} from "@/lib/projects/service";

const PROJECT_STATUSES = ["planning", "in_progress", "at_risk", "completed"] as const;

const createProjectSchema = z.object({
  title: z.string().trim().min(2, "Give your project a name.").max(120),
  course: z.string().trim().max(80).default(""),
  status: z.enum(PROJECT_STATUSES).default("planning"),
  description: z.string().trim().max(1000).default(""),
  university: z.string().trim().max(120).default(""),
  startDate: z.string().trim().max(32).optional().default(""),
  dueDate: z.string().trim().max(32).optional().default(""),
  currency: z.string().trim().min(3).max(6).default("LKR"),
  budgetLkr: z.coerce.number().int().min(0).max(10_000_000).default(0),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Invalid colour.")
    .default("#818CF8"),
});

const updateProjectSchema = createProjectSchema.extend({
  projectId: z.string().uuid("Invalid project ID."),
});

const updateTaskStatusSchema = z.object({
  taskId: z.string().uuid(),
  status: z.enum(["todo", "in_progress", "review", "done"]),
});

const createExpenseSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(2).max(120),
  category: z
    .enum([
      "Components",
      "Materials",
      "Printing",
      "Transport",
      "Software",
      "Lab fees",
      "Food",
      "Other",
    ])
    .default("Other"),
  amountLkr: z.coerce.number().int().min(1).max(10_000_000),
});

async function requireUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

export async function listMyProjects() {
  const userId = await requireUserId();
  if (!userId) return [];
  return listProjectsForUser(userId);
}

export async function createProjectAction(input: z.input<typeof createProjectSchema>) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid project details.",
    };
  }

  const startDt = parsed.data.startDate ? new Date(`${parsed.data.startDate}T00:00:00Z`) : null;
  const dueDt = parsed.data.dueDate ? new Date(`${parsed.data.dueDate}T00:00:00Z`) : null;
  if (startDt && Number.isNaN(startDt.getTime())) {
    return { ok: false as const, error: "Invalid start date." };
  }
  if (dueDt && Number.isNaN(dueDt.getTime())) {
    return { ok: false as const, error: "Invalid deadline date." };
  }
  if (startDt && dueDt && dueDt.getTime() < startDt.getTime()) {
    return { ok: false as const, error: "The deadline is before the start date." };
  }

  const joinCode = randomBytes(4).toString("hex").toUpperCase();
  const joinCodeExpiresAt = new Date(Date.now() + JOIN_CODE_TTL_MS);

  const created = await db.transaction(async (tx) => {
    const [proj] = await tx
      .insert(projects)
      .values({
        ownerId: userId,
        title: parsed.data.title,
        course: parsed.data.course,
        status: parsed.data.status,
        description: parsed.data.description,
        university: parsed.data.university,
        startDate: startDt,
        dueDate: dueDt,
        currency: parsed.data.currency,
        budgetLkr: parsed.data.budgetLkr,
        color: parsed.data.color,
        joinCode,
        joinCodeExpiresAt,
      })
      .returning();

    await tx.insert(projectMembers).values({
      projectId: proj!.id,
      userId,
      role: "owner",
      canEdit: true,
    });

    return proj!;
  });

  revalidatePath("/projects");
  return { ok: true as const, projectId: created.id, joinCode: created.joinCode };
}

export async function joinProjectByCodeAction(input: { joinCode: string }) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await joinProjectByCodeWithRepo(input, userId, createDrizzleProjectsRepo());
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function regenerateJoinCodeAction(projectId: string) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await regenerateJoinCodeWithRepo(projectId, userId, createDrizzleProjectsRepo());
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function addProjectTaskAction(input: {
  projectId: string;
  title: string;
  priority?: "high" | "med" | "low";
  assigneeName?: string;
}) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await addProjectTaskWithRepo(input, userId, createDrizzleProjectsRepo());
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function updateProjectTaskStatusAction(
  input: z.input<typeof updateTaskStatusSchema>,
) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = updateTaskStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid task status." };
  }

  const [task] = await db
    .select({ projectId: projectTasks.projectId })
    .from(projectTasks)
    .where(eq(projectTasks.id, parsed.data.taskId))
    .limit(1);

  if (
    !task ||
    !(await canEditProject(createDrizzleProjectsRepo(), task.projectId, userId))
  ) {
    return { ok: false as const, error: "Read-only access." };
  }

  await db
    .update(projectTasks)
    .set({ status: parsed.data.status })
    .where(eq(projectTasks.id, parsed.data.taskId));

  revalidatePath("/projects");
  return { ok: true as const };
}

export async function addProjectExpenseAction(input: z.input<typeof createExpenseSchema>) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createExpenseSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid expense details." };
  }

  if (!(await canEditProject(createDrizzleProjectsRepo(), parsed.data.projectId, userId))) {
    return { ok: false as const, error: "Read-only access." };
  }

  await db.insert(projectExpenses).values({
    projectId: parsed.data.projectId,
    title: parsed.data.title,
    category: parsed.data.category,
    amountLkr: parsed.data.amountLkr,
    createdById: userId,
  });

  revalidatePath("/projects");
  return { ok: true as const };
}

export async function addMilestoneAction(input: {
  projectId: string;
  title: string;
  dueDate?: string;
}) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await addMilestoneWithRepo(input, userId, createDrizzleProjectsRepo());
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function updateMilestoneAction(input: {
  milestoneId: string;
  completed?: boolean;
  dueDate?: string | null;
}) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await updateMilestoneWithRepo(input, userId, createDrizzleProjectsRepo());
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function createProjectInviteAction(input: {
  projectId: string;
  identifier: string;
  role: "mentor" | "lecturer";
}) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await createProjectInviteWithRepo(
    input,
    userId,
    createDrizzleProjectsRepo(),
  );
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function acceptProjectInviteAction(token: string) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };
  const res = await acceptProjectInviteWithRepo(
    token,
    userId,
    createDrizzleProjectsRepo(),
  );
  if (res.ok) revalidatePath("/projects");
  return res;
}

export async function setMemberAccessAction(input: {
  projectId: string;
  userId: string;
  canEdit: boolean;
}) {
  const actorId = await requireUserId();
  if (!actorId) return { ok: false as const, error: "Please log in first." };
  const res = await setMemberAccessWithRepo(
    input,
    actorId,
    createDrizzleProjectsRepo(),
  );
  if (res.ok) revalidatePath("/projects");
  return res;
}

const sendProjectMessageSchema = z.object({
  projectId: z.string().uuid(),
  body: z.string().trim().min(1, "Write a message first.").max(600),
});

export async function sendProjectMessageAction(
  rawInput: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "Please log in first." };

  const parsed = sendProjectMessageSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid message.",
    };
  }

  const repo = createDrizzleProjectsRepo();
  const membership = await repo.findMember(parsed.data.projectId, userId);
  if (!membership) {
    return { ok: false, error: "You are not a member of this project." };
  }

  await db.insert(projectMessages).values({
    projectId: parsed.data.projectId,
    authorId: userId,
    body: parsed.data.body,
  });

  revalidatePath("/projects");
  return { ok: true };
}

const updateProjectStatusSchema = z.object({
  projectId: z.string().uuid(),
  status: z.enum(["planning", "in_progress", "at_risk", "completed"]),
});

export async function updateProjectStatusAction(
  rawInput: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "Please log in first." };

  const parsed = updateProjectStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid project status." };
  }

  const repo = createDrizzleProjectsRepo();
  const membership = await repo.findMember(parsed.data.projectId, userId);
  if (!membership || !membership.canEdit) {
    return { ok: false, error: "You do not have permission to update status." };
  }

  await db
    .update(projects)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(projects.id, parsed.data.projectId));

  revalidatePath("/projects");
  return { ok: true };
}

export async function updateProjectAction(
  rawInput: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "Please log in first." };

  const parsed = updateProjectSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid project settings.",
    };
  }

  const startDt = parsed.data.startDate ? new Date(`${parsed.data.startDate}T00:00:00Z`) : null;
  const dueDt = parsed.data.dueDate ? new Date(`${parsed.data.dueDate}T00:00:00Z`) : null;
  if (startDt && Number.isNaN(startDt.getTime())) {
    return { ok: false, error: "Invalid start date." };
  }
  if (dueDt && Number.isNaN(dueDt.getTime())) {
    return { ok: false, error: "Invalid deadline date." };
  }
  if (startDt && dueDt && dueDt.getTime() < startDt.getTime()) {
    return { ok: false, error: "The deadline is before the start date." };
  }

  const repo = createDrizzleProjectsRepo();
  const project = await repo.findProjectById(parsed.data.projectId);
  if (!project || project.ownerId !== userId) {
    return { ok: false, error: "Only the project owner can edit project settings." };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(projects)
      .set({
        title: parsed.data.title,
        course: parsed.data.course,
        status: parsed.data.status,
        description: parsed.data.description,
        startDate: startDt,
        dueDate: dueDt,
        currency: parsed.data.currency,
        budgetLkr: parsed.data.budgetLkr,
        color: parsed.data.color,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, parsed.data.projectId));

    await tx.insert(projectActivityLogs).values({
      projectId: parsed.data.projectId,
      actorId: userId,
      action: "project_updated",
      detail: `Updated settings for "${parsed.data.title}"`,
    });
  });

  revalidatePath("/projects");
  return { ok: true };
}

export async function deleteProjectAction(
  rawProjectId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!userId) return { ok: false, error: "Please log in first." };

  const idParsed = z.string().uuid("Invalid project ID.").safeParse(rawProjectId);
  if (!idParsed.success) {
    return { ok: false, error: "Invalid project ID." };
  }

  const repo = createDrizzleProjectsRepo();
  const project = await repo.findProjectById(idParsed.data);
  if (!project || project.ownerId !== userId) {
    return { ok: false, error: "Only the project owner can delete this project." };
  }

  await db.delete(projects).where(eq(projects.id, idParsed.data));
  revalidatePath("/projects");
  return { ok: true };
}
