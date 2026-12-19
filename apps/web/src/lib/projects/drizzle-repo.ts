import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@unidesk/db";
import {
  projectActivityLogs,
  projectInvites,
  projectMembers,
  projectMilestones,
  projects,
  projectTasks,
} from "@unidesk/db/schema";
import type { ProjectsRepo } from "@/lib/projects/service";

export function createDrizzleProjectsRepo(): ProjectsRepo {
  return {
    async findProjectById(id) {
      const [row] = await db
        .select({
          id: projects.id,
          ownerId: projects.ownerId,
          joinCode: projects.joinCode,
          joinCodeExpiresAt: projects.joinCodeExpiresAt,
        })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);
      return row ?? null;
    },
    async findProjectByJoinCode(code) {
      const [row] = await db
        .select({
          id: projects.id,
          ownerId: projects.ownerId,
          joinCode: projects.joinCode,
          joinCodeExpiresAt: projects.joinCodeExpiresAt,
        })
        .from(projects)
        .where(eq(projects.joinCode, code))
        .limit(1);
      return row ?? null;
    },
    async updateProjectJoinCode(projectId, joinCode, expiresAt) {
      await db
        .update(projects)
        .set({ joinCode, joinCodeExpiresAt: expiresAt, updatedAt: new Date() })
        .where(eq(projects.id, projectId));
    },
    async findMember(projectId, userId) {
      const [row] = await db
        .select({
          projectId: projectMembers.projectId,
          userId: projectMembers.userId,
          role: projectMembers.role,
          canEdit: projectMembers.canEdit,
        })
        .from(projectMembers)
        .where(
          and(
            eq(projectMembers.projectId, projectId),
            eq(projectMembers.userId, userId),
          ),
        )
        .limit(1);
      return row ?? null;
    },
    async upsertMember(projectId, userId, role, canEdit) {
      await db
        .insert(projectMembers)
        .values({ projectId, userId, role, canEdit })
        .onConflictDoUpdate({
          target: [projectMembers.projectId, projectMembers.userId],
          set: { role, canEdit },
        });
    },
    async updateMemberCanEdit(projectId, userId, canEdit) {
      await db
        .update(projectMembers)
        .set({ canEdit })
        .where(
          and(
            eq(projectMembers.projectId, projectId),
            eq(projectMembers.userId, userId),
          ),
        );
    },
    async createMilestone(projectId, title, dueDate) {
      const [row] = await db
        .insert(projectMilestones)
        .values({ projectId, title, dueDate })
        .returning({ id: projectMilestones.id });
      return row!;
    },
    async findMilestoneById(id) {
      const [row] = await db
        .select({
          id: projectMilestones.id,
          projectId: projectMilestones.projectId,
          dueDate: projectMilestones.dueDate,
          completedAt: projectMilestones.completedAt,
        })
        .from(projectMilestones)
        .where(eq(projectMilestones.id, id))
        .limit(1);
      return row ?? null;
    },
    async updateMilestone(id, patch) {
      await db
        .update(projectMilestones)
        .set(patch)
        .where(eq(projectMilestones.id, id));
    },
    async createTask(projectId, title, priority, assigneeName, userId) {
      await db.insert(projectTasks).values({
        projectId,
        title,
        priority,
        assigneeName,
        createdById: userId,
      });
    },
    async createInvite(input) {
      await db.insert(projectInvites).values(input);
    },
    async consumeInvite(tokenHash, now) {
      const [row] = await db
        .update(projectInvites)
        .set({ usedAt: now })
        .where(
          and(
            eq(projectInvites.tokenHash, tokenHash),
            isNull(projectInvites.usedAt),
            gt(projectInvites.expiresAt, now),
          ),
        )
        .returning({
          id: projectInvites.id,
          projectId: projectInvites.projectId,
          role: projectInvites.role,
        });
      return row ?? null;
    },
    async addActivityLog(projectId, actorId, action, detail) {
      await db.insert(projectActivityLogs).values({
        projectId,
        actorId,
        action,
        detail,
      });
    },
  };
}
