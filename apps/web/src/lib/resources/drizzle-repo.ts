import { eq } from "drizzle-orm";
import { db } from "@unidesk/db";
import { borrowRequests, resources } from "@unidesk/db/schema";
import type { BorrowRequestsRepo } from "@/lib/resources/service";

export function createBorrowRepo(): BorrowRequestsRepo {
  return {
    async findRequestWithOwner(requestId) {
      const [row] = await db
        .select({
          id: borrowRequests.id,
          ownerId: resources.ownerId,
          requesterId: borrowRequests.requesterId,
          status: borrowRequests.status,
        })
        .from(borrowRequests)
        .innerJoin(resources, eq(borrowRequests.resourceId, resources.id))
        .where(eq(borrowRequests.id, requestId))
        .limit(1);
      return row ?? null;
    },
    async updateRequestStatus(requestId, status) {
      await db
        .update(borrowRequests)
        .set({ status })
        .where(eq(borrowRequests.id, requestId));
    },
  };
}
