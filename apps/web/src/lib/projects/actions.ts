"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  projectExpenses,
  projectMembers,
  projects,
  projectTasks,
} from "@unidesk/db/schema";
import { auth } from "@/auth";

const createProjectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).default(""),
  university: z.string().trim().max(120).default(""),
  budgetLkr: z.coerce.number().int().min(0).max(10_000_000).default(0),
});

const joinProjectSchema = z.object({
  joinCode: z.string().trim().toUpperCase().min(4).max(16),
});

const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().trim().min(2).max(160),
  priority: z.enum(["high", "med", "low"]).default("med"),
  assigneeName: z.string().trim().max(80).default(""),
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

async function assertMember(projectId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: projectMembers.id })
    .from(projectMembers)
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, userId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function listMyProjects() {
  const userId = await requireUserId();
  if (!userId) return [];

  const memberships = await db
    .select({ projectId: projectMembers.projectId, role: projectMembers.role })
    .from(projectMembers)
    .where(eq(projectMembers.userId, userId));

  if (memberships.length === 0) return [];
  const projectIds = memberships.map((m) => m.projectId);

  const [projRows, taskRows, expenseRows] = await Promise.all([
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
  ]);

  return projRows.map((p) => ({
    ...p,
    tasks: taskRows.filter((t) => t.projectId === p.id),
    expenses: expenseRows.filter((e) => e.projectId === p.id),
  }));
}

export async function createProjectAction(input: z.input<typeof createProjectSchema>) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid project details." };
  }

  const joinCode = randomBytes(4).toString("hex").toUpperCase();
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
      })
      .returning();

    await tx.insert(projectMembers).values({
      projectId: proj!.id,
      userId,
      role: "owner",
    });

    return proj!;
  });

  revalidatePath("/projects");
  return { ok: true as const, projectId: created.id, joinCode: created.joinCode };
}

export async function joinProjectByCodeAction(input: z.input<typeof joinProjectSchema>) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = joinProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Enter a valid project join code." };
  }

  const [proj] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.joinCode, parsed.data.joinCode))
    .limit(1);

  if (!proj) {
    return { ok: false as const, error: "No project found with that code." };
  }

  const already = await assertMember(proj.id, userId);
  if (!already) {
    await db.insert(projectMembers).values({
      projectId: proj.id,
      userId,
      role: "member",
    });
  }

  revalidatePath("/projects");
  return { ok: true as const, projectId: proj.id };
}

export async function addProjectTaskAction(input: z.input<typeof createTaskSchema>) {
  const userId = await requireUserId();
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid task details." };
  }

  if (!(await assertMember(parsed.data.projectId, userId))) {
    return { ok: false as const, error: "Forbidden." };
  }

  await db.insert(projectTasks).values({
    projectId: parsed.data.projectId,
    title: parsed.data.title,
    priority: parsed.data.priority,
    assigneeName: parsed.data.assigneeName,
    createdById: userId,
  });

  revalidatePath("/projects");
  return { ok: true as const };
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

  if (!task || !(await assertMember(task.projectId, userId))) {
    return { ok: false as const, error: "Forbidden." };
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

  if (!(await assertMember(parsed.data.projectId, userId))) {
    return { ok: false as const, error: "Forbidden." };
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
