"use server";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import { newsComments, newsLikes, newsPosts, users } from "@unidesk/db/schema";
import { auth } from "@/auth";
import { deleteNewsCommentWithRepo, type NewsRepo } from "@/lib/news/service";

const createPostSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2).max(60),
  university: z.string().trim().max(120).default(""),
  body: z.string().trim().min(5).max(3000),
});

const createCommentSchema = z.object({
  postId: z.string().uuid(),
  body: z.string().trim().min(1).max(800),
});

function createCommentRepo(): NewsRepo {
  return {
    async hasLike(postId, userId) {
      const [row] = await db
        .select({ postId: newsLikes.postId })
        .from(newsLikes)
        .where(and(eq(newsLikes.postId, postId), eq(newsLikes.userId, userId)))
        .limit(1);
      return Boolean(row);
    },
    async addLike() {},
    async removeLike() {},
    async findCommentById(commentId) {
      const [row] = await db
        .select({ id: newsComments.id, authorId: newsComments.authorId })
        .from(newsComments)
        .where(eq(newsComments.id, commentId))
        .limit(1);
      return row ?? null;
    },
    async deleteComment(commentId) {
      await db.delete(newsComments).where(eq(newsComments.id, commentId));
    },
  };
}

export async function listNewsFeed() {
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const userRole = session?.user?.role;
  const isAdmin = userRole === "admin" || userRole === "super_admin";

  const posts = await db
    .select({
      id: newsPosts.id,
      title: newsPosts.title,
      category: newsPosts.category,
      university: newsPosts.university,
      body: newsPosts.body,
      likesCount: newsPosts.likesCount,
      createdAt: newsPosts.createdAt,
      authorName: users.fullName,
    })
    .from(newsPosts)
    .leftJoin(users, eq(newsPosts.authorId, users.id))
    .where(eq(newsPosts.status, "published"))
    .orderBy(desc(newsPosts.createdAt))
    .limit(50);

  if (posts.length === 0) return [];

  const postIds = posts.map((p) => p.id);
  const [comments, userLikes] = await Promise.all([
    db
      .select({
        id: newsComments.id,
        postId: newsComments.postId,
        authorId: newsComments.authorId,
        body: newsComments.body,
        createdAt: newsComments.createdAt,
        authorName: users.fullName,
      })
      .from(newsComments)
      .leftJoin(users, eq(newsComments.authorId, users.id))
      .where(inArray(newsComments.postId, postIds))
      .orderBy(asc(newsComments.createdAt)),
    userId
      ? db
          .select({ postId: newsLikes.postId })
          .from(newsLikes)
          .where(
            and(
              eq(newsLikes.userId, userId),
              inArray(newsLikes.postId, postIds),
            ),
          )
      : Promise.resolve([]),
  ]);

  const likedSet = new Set(userLikes.map((l) => l.postId));

  return posts.map((p) => ({
    ...p,
    likedByMe: likedSet.has(p.id),
    comments: comments
      .filter((c) => c.postId === p.id)
      .map((c) => ({
        id: c.id,
        body: c.body,
        authorName: c.authorName,
        canDelete: Boolean(userId && (c.authorId === userId || isAdmin)),
      })),
  }));
}

export async function createNewsPostAction(
  input: z.input<typeof createPostSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createPostSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid post details." };
  }

  await db.insert(newsPosts).values({
    authorId: userId,
    title: parsed.data.title,
    category: parsed.data.category,
    university: parsed.data.university,
    body: parsed.data.body,
  });

  revalidatePath("/news");
  return { ok: true as const };
}

export async function toggleNewsLikeAction(postId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const validId = z.string().uuid().safeParse(postId);
  if (!validId.success) {
    return { ok: false as const, error: "Invalid post ID." };
  }

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ postId: newsLikes.postId })
      .from(newsLikes)
      .where(and(eq(newsLikes.postId, validId.data), eq(newsLikes.userId, userId)))
      .limit(1);

    if (existing) {
      await tx
        .delete(newsLikes)
        .where(and(eq(newsLikes.postId, validId.data), eq(newsLikes.userId, userId)));
      await tx
        .update(newsPosts)
        .set({ likesCount: sql`GREATEST(0, ${newsPosts.likesCount} - 1)` })
        .where(eq(newsPosts.id, validId.data));
    } else {
      await tx.insert(newsLikes).values({ postId: validId.data, userId });
      await tx
        .update(newsPosts)
        .set({ likesCount: sql`${newsPosts.likesCount} + 1` })
        .where(eq(newsPosts.id, validId.data));
    }
  });

  revalidatePath("/news");
  return { ok: true as const };
}

export async function addNewsCommentAction(
  input: z.input<typeof createCommentSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Comment cannot be empty." };
  }

  await db.insert(newsComments).values({
    postId: parsed.data.postId,
    authorId: userId,
    body: parsed.data.body,
  });

  revalidatePath("/news");
  return { ok: true as const };
}

export async function deleteNewsCommentAction(commentId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const res = await deleteNewsCommentWithRepo(
    commentId,
    userId,
    session.user.role,
    createCommentRepo(),
  );
  if (res.ok) revalidatePath("/news");
  return res;
}
