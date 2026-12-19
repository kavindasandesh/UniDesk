import { eq } from "drizzle-orm";
import { db } from "@unidesk/db";
import { chessGames } from "@unidesk/db/schema";
import type {
  OnlineChessGameRecord,
  OnlineChessRepo,
} from "@/lib/chess/online-service";

function toRecord(row: typeof chessGames.$inferSelect): OnlineChessGameRecord {
  let moves: string[] = [];
  try {
    const parsed = JSON.parse(row.movesJson);
    if (Array.isArray(parsed)) {
      moves = parsed.filter((m): m is string => typeof m === "string");
    }
  } catch {
    moves = [];
  }

  return {
    id: row.id,
    whiteUserId: row.whiteUserId,
    blackUserId: row.blackUserId,
    timeControlId: row.timeControlId,
    moves,
    whiteRemainingMs: row.whiteRemainingMs,
    blackRemainingMs: row.blackRemainingMs,
    turnStartedAt: row.turnStartedAt,
    status: row.status as OnlineChessGameRecord["status"],
    result: row.result,
    resultReason: row.resultReason,
    whiteLastSeenAt: row.whiteLastSeenAt,
    blackLastSeenAt: row.blackLastSeenAt,
    createdAt: row.createdAt,
  };
}

export function createDrizzleOnlineChessRepo(): OnlineChessRepo {
  return {
    async createGame(input) {
      const [row] = await db
        .insert(chessGames)
        .values({
          whiteUserId: input.whiteUserId,
          timeControlId: input.timeControlId,
          whiteRemainingMs: input.whiteRemainingMs,
          blackRemainingMs: input.blackRemainingMs,
          status: "waiting",
        })
        .returning();
      return toRecord(row!);
    },

    async findGameById(gameId) {
      const [row] = await db
        .select()
        .from(chessGames)
        .where(eq(chessGames.id, gameId))
        .limit(1);
      return row ? toRecord(row) : null;
    },

    async updateGame(gameId, patch) {
      const { moves, ...rest } = patch;
      const [row] = await db
        .update(chessGames)
        .set({
          ...rest,
          ...(moves !== undefined ? { movesJson: JSON.stringify(moves) } : {}),
        })
        .where(eq(chessGames.id, gameId))
        .returning();
      return toRecord(row!);
    },
  };
}
