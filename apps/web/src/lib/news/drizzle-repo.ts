import { and, eq, sql } from "drizzle-orm";
import { db } from "@unidesk/db";
import { newsComments, newsLikes, newsPosts } from "@unidesk/db/schema";
import type { NewsRepo } from "@/lib/news/service";

/** Real Postgres-backed NewsRepo. Likes keep `news_posts.likes_count` in sync. */
export function createNewsRepo(): NewsRepo {
  return {
    async hasLike(postId, userId) {
      const [row] = await db
        .select({ postId: newsLikes.postId })
        .from(newsLikes)
        .where(and(eq(newsLikes.postId, postId), eq(newsLikes.userId, userId)))
        .limit(1);
      return Boolean(row);
    },
    async addLike(postId, userId) {
      await db.transaction(async (tx) => {
        const inserted = await tx
          .insert(newsLikes)
          .values({ postId, userId })
          .onConflictDoNothing()
          .returning({ postId: newsLikes.postId });
        if (inserted.length > 0) {
          await tx
            .update(newsPosts)
            .set({ likesCount: sql`${newsPosts.likesCount} + 1` })
            .where(eq(newsPosts.id, postId));
        }
      });
    },
    async removeLike(postId, userId) {
      await db.transaction(async (tx) => {
        const removed = await tx
          .delete(newsLikes)
          .where(and(eq(newsLikes.postId, postId), eq(newsLikes.userId, userId)))
          .returning({ postId: newsLikes.postId });
        if (removed.length > 0) {
          await tx
            .update(newsPosts)
            .set({ likesCount: sql`GREATEST(0, ${newsPosts.likesCount} - 1)` })
            .where(eq(newsPosts.id, postId));
        }
      });
    },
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
