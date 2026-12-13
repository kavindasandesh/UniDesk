"use server";

import { asc, desc, eq, inArray } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  projectActivityLogs,
  projectExpenses,
  projectMembers,
  projectMilestones,
  projects,
  projectTasks,
  users,
} from "@unidesk/db/schema";
import { auth } from "@/auth";
import { createDrizzleProjectsRepo } from "@/lib/projects/drizzle-repo";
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

const createProjectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).default(""),
  university: z.string().trim().max(120).default(""),
  budgetLkr: z.coerce.number().int().min(0).max(10_000_000).default(0),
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

  const memberships = await db
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.userId, userId));

  if (memberships.length === 0) return [];
  const projectIds = memberships.map((m) => m.projectId);

  const [projRows, taskRows, expenseRows, milestoneRows, memberRows, logRows] =
    await Promise.all([
      db
        .select()
        .from(projects)
        .where(inArray(projects.id, projectIds))
        .orderBy(desc(projects.createdAt)),
      db
        .select()
        .from(projectTasks)
        .where(inArray(projectTasks.projectId, projectIds))
        .orderBy(desc(projectTasks.createdAt)),
      db
        .select()
        .from(projectExpenses)
        .where(inArray(projectExpenses.projectId, projectIds))
        .orderBy(desc(projectExpenses.createdAt)),
      db
        .select()
        .from(projectMilestones)
        .where(inArray(projectMilestones.projectId, projectIds))
        .orderBy(asc(projectMilestones.dueDate), asc(projectMilestones.createdAt)),
      db
        .select({
          projectId: projectMembers.projectId,
          userId: projectMembers.userId,
          role: projectMembers.role,
          canEdit: projectMembers.canEdit,
          fullName: users.fullName,
        })
        .from(projectMembers)
        .leftJoin(users, eq(projectMembers.userId, users.id))
        .where(inArray(projectMembers.projectId, projectIds)),
      db
        .select({
          id: projectActivityLogs.id,
          projectId: projectActivityLogs.projectId,
          action: projectActivityLogs.action,
          detail: projectActivityLogs.detail,
          createdAt: projectActivityLogs.createdAt,
          actorName: users.fullName,
        })
        .from(projectActivityLogs)
        .leftJoin(users, eq(projectActivityLogs.actorId, users.id))
        .where(inArray(projectActivityLogs.projectId, projectIds))
        .orderBy(desc(projectActivityLogs.createdAt)),
    ]);

  return projRows.map((p) => {
    const members = memberRows.filter((m) => m.projectId === p.id);
    const me = members.find((m) => m.userId === userId);
    return {
      ...p,
      myCanEdit: me ? me.role === "owner" || me.canEdit : false,
      isOwner: p.ownerId === userId,
      tasks: taskRows.filter((t) => t.projectId === p.id),
      expenses: expenseRows.filter((e) => e.projectId === p.id),
      milestones: milestoneRows.filter((ms) => ms.projectId === p.id),
      members,
      activityLogs: logRows.filter((l) => l.projectId === p.id),
    };
  });
}

export async function createProjectAction(input: z.input<typeof createProjectSchema>) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid project details." };
  }

  const joinCode = randomBytes(4).toString("hex").toUpperCase();
  const joinCodeExpiresAt = new Date(Date.now() + JOIN_CODE_TTL_MS);

  const created = await db.transaction(async (tx) => {
    const [proj] = await tx
      .insert(projects)
      .values({
        ownerId: userId,
        title: parsed.data.title,
        description: parsed.data.description,
        university: parsed.data.university,
        budgetLkr: parsed.data.budgetLkr,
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
