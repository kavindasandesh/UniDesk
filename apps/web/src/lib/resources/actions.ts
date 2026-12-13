"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import { borrowRequests, resources, users } from "@unidesk/db/schema";
import { auth } from "@/auth";
import {
  createResourceSchema,
  respondBorrowRequestWithRepo,
  withdrawBorrowRequestWithRepo,
  type BorrowRequestsRepo,
} from "@/lib/resources/service";

const borrowRequestSchema = z.object({
  resourceId: z.string().uuid(),
  message: z.string().trim().min(3).max(500),
});

const respondBorrowSchema = z.object({
  requestId: z.string().uuid(),
  status: z.enum(["accepted", "declined"]),
});

function createBorrowRepo(): BorrowRequestsRepo {
  return {
    async findRequestWithOwner(requestId) {
      const [row] = await db
        .select({
          id: borrowRequests.id,
          ownerId: resources.ownerId,
          requesterId: borrowRequests.requesterId,
          status: borrowRequests.status,
        })
        .from(borrowRequests)
        .innerJoin(resources, eq(borrowRequests.resourceId, resources.id))
        .where(eq(borrowRequests.id, requestId))
        .limit(1);
      return row ?? null;
    },
    async updateRequestStatus(requestId, status) {
      await db
        .update(borrowRequests)
        .set({ status })
        .where(eq(borrowRequests.id, requestId));
    },
  };
}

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
