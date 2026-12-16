import { eq, sql } from "drizzle-orm";
import { db } from "@unidesk/db";
import { users } from "@unidesk/db/schema";
import type { AccountRepo } from "@/lib/account/service";

export function createDrizzleAccountRepo(): AccountRepo {
  return {
    async findUserById(id) {
      const [row] = await db
        .select({
          id: users.id,
          passwordHash: users.passwordHash,
          tokenVersion: users.tokenVersion,
        })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      return row ?? null;
    },
    async updatePassword(id, passwordHash) {
      await db
        .update(users)
        .set({
          passwordHash,
          tokenVersion: sql`${users.tokenVersion} + 1`,
        })
        .where(eq(users.id, id));
    },
    async deleteUserAndPersonalData(id) {
      // Cascades remove authTokens, vacancySaves, applications, projectMembers,
      // eventTickets, resources, borrowRequests, newsPosts, newsLikes, newsComments.
      await db.delete(users).where(eq(users.id, id));
    },
  };
}
