import { z } from "zod";

export interface NewsRepo {
  hasLike(postId: string, userId: string): Promise<boolean>;
  addLike(postId: string, userId: string): Promise<void>;
  removeLike(postId: string, userId: string): Promise<void>;
  findCommentById(commentId: string): Promise<{ id: string; authorId: string } | null>;
  deleteComment(commentId: string): Promise<void>;
}

export async function toggleNewsLikeWithRepo(
  postId: string,
  userId: string,
  repo: NewsRepo,
) {
  const valid = z.string().min(1).safeParse(postId);
  if (!valid.success) {
    return { ok: false as const, error: "Invalid post ID." };
  }
  const liked = await repo.hasLike(valid.data, userId);
  if (liked) {
    await repo.removeLike(valid.data, userId);
    return { ok: true as const, liked: false };
  }
  await repo.addLike(valid.data, userId);
  return { ok: true as const, liked: true };
}

export async function deleteNewsCommentWithRepo(
  commentId: string,
  actorId: string,
  actorRole: string | undefined,
  repo: NewsRepo,
) {
  const valid = z.string().min(1).safeParse(commentId);
  if (!valid.success) {
    return { ok: false as const, error: "Invalid comment ID." };
  }
  const comment = await repo.findCommentById(valid.data);
  if (!comment) {
    return { ok: false as const, error: "Comment not found." };
  }
  const isAdmin = actorRole === "admin" || actorRole === "super_admin";
  if (comment.authorId !== actorId && !isAdmin) {
    return { ok: false as const, error: "Forbidden." };
  }
  await repo.deleteComment(comment.id);
  return { ok: true as const };
}
