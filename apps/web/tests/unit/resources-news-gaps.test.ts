import { describe, expect, it } from "vitest";
import {
  createResourceSchema,
  RESOURCE_CONDITIONS,
  respondBorrowRequestWithRepo,
  withdrawBorrowRequestWithRepo,
  type BorrowRequestsRepo,
} from "@/lib/resources/service";
import {
  deleteNewsCommentWithRepo,
  toggleNewsLikeWithRepo,
  type NewsRepo,
} from "@/lib/news/service";

describe("Resources gaps", () => {
  it("enforces condition enum new, used, good, fair", () => {
    expect(RESOURCE_CONDITIONS).toEqual(["new", "used", "good", "fair"]);
    for (const condition of RESOURCE_CONDITIONS) {
      const ok = createResourceSchema.safeParse({
        title: "Arduino Uno",
        mode: "lend",
        condition,
      });
      expect(ok.success).toBe(true);
    }
    const invalid = createResourceSchema.safeParse({
      title: "Arduino Uno",
      mode: "lend",
      condition: "Like new",
    });
    expect(invalid.success).toBe(false);
  });

  it("supports accept, decline, and withdraw state changes with ownership checks", async () => {
    const rows = [
      { id: "req-1", ownerId: "owner-1", requesterId: "stu-1", status: "pending" },
      { id: "req-2", ownerId: "owner-1", requesterId: "stu-1", status: "pending" },
      { id: "req-3", ownerId: "owner-1", requesterId: "stu-1", status: "pending" },
    ];
    const repo: BorrowRequestsRepo = {
      async findRequestWithOwner(id) {
        return rows.find((r) => r.id === id) ?? null;
      },
      async updateRequestStatus(id, status) {
        const r = rows.find((x) => x.id === id);
        if (r) r.status = status;
      },
    };

    // Non-owner cannot accept
    expect((await respondBorrowRequestWithRepo("req-1", "accepted", "stu-1", repo)).ok).toBe(false);
    // Owner accepts req-1
    expect((await respondBorrowRequestWithRepo("req-1", "accepted", "owner-1", repo)).ok).toBe(true);
    expect(rows[0]!.status).toBe("accepted");
    // Cannot withdraw after accepted
    expect((await withdrawBorrowRequestWithRepo("req-1", "stu-1", repo)).ok).toBe(false);

    // Owner declines req-2
    expect((await respondBorrowRequestWithRepo("req-2", "declined", "owner-1", repo)).ok).toBe(true);
    expect(rows[1]!.status).toBe("declined");

    // Non-requester cannot withdraw req-3; requester can
    expect((await withdrawBorrowRequestWithRepo("req-3", "owner-1", repo)).ok).toBe(false);
    expect((await withdrawBorrowRequestWithRepo("req-3", "stu-1", repo)).ok).toBe(true);
    expect(rows[2]!.status).toBe("withdrawn");
  });
});

describe("News gaps", () => {
  it("enforces one like per user per post and allows comment deletion only by author or admin", async () => {
    const likes = new Set<string>();
    const comments = [
      { id: "c-1", authorId: "author-1" },
      { id: "c-2", authorId: "author-2" },
    ];
    const repo: NewsRepo = {
      async hasLike(postId, userId) {
        return likes.has(`${postId}:${userId}`);
      },
      async addLike(postId, userId) {
        likes.add(`${postId}:${userId}`);
      },
      async removeLike(postId, userId) {
        likes.delete(`${postId}:${userId}`);
      },
      async findCommentById(commentId) {
        return comments.find((c) => c.id === commentId) ?? null;
      },
      async deleteComment(commentId) {
        const idx = comments.findIndex((c) => c.id === commentId);
        if (idx >= 0) comments.splice(idx, 1);
      },
    };

    const firstLike = await toggleNewsLikeWithRepo("post-1", "user-1", repo);
    expect(firstLike).toEqual({ ok: true, liked: true });
    expect(likes.size).toBe(1);

    const unlike = await toggleNewsLikeWithRepo("post-1", "user-1", repo);
    expect(unlike).toEqual({ ok: true, liked: false });
    expect(likes.size).toBe(0);

    // Other student cannot delete author-1's comment
    expect((await deleteNewsCommentWithRepo("c-1", "other-stu", "student", repo)).ok).toBe(false);
    // Author can delete own comment
    expect((await deleteNewsCommentWithRepo("c-1", "author-1", "student", repo)).ok).toBe(true);
    // Admin can delete author-2's comment
    expect((await deleteNewsCommentWithRepo("c-2", "admin-1", "admin", repo)).ok).toBe(true);
    expect(comments).toHaveLength(0);
  });
});
