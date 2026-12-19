// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool } from "pg";

const DB_URL = process.env.DATABASE_URL ?? "";

const state = vi.hoisted(() => ({
  session: null as { user: { id: string; role?: string } } | null,
}));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => state.session) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createDrizzleProjectsRepo } from "@/lib/projects/drizzle-repo";
import { listProjectsForUser } from "@/lib/projects/queries";
import {
  acceptProjectInviteWithRepo,
  createProjectInviteWithRepo,
  joinProjectByCodeWithRepo,
} from "@/lib/projects/service";
import {
  addMilestoneAction,
  addProjectExpenseAction,
  addProjectTaskAction,
  updateMilestoneAction,
  updateProjectTaskStatusAction,
} from "@/lib/projects/actions";
import { bookEventTicket } from "@/lib/events/service";
import { hashPassword } from "@unidesk/db/password";
import { createDrizzleAccountRepo } from "@/lib/account/drizzle-repo";
import { deleteStudentAccountWithRepo } from "@/lib/account/service";
import {
  respondBorrowRequestAction,
  withdrawBorrowRequestAction,
} from "@/lib/resources/actions";
import { createNewsRepo } from "@/lib/news/drizzle-repo";
import {
  deleteNewsCommentAction,
  toggleNewsLikeAction,
} from "@/lib/news/actions";

const as = (id: string, role = "student") => {
  state.session = { user: { id, role } };
};

describe.skipIf(!DB_URL)("student features against local Postgres", () => {
  let pool: Pool;
  const userIds: string[] = [];

  async function makeUser(label: string, role = "student"): Promise<string> {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO users (id, university_id, email, full_name, password_hash, role, email_verified_at)
       VALUES ($1, $2, $3, $4, 'x', $5, now())`,
      [
        id,
        `IT${id.slice(0, 8).toUpperCase()}`,
        `it-${label}-${id.slice(0, 8)}@uom.lk`,
        `IT ${label}`,
        role,
      ],
    );
    userIds.push(id);
    return id;
  }

  async function makeProject(ownerId: string, joinCode: string, expiresAt: Date) {
    const { rows } = await pool.query(
      `INSERT INTO projects (owner_id, title, join_code, join_code_expires_at)
       VALUES ($1, 'IT Project', $2, $3) RETURNING id`,
      [ownerId, joinCode, expiresAt],
    );
    const id = rows[0].id as string;
    await pool.query(
      `INSERT INTO project_members (project_id, user_id, role, can_edit)
       VALUES ($1, $2, 'owner', true)`,
      [id, ownerId],
    );
    return id;
  }

  const count = async (sql: string, params: unknown[]) =>
    Number((await pool.query(sql, params)).rows[0].n);

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    pool = new Pool({ connectionString: DB_URL });
  });

  afterAll(async () => {
    if (userIds.length) {
      // Cascades remove the projects, events, resources and news rows too.
      await pool.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [userIds]);
    }
    await pool.end();
  });

  describe("projects", () => {
    it("lets only members read a project", async () => {
      const owner = await makeUser("owner");
      const outsider = await makeUser("outsider");
      const pid = await makeProject(owner, `M${randomUUID().slice(0, 7)}`.toUpperCase(), new Date(Date.now() + 864e5));

      expect((await listProjectsForUser(owner)).map((p) => p.id)).toContain(pid);
      expect(await listProjectsForUser(outsider)).toEqual([]);
    });

    it("rejects expired join codes and accepts valid ones", async () => {
      const owner = await makeUser("owner");
      const joiner = await makeUser("joiner");
      const repo = createDrizzleProjectsRepo();
      const expiredCode = `X${randomUUID().slice(0, 7)}`.toUpperCase();
      const liveCode = `L${randomUUID().slice(0, 7)}`.toUpperCase();
      const expiredPid = await makeProject(owner, expiredCode, new Date(Date.now() - 1000));
      const livePid = await makeProject(owner, liveCode, new Date(Date.now() + 864e5));

      expect((await joinProjectByCodeWithRepo({ joinCode: expiredCode }, joiner, repo)).ok).toBe(false);
      expect(await repo.findMember(expiredPid, joiner)).toBeNull();

      expect((await joinProjectByCodeWithRepo({ joinCode: liveCode }, joiner, repo)).ok).toBe(true);
      expect(await repo.findMember(livePid, joiner)).not.toBeNull();
    });

    it("lets an invite be used once and expire after 7 days", async () => {
      const owner = await makeUser("owner");
      const mentor = await makeUser("mentor");
      const other = await makeUser("other");
      const repo = createDrizzleProjectsRepo();
      const pid = await makeProject(owner, `I${randomUUID().slice(0, 7)}`.toUpperCase(), new Date(Date.now() + 864e5));

      const fresh = await createProjectInviteWithRepo(
        { projectId: pid, identifier: "mentor@uom.lk", role: "mentor" },
        owner,
        repo,
      );
      expect(fresh.ok).toBe(true);
      if (!fresh.ok) return;
      expect((await acceptProjectInviteWithRepo(fresh.rawToken, mentor, repo)).ok).toBe(true);
      // single use
      expect((await acceptProjectInviteWithRepo(fresh.rawToken, other, repo)).ok).toBe(false);
      expect(await repo.findMember(pid, other)).toBeNull();

      // created 8 days ago => expired 1 day ago
      const eightDaysAgo = new Date(Date.now() - 8 * 864e5);
      const stale = await createProjectInviteWithRepo(
        { projectId: pid, identifier: "late@uom.lk", role: "lecturer" },
        owner,
        repo,
        eightDaysAgo,
      );
      expect(stale.ok).toBe(true);
      if (!stale.ok) return;
      expect((await acceptProjectInviteWithRepo(stale.rawToken, other, repo)).ok).toBe(false);
      expect(await repo.findMember(pid, other)).toBeNull();
    });

    it("blocks a read-only mentor from changing tasks, milestones and expenses", async () => {
      const owner = await makeUser("owner");
      const mentor = await makeUser("mentor");
      const repo = createDrizzleProjectsRepo();
      const pid = await makeProject(owner, `R${randomUUID().slice(0, 7)}`.toUpperCase(), new Date(Date.now() + 864e5));
      await repo.upsertMember(pid, mentor, "mentor", false);

      // Owner seeds one task + one milestone the mentor will try to change.
      as(owner);
      expect((await addProjectTaskAction({ projectId: pid, title: "Owner task" })).ok).toBe(true);
      expect((await addMilestoneAction({ projectId: pid, title: "Owner milestone" })).ok).toBe(true);
      const task = (await pool.query("SELECT id FROM project_tasks WHERE project_id=$1", [pid])).rows[0].id;
      const ms = (await pool.query("SELECT id FROM project_milestones WHERE project_id=$1", [pid])).rows[0].id;

      as(mentor, "student");
      expect((await addProjectTaskAction({ projectId: pid, title: "Mentor task" })).ok).toBe(false);
      expect((await updateProjectTaskStatusAction({ taskId: task, status: "done" })).ok).toBe(false);
      expect((await addMilestoneAction({ projectId: pid, title: "Mentor milestone" })).ok).toBe(false);
      expect((await updateMilestoneAction({ milestoneId: ms, completed: true })).ok).toBe(false);
      expect(
        (await addProjectExpenseAction({ projectId: pid, title: "Mentor expense", category: "Other", amountLkr: 500 })).ok,
      ).toBe(false);

      expect(await count("SELECT count(*) n FROM project_tasks WHERE project_id=$1", [pid])).toBe(1);
      expect((await pool.query("SELECT status FROM project_tasks WHERE id=$1", [task])).rows[0].status).toBe("todo");
      expect(await count("SELECT count(*) n FROM project_milestones WHERE project_id=$1", [pid])).toBe(1);
      expect((await pool.query("SELECT completed_at FROM project_milestones WHERE id=$1", [ms])).rows[0].completed_at).toBeNull();
      expect(await count("SELECT count(*) n FROM project_expenses WHERE project_id=$1", [pid])).toBe(0);

      // Once the owner grants edit access the same action succeeds.
      await repo.updateMemberCanEdit(pid, mentor, true);
      expect((await addProjectTaskAction({ projectId: pid, title: "Granted task" })).ok).toBe(true);
    });
  });

  describe("events", () => {
    async function makeEvent(organizer: string, seatLimit: number) {
      const { rows } = await pool.query(
        `INSERT INTO events (organizer_id, title, category, venue, starts_at, seat_limit, status)
         VALUES ($1, 'IT Event', 'Workshop', 'Hall', now() + interval '3 days', $2, 'published') RETURNING id`,
        [organizer, seatLimit],
      );
      return rows[0].id as string;
    }

    it("sells the last ticket to exactly one of two simultaneous buyers", async () => {
      const organizer = await makeUser("org");
      const a = await makeUser("buyerA");
      const b = await makeUser("buyerB");
      const eventId = await makeEvent(organizer, 1);

      const results = await Promise.all([
        bookEventTicket(a, { eventId, quantity: 1 }),
        bookEventTicket(b, { eventId, quantity: 1 }),
      ]);

      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(results.filter((r) => !r.ok)).toHaveLength(1);
      const ev = (await pool.query("SELECT seats_sold, seat_limit FROM events WHERE id=$1", [eventId])).rows[0];
      expect(ev.seats_sold).toBe(1);
      expect(await count("SELECT coalesce(sum(quantity),0) n FROM event_tickets WHERE event_id=$1", [eventId])).toBe(1);
    });

    it("never exceeds the seat limit under heavy concurrency", async () => {
      const organizer = await makeUser("org");
      const buyers = await Promise.all(Array.from({ length: 12 }, (_, i) => makeUser(`b${i}`)));
      const eventId = await makeEvent(organizer, 5);

      const results = await Promise.all(buyers.map((u) => bookEventTicket(u, { eventId, quantity: 1 })));

      expect(results.filter((r) => r.ok)).toHaveLength(5);
      const ev = (await pool.query("SELECT seats_sold FROM events WHERE id=$1", [eventId])).rows[0];
      expect(ev.seats_sold).toBe(5);
      expect(await count("SELECT coalesce(sum(quantity),0) n FROM event_tickets WHERE event_id=$1", [eventId])).toBe(5);
    });
  });

  describe("resources", () => {
    it("stops a non-owner accepting or declining a request, and a non-requester withdrawing it", async () => {
      const owner = await makeUser("owner");
      const requester = await makeUser("req");
      const stranger = await makeUser("stranger");

      const res = await pool.query(
        `INSERT INTO resources (owner_id, title, mode, condition) VALUES ($1, 'IT Kit', 'lend', 'good') RETURNING id`,
        [owner],
      );
      const req = await pool.query(
        `INSERT INTO borrow_requests (resource_id, requester_id, message) VALUES ($1, $2, 'please') RETURNING id`,
        [res.rows[0].id, requester],
      );
      const requestId = req.rows[0].id as string;
      const status = async () =>
        (await pool.query("SELECT status FROM borrow_requests WHERE id=$1", [requestId])).rows[0].status;

      as(stranger);
      expect((await respondBorrowRequestAction({ requestId, status: "accepted" })).ok).toBe(false);
      expect((await respondBorrowRequestAction({ requestId, status: "declined" })).ok).toBe(false);
      expect((await withdrawBorrowRequestAction(requestId)).ok).toBe(false);
      expect(await status()).toBe("pending");

      // The requester is not the owner either.
      as(requester);
      expect((await respondBorrowRequestAction({ requestId, status: "accepted" })).ok).toBe(false);
      expect(await status()).toBe("pending");

      as(owner);
      expect((await respondBorrowRequestAction({ requestId, status: "accepted" })).ok).toBe(true);
      expect(await status()).toBe("accepted");
    });
  });

  describe("news", () => {
    async function makePost(author: string) {
      const { rows } = await pool.query(
        `INSERT INTO news_posts (author_id, title, body) VALUES ($1, 'IT Post', 'Body text') RETURNING id`,
        [author],
      );
      return rows[0].id as string;
    }

    it("allows one like per user per post", async () => {
      const author = await makeUser("author");
      const liker = await makeUser("liker");
      const postId = await makePost(author);
      const likes = () => count("SELECT count(*) n FROM news_likes WHERE post_id=$1", [postId]);
      const counter = async () =>
        (await pool.query("SELECT likes_count FROM news_posts WHERE id=$1", [postId])).rows[0].likes_count;

      // The primary key itself rejects a duplicate row.
      await pool.query("INSERT INTO news_likes (post_id, user_id) VALUES ($1,$2)", [postId, liker]);
      await expect(
        pool.query("INSERT INTO news_likes (post_id, user_id) VALUES ($1,$2)", [postId, liker]),
      ).rejects.toThrow();
      await pool.query("DELETE FROM news_likes WHERE post_id=$1", [postId]);

      // Two simultaneous like requests from the same user still yield one like.
      const repo = createNewsRepo();
      await Promise.all([repo.addLike(postId, liker), repo.addLike(postId, liker)]);
      expect(await likes()).toBe(1);
      expect(await counter()).toBe(1);

      // The real toggle action unlikes, then likes again.
      as(liker);
      expect((await toggleNewsLikeAction(postId)).ok).toBe(true);
      expect(await likes()).toBe(0);
      expect(await counter()).toBe(0);
      expect((await toggleNewsLikeAction(postId)).ok).toBe(true);
      expect(await likes()).toBe(1);
      expect(await counter()).toBe(1);
    });

    it("only lets the author or an admin delete a comment", async () => {
      const author = await makeUser("author");
      const commenter = await makeUser("commenter");
      const other = await makeUser("other");
      const admin = await makeUser("admin", "admin");
      const postId = await makePost(author);

      const add = async () =>
        (
          await pool.query(
            `INSERT INTO news_comments (post_id, author_id, body) VALUES ($1,$2,'hi') RETURNING id`,
            [postId, commenter],
          )
        ).rows[0].id as string;
      const exists = async (id: string) =>
        (await count("SELECT count(*) n FROM news_comments WHERE id=$1", [id])) === 1;

      const c1 = await add();
      as(other);
      expect((await deleteNewsCommentAction(c1)).ok).toBe(false);
      expect(await exists(c1)).toBe(true);

      as(commenter);
      expect((await deleteNewsCommentAction(c1)).ok).toBe(true);
      expect(await exists(c1)).toBe(false);

      const c2 = await add();
      as(admin, "admin");
      expect((await deleteNewsCommentAction(c2)).ok).toBe(true);
      expect(await exists(c2)).toBe(false);
    });
  });

  describe("Account deletion", () => {
    it("deletes user and cascading personal records after password and DELETE confirmation", async () => {
      const id = randomUUID();
      const pwHash = await hashPassword("ValidPass123!");
      await pool.query(
        `INSERT INTO users (id, university_id, email, full_name, password_hash, role, email_verified_at)
         VALUES ($1, $2, $3, 'Delete Test', $4, 'student', NOW())`,
        [id, `DEL-${id.slice(0, 6)}`, `${id}@test.local`, pwHash],
      );

      const repo = createDrizzleAccountRepo();
      const bad = await deleteStudentAccountWithRepo(
        id,
        { password: "WrongPassword", confirmation: "DELETE" },
        repo,
      );
      expect(bad.ok).toBe(false);
      expect(await count("SELECT count(*) n FROM users WHERE id=$1", [id])).toBe(1);

      const ok = await deleteStudentAccountWithRepo(
        id,
        { password: "ValidPass123!", confirmation: "DELETE" },
        repo,
      );
      expect(ok.ok).toBe(true);
      expect(await count("SELECT count(*) n FROM users WHERE id=$1", [id])).toBe(0);
    });
  });
});
