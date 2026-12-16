import { describe, expect, it, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  session: null as { user: { id: string; role?: string } } | null,
}));

vi.mock("@/auth", () => ({
  auth: vi.fn(async () => state.session),
  signOut: vi.fn(async () => {}),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import {
  changeStudentPasswordAction,
  deleteStudentAccountAction,
} from "@/lib/account/actions";
import { bookEventTicketAction } from "@/lib/events/actions";
import { toggleNewsLikeAction, addNewsCommentAction } from "@/lib/news/actions";
import { addProjectTaskAction } from "@/lib/projects/actions";
import { requestResourceAction } from "@/lib/resources/actions";

describe("Server action permission & Zod validation checks", () => {
  beforeEach(() => {
    state.session = null;
  });

  it("rejects unauthenticated callers on every protected action", async () => {
    expect((await changeStudentPasswordAction({ currentPassword: "a", newPassword: "password123" })).ok).toBe(false);
    expect((await deleteStudentAccountAction({ password: "a", confirmation: "DELETE" })).ok).toBe(false);
    expect((await bookEventTicketAction({ eventId: "00000000-0000-4000-8000-000000000001", ticketType: "General" })).ok).toBe(false);
    expect((await toggleNewsLikeAction("00000000-0000-4000-8000-000000000001")).ok).toBe(false);
    expect((await addNewsCommentAction({ postId: "00000000-0000-4000-8000-000000000001", body: "hi" })).ok).toBe(false);
    expect((await addProjectTaskAction({ projectId: "00000000-0000-4000-8000-000000000001", title: "Task" })).ok).toBe(false);
    expect((await requestResourceAction({ resourceId: "00000000-0000-4000-8000-000000000001", message: "borrow" })).ok).toBe(false);
  });

  it("rejects invalid inputs with Zod validation when authenticated", async () => {
    state.session = { user: { id: "00000000-0000-4000-8000-000000000001", role: "student" } };

    const shortPw = await changeStudentPasswordAction({
      currentPassword: "old",
      newPassword: "123",
    });
    expect(shortPw.ok).toBe(false);

    const badDelete = await deleteStudentAccountAction({
      password: "password123",
      confirmation: "wrong",
    });
    expect(badDelete.ok).toBe(false);

    const badUuid = await bookEventTicketAction({
      eventId: "not-a-uuid",
      ticketType: "General",
    });
    expect(badUuid.ok).toBe(false);

    const emptyComment = await addNewsCommentAction({
      postId: "00000000-0000-4000-8000-000000000001",
      body: "   ",
    });
    expect(emptyComment.ok).toBe(false);
  });
});
