"use server";

import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  borrowRequests,
  resources,
  studyResources,
  users,
} from "@unidesk/db/schema";
import { auth } from "@/auth";
import {
  createResourceSchema,
  respondBorrowRequestWithRepo,
  withdrawBorrowRequestWithRepo,
} from "@/lib/resources/service";
import { createBorrowRepo } from "@/lib/resources/drizzle-repo";

const borrowRequestSchema = z.object({
  resourceId: z.string().uuid(),
  message: z.string().trim().min(3).max(500),
});

const respondBorrowSchema = z.object({
  requestId: z.string().uuid(),
  status: z.enum(["accepted", "declined"]),
});

export async function listResourcesWorkspace() {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const [items, incoming, myRequests] = await Promise.all([
    db
      .select({
        id: resources.id,
        ownerId: resources.ownerId,
        ownerName: users.fullName,
        title: resources.title,
        mode: resources.mode,
        condition: resources.condition,
        priceLkr: resources.priceLkr,
        university: resources.university,
        description: resources.description,
        status: resources.status,
        createdAt: resources.createdAt,
      })
      .from(resources)
      .leftJoin(users, eq(resources.ownerId, users.id))
      .where(eq(resources.status, "available"))
      .orderBy(desc(resources.createdAt))
      .limit(100),
    userId
      ? db
          .select({
            id: borrowRequests.id,
            resourceId: borrowRequests.resourceId,
            resourceTitle: resources.title,
            requesterName: users.fullName,
            message: borrowRequests.message,
            status: borrowRequests.status,
            createdAt: borrowRequests.createdAt,
          })
          .from(borrowRequests)
          .innerJoin(resources, eq(borrowRequests.resourceId, resources.id))
          .leftJoin(users, eq(borrowRequests.requesterId, users.id))
          .where(eq(resources.ownerId, userId))
          .orderBy(desc(borrowRequests.createdAt))
          .limit(50)
      : Promise.resolve([]),
    userId
      ? db
          .select({
            id: borrowRequests.id,
            resourceId: borrowRequests.resourceId,
            resourceTitle: resources.title,
            message: borrowRequests.message,
            status: borrowRequests.status,
            createdAt: borrowRequests.createdAt,
          })
          .from(borrowRequests)
          .innerJoin(resources, eq(borrowRequests.resourceId, resources.id))
          .where(eq(borrowRequests.requesterId, userId))
          .orderBy(desc(borrowRequests.createdAt))
          .limit(50)
      : Promise.resolve([]),
  ]);

  return { items, incoming, myRequests };
}

export async function createResourceAction(
  input: z.input<typeof createResourceSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createResourceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid resource listing details." };
  }

  await db.insert(resources).values({
    ownerId: userId,
    title: parsed.data.title,
    mode: parsed.data.mode,
    condition: parsed.data.condition,
    priceLkr: parsed.data.mode === "sell" ? parsed.data.priceLkr : 0,
    university: parsed.data.university,
    description: parsed.data.description,
  });

  revalidatePath("/resources");
  return { ok: true as const };
}

export async function requestResourceAction(
  input: z.input<typeof borrowRequestSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = borrowRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Enter a short message for the owner." };
  }

  const [item] = await db
    .select({ id: resources.id, ownerId: resources.ownerId })
    .from(resources)
    .where(and(eq(resources.id, parsed.data.resourceId), eq(resources.status, "available")))
    .limit(1);

  if (!item) {
    return { ok: false as const, error: "Resource is no longer available." };
  }
  if (item.ownerId === userId) {
    return { ok: false as const, error: "You cannot request your own listing." };
  }

  await db.insert(borrowRequests).values({
    resourceId: item.id,
    requesterId: userId,
    message: parsed.data.message,
  });

  revalidatePath("/resources");
  return { ok: true as const };
}

export async function respondBorrowRequestAction(
  input: z.input<typeof respondBorrowSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = respondBorrowSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid request action." };
  }

  const res = await respondBorrowRequestWithRepo(
    parsed.data.requestId,
    parsed.data.status,
    userId,
    createBorrowRepo(),
  );
  if (res.ok) revalidatePath("/resources");
  return res;
}

export async function withdrawBorrowRequestAction(requestId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const res = await withdrawBorrowRequestWithRepo(
    requestId,
    userId,
    createBorrowRepo(),
  );
  if (res.ok) revalidatePath("/resources");
  return res;
}

const createStudyResourceSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(140),
  description: z.string().trim().max(1200).default(""),
  category: z.string().trim().min(2).max(80).default("Lecture notes"),
  subject: z.string().trim().max(80).default(""),
  university: z.string().trim().max(120).default(""),
  faculty: z.string().trim().max(80).default(""),
  department: z.string().trim().max(80).default(""),
  url: z
    .string()
    .trim()
    .url("Enter a valid https link to the file.")
    .refine((u) => u.startsWith("https://"), "Resource link must start with https://"),
  tags: z.array(z.string().trim().max(40)).max(12).optional().default([]),
});

export async function listStudyResources() {
  try {
    const rows = await db
      .select({
        id: studyResources.id,
        ownerId: studyResources.ownerId,
        ownerName: users.fullName,
        title: studyResources.title,
        description: studyResources.description,
        category: studyResources.category,
        subject: studyResources.subject,
        university: studyResources.university,
        faculty: studyResources.faculty,
        department: studyResources.department,
        url: studyResources.url,
        tagsJson: studyResources.tagsJson,
        downloads: studyResources.downloads,
        createdAt: studyResources.createdAt,
      })
      .from(studyResources)
      .leftJoin(users, eq(studyResources.ownerId, users.id))
      .where(eq(studyResources.status, "published"))
      .orderBy(desc(studyResources.createdAt))
      .limit(100);

    return rows.map((r) => {
      let tags: string[] = [];
      try {
        const parsed = JSON.parse(r.tagsJson);
        if (Array.isArray(parsed)) {
          tags = parsed.filter((x): x is string => typeof x === "string");
        }
      } catch {
        tags = [];
      }
      return {
        id: r.id,
        ownerId: r.ownerId,
        ownerName: r.ownerName,
        title: r.title,
        description: r.description,
        category: r.category,
        subject: r.subject,
        university: r.university,
        faculty: r.faculty,
        department: r.department,
        url: r.url,
        tags,
        downloads: r.downloads,
        createdAt: r.createdAt.toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export async function createStudyResourceAction(
  input: z.input<typeof createStudyResourceSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createStudyResourceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid study resource details.",
    };
  }

  await db.insert(studyResources).values({
    ownerId: userId,
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
    subject: parsed.data.subject,
    university: parsed.data.university,
    faculty: parsed.data.faculty,
    department: parsed.data.department,
    url: parsed.data.url,
    tagsJson: JSON.stringify(parsed.data.tags),
    status: "published",
  });

  revalidatePath("/resources");
  return { ok: true as const };
}

export async function incrementStudyResourceOpenAction(resourceId: string) {
  if (!z.string().uuid().safeParse(resourceId).success) return;
  await db
    .update(studyResources)
    .set({ downloads: sql`${studyResources.downloads} + 1` })
    .where(eq(studyResources.id, resourceId))
    .catch(() => {});
}

export async function deleteStudyResourceAction(resourceId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Unauthorized." };
  if (!z.string().uuid().safeParse(resourceId).success) {
    return { ok: false as const, error: "Invalid ID." };
  }
  await db
    .delete(studyResources)
    .where(and(eq(studyResources.id, resourceId), eq(studyResources.ownerId, userId)));
  revalidatePath("/resources");
  return { ok: true as const };
}
