import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@unidesk/db";
import {
  projectActivityLogs,
  projectExpenses,
  projectMembers,
  projectMessages,
  projectMilestones,
  projects,
  projectTasks,
  users,
} from "@unidesk/db/schema";

/**
 * Returns only projects the user is a member of. A non-member gets an empty
 * list, so project data never leaks to people outside the team.
 */
export async function listProjectsForUser(userId: string) {
  const memberships = await db
    .select({ projectId: projectMembers.projectId })
    .from(projectMembers)
    .where(eq(projectMembers.userId, userId));

  if (memberships.length === 0) return [];
  const projectIds = memberships.map((m) => m.projectId);

  const [projRows, taskRows, expenseRows, milestoneRows, memberRows, logRows, msgRows] =
    await Promise.all([
      db
        .select()
        .from(projects)
        .where(inArray(projects.id, projectIds))
        .orderBy(desc(projects.createdAt)),
      db
        .select()
        .from(projectTasks)
        .where(inArray(projectTasks.projectId, projectIds))
        .orderBy(desc(projectTasks.createdAt)),
      db
        .select()
        .from(projectExpenses)
        .where(inArray(projectExpenses.projectId, projectIds))
        .orderBy(desc(projectExpenses.createdAt)),
      db
        .select()
        .from(projectMilestones)
        .where(inArray(projectMilestones.projectId, projectIds))
        .orderBy(asc(projectMilestones.dueDate), asc(projectMilestones.createdAt)),
      db
        .select({
          projectId: projectMembers.projectId,
          userId: projectMembers.userId,
          role: projectMembers.role,
          canEdit: projectMembers.canEdit,
          fullName: users.fullName,
        })
        .from(projectMembers)
        .leftJoin(users, eq(projectMembers.userId, users.id))
        .where(inArray(projectMembers.projectId, projectIds)),
      db
        .select({
          id: projectActivityLogs.id,
          projectId: projectActivityLogs.projectId,
          action: projectActivityLogs.action,
          detail: projectActivityLogs.detail,
          createdAt: projectActivityLogs.createdAt,
          actorName: users.fullName,
        })
        .from(projectActivityLogs)
        .leftJoin(users, eq(projectActivityLogs.actorId, users.id))
        .where(inArray(projectActivityLogs.projectId, projectIds))
        .orderBy(desc(projectActivityLogs.createdAt)),
      db
        .select({
          id: projectMessages.id,
          projectId: projectMessages.projectId,
          authorId: projectMessages.authorId,
          body: projectMessages.body,
          createdAt: projectMessages.createdAt,
          authorName: users.fullName,
        })
        .from(projectMessages)
        .leftJoin(users, eq(projectMessages.authorId, users.id))
        .where(inArray(projectMessages.projectId, projectIds))
        .orderBy(asc(projectMessages.createdAt))
        .catch(() => []),
    ]);

  return projRows.map((p) => {
    const members = memberRows.filter((m) => m.projectId === p.id);
    const me = members.find((m) => m.userId === userId);
    return {
      ...p,
      myCanEdit: me ? me.role === "owner" || me.canEdit : false,
      isOwner: p.ownerId === userId,
      tasks: taskRows.filter((t) => t.projectId === p.id),
      expenses: expenseRows.filter((e) => e.projectId === p.id),
      milestones: milestoneRows.filter((ms) => ms.projectId === p.id),
      members,
      activityLogs: logRows.filter((l) => l.projectId === p.id),
      messages: msgRows.filter((msg) => msg.projectId === p.id),
    };
  });
}
