"use server";

import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import {
  newsBookmarks,
  newsComments,
  newsLikes,
  newsPosts,
  users,
} from "@unidesk/db/schema";
import { auth } from "@/auth";
import { createNewsRepo } from "@/lib/news/drizzle-repo";
import {
  deleteNewsCommentWithRepo,
  toggleNewsLikeWithRepo,
} from "@/lib/news/service";

const createPostSchema = z.object({
  title: z.string().trim().min(3).max(160),
  section: z.enum(["news", "community", "edu"]).optional().default("news"),
  category: z.string().trim().min(2).max(60),
  university: z.string().trim().max(120).default(""),
  summary: z.string().trim().max(240).optional().default(""),
  body: z.string().trim().min(5).max(3000),
});

const createCommentSchema = z.object({
  postId: z.string().uuid(),
  body: z.string().trim().min(1).max(800),
});

export async function listNewsFeed() {
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const userRole = session?.user?.role;
  const isAdmin = userRole === "admin" || userRole === "super_admin";

  const posts = await db
    .select({
      id: newsPosts.id,
      title: newsPosts.title,
      section: newsPosts.section,
      category: newsPosts.category,
      university: newsPosts.university,
      summary: newsPosts.summary,
      body: newsPosts.body,
      featured: newsPosts.featured,
      likesCount: newsPosts.likesCount,
      createdAt: newsPosts.createdAt,
      authorId: newsPosts.authorId,
      authorName: users.fullName,
    })
    .from(newsPosts)
    .leftJoin(users, eq(newsPosts.authorId, users.id))
    .where(eq(newsPosts.status, "published"))
    .orderBy(desc(newsPosts.createdAt))
    .limit(50);

  if (posts.length === 0) return [];

  const postIds = posts.map((p) => p.id);
  const [comments, userLikes, userBookmarks] = await Promise.all([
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
    userId
      ? db
          .select({ postId: newsBookmarks.postId })
          .from(newsBookmarks)
          .where(
            and(
              eq(newsBookmarks.userId, userId),
              inArray(newsBookmarks.postId, postIds),
            ),
          )
          .catch(() => [])
      : Promise.resolve([]),
  ]);

  const likedSet = new Set(userLikes.map((l) => l.postId));
  const bookmarkedSet = new Set(userBookmarks.map((b) => b.postId));

  return posts.map((p) => ({
    ...p,
    likedByMe: likedSet.has(p.id),
    bookmarkedByMe: bookmarkedSet.has(p.id),
    isAuthor: Boolean(userId && p.authorId === userId),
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
    section: parsed.data.section,
    category: parsed.data.category,
    university: parsed.data.university,
    summary: parsed.data.summary,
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

  const res = await toggleNewsLikeWithRepo(validId.data, userId, createNewsRepo());
  if (res.ok) revalidatePath("/news");
  return res;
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
    createNewsRepo(),
  );
  if (res.ok) revalidatePath("/news");
  return res;
}

export async function toggleNewsBookmarkAction(postId: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const validId = z.string().uuid().safeParse(postId);
  if (!validId.success) {
    return { ok: false as const, error: "Invalid post ID." };
  }

  const existing = await db
    .select()
    .from(newsBookmarks)
    .where(
      and(
        eq(newsBookmarks.userId, userId),
        eq(newsBookmarks.postId, validId.data),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .delete(newsBookmarks)
      .where(
        and(
          eq(newsBookmarks.userId, userId),
          eq(newsBookmarks.postId, validId.data),
        ),
      );
    revalidatePath("/news");
    return { ok: true as const, bookmarked: false };
  }

  await db.insert(newsBookmarks).values({
    userId,
    postId: validId.data,
  });
  revalidatePath("/news");
  return { ok: true as const, bookmarked: true };
}
