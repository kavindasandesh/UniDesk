import { z } from "zod";
import { moveToUci, playMoves, TIME_CONTROLS } from "@/lib/chess/engine";

export const RECONNECT_GRACE_MS = 60_000;

export const createOnlineGameSchema = z.object({
  timeControlId: z.enum(["none", "5", "10", "15+10"]).default("5"),
});

export const submitMoveSchema = z.object({
  uci: z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/, "Invalid UCI move."),
});

export interface OnlineChessGameRecord {
  id: string;
  whiteUserId: string;
  blackUserId: string | null;
  timeControlId: string;
  moves: string[];
  whiteRemainingMs: number | null;
  blackRemainingMs: number | null;
  turnStartedAt: Date | null;
  status: "waiting" | "active" | "finished" | "abandoned";
  result: string | null;
  resultReason: string | null;
  whiteLastSeenAt: Date;
  blackLastSeenAt: Date | null;
  createdAt: Date;
}

export interface OnlineChessRepo {
  createGame(input: {
    whiteUserId: string;
    timeControlId: string;
    whiteRemainingMs: number | null;
    blackRemainingMs: number | null;
  }): Promise<OnlineChessGameRecord>;
  findGameById(gameId: string): Promise<OnlineChessGameRecord | null>;
  updateGame(
    gameId: string,
    patch: Partial<{
      blackUserId: string | null;
      moves: string[];
      whiteRemainingMs: number | null;
      blackRemainingMs: number | null;
      turnStartedAt: Date | null;
      status: "waiting" | "active" | "finished" | "abandoned";
      result: string | null;
      resultReason: string | null;
      whiteLastSeenAt: Date;
      blackLastSeenAt: Date | null;
    }>,
  ): Promise<OnlineChessGameRecord>;
}

export interface PusherBroadcaster {
  trigger(channel: string, event: string, data: unknown): Promise<void>;
  authorizeChannel(socketId: string, channel: string): unknown;
}

const CHANNEL_PATTERN = /^private-chess-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function getChessChannelName(gameId: string): string {
  return `private-chess-${gameId}`;
}

export async function authorizeChessChannelWithRepo(
  userId: string,
  channelName: string,
  socketId: string,
  repo: OnlineChessRepo,
  broadcaster: PusherBroadcaster,
): Promise<{ ok: true; auth: unknown } | { ok: false; status: 400 | 403 }> {
  const match = CHANNEL_PATTERN.exec(channelName);
  if (!match || !socketId) {
    return { ok: false, status: 400 };
  }

  const gameId = match[1]!;
  const game = await repo.findGameById(gameId);
  if (!game) {
    return { ok: false, status: 403 };
  }

  if (game.whiteUserId !== userId && game.blackUserId !== userId) {
    return { ok: false, status: 403 };
  }

  const auth = broadcaster.authorizeChannel(socketId, channelName);
  return { ok: true, auth };
}

export async function createOnlineGameWithRepo(
  userId: string,
  rawInput: unknown,
  repo: OnlineChessRepo,
): Promise<{ ok: true; game: OnlineChessGameRecord } | { ok: false; error: string }> {
  const parsed = createOnlineGameSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid time control." };
  }

  const tc =
    TIME_CONTROLS.find((t) => t.id === parsed.data.timeControlId) ?? TIME_CONTROLS[1]!;
  const game = await repo.createGame({
    whiteUserId: userId,
    timeControlId: tc.id,
    whiteRemainingMs: tc.baseMs,
    blackRemainingMs: tc.baseMs,
  });

  return { ok: true, game };
}

export async function joinOnlineGameWithRepo(
  userId: string,
  gameId: string,
  now: Date,
  repo: OnlineChessRepo,
  broadcaster: PusherBroadcaster,
): Promise<{ ok: true; game: OnlineChessGameRecord } | { ok: false; error: string }> {
  if (!z.string().uuid().safeParse(gameId).success) {
    return { ok: false, error: "Invalid game link." };
  }

  const game = await repo.findGameById(gameId);
  if (!game) {
    return { ok: false, error: "Game not found." };
  }

  if (game.whiteUserId === userId) {
    const updated = await repo.updateGame(game.id, { whiteLastSeenAt: now });
    return { ok: true, game: updated };
  }

  if (game.blackUserId === userId) {
    const updated = await repo.updateGame(game.id, { blackLastSeenAt: now });
    return { ok: true, game: updated };
  }

  if (game.status !== "waiting" || game.blackUserId !== null) {
    return { ok: false, error: "This game already has two players." };
  }

  const updated = await repo.updateGame(game.id, {
    blackUserId: userId,
    status: "active",
    turnStartedAt: now,
    blackLastSeenAt: now,
  });

  await broadcaster.trigger(getChessChannelName(game.id), "game-updated", {
    game: updated,
  });

  return { ok: true, game: updated };
}

export async function submitOnlineMoveWithRepo(
  userId: string,
  gameId: string,
  rawInput: unknown,
  now: Date,
  repo: OnlineChessRepo,
  broadcaster: PusherBroadcaster,
): Promise<{ ok: true; game: OnlineChessGameRecord } | { ok: false; error: string; game?: OnlineChessGameRecord }> {
  if (!z.string().uuid().safeParse(gameId).success) {
    return { ok: false, error: "Invalid game ID." };
  }

  const parsed = submitMoveSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid move notation." };
  }

  const game = await repo.findGameById(gameId);
  if (!game) {
    return { ok: false, error: "Game not found." };
  }
  if (game.status !== "active") {
    return { ok: false, error: "Game is not active." };
  }
  if (game.whiteUserId !== userId && game.blackUserId !== userId) {
    return { ok: false, error: "You are not a player in this game." };
  }

  const board = playMoves(game.moves);
  const currentTurn = board.state.turn;
  const expectedPlayerId =
    currentTurn === "w" ? game.whiteUserId : game.blackUserId;

  if (expectedPlayerId !== userId) {
    return { ok: false, error: "Not your turn." };
  }

  const tc = TIME_CONTROLS.find((t) => t.id === game.timeControlId) ?? TIME_CONTROLS[1]!;
  let whiteRemainingMs = game.whiteRemainingMs;
  let blackRemainingMs = game.blackRemainingMs;

  if (tc.baseMs !== null && game.turnStartedAt) {
    const elapsedMs = Math.max(0, now.getTime() - game.turnStartedAt.getTime());
    if (currentTurn === "w" && whiteRemainingMs !== null) {
      whiteRemainingMs -= elapsedMs;
      if (whiteRemainingMs <= 0) {
        const flagged = await repo.updateGame(game.id, {
          whiteRemainingMs: 0,
          status: "finished",
          result: "0-1",
          resultReason: "White flagged on time",
        });
        await broadcaster.trigger(getChessChannelName(game.id), "game-updated", {
          game: flagged,
        });
        return { ok: false, error: "Time expired.", game: flagged };
      }
      whiteRemainingMs += tc.incMs;
    } else if (currentTurn === "b" && blackRemainingMs !== null) {
      blackRemainingMs -= elapsedMs;
      if (blackRemainingMs <= 0) {
        const flagged = await repo.updateGame(game.id, {
          blackRemainingMs: 0,
          status: "finished",
          result: "1-0",
          resultReason: "Black flagged on time",
        });
        await broadcaster.trigger(getChessChannelName(game.id), "game-updated", {
          game: flagged,
        });
        return { ok: false, error: "Time expired.", game: flagged };
      }
      blackRemainingMs += tc.incMs;
    }
  }

  const legalMatch = board.legal.find((m) => moveToUci(m) === parsed.data.uci);
  if (!legalMatch) {
    return { ok: false, error: "Illegal chess move." };
  }

  const nextMoves = [...game.moves, parsed.data.uci];
  const nextBoard = playMoves(nextMoves);

  const updated = await repo.updateGame(game.id, {
    moves: nextMoves,
    whiteRemainingMs,
    blackRemainingMs,
    turnStartedAt: now,
    status: nextBoard.over ? "finished" : "active",
    result: nextBoard.over ? nextBoard.over.result : null,
    resultReason: nextBoard.over ? nextBoard.over.reason : null,
    ...(currentTurn === "w"
      ? { whiteLastSeenAt: now }
      : { blackLastSeenAt: now }),
  });

  await broadcaster.trigger(getChessChannelName(game.id), "game-updated", {
    game: updated,
  });

  return { ok: true, game: updated };
}

export async function heartbeatOnlineGameWithRepo(
  userId: string,
  gameId: string,
  now: Date,
  repo: OnlineChessRepo,
  broadcaster: PusherBroadcaster,
): Promise<{ ok: true; game: OnlineChessGameRecord } | { ok: false; error: string }> {
  if (!z.string().uuid().safeParse(gameId).success) {
    return { ok: false, error: "Invalid game ID." };
  }

  const game = await repo.findGameById(gameId);
  if (!game) {
    return { ok: false, error: "Game not found." };
  }
  if (game.whiteUserId !== userId && game.blackUserId !== userId) {
    return { ok: false, error: "You are not a player in this game." };
  }

  const isWhite = game.whiteUserId === userId;
  const opponentLastSeen = isWhite ? game.blackLastSeenAt : game.whiteLastSeenAt;

  if (
    game.status === "active" &&
    opponentLastSeen &&
    now.getTime() - opponentLastSeen.getTime() > RECONNECT_GRACE_MS
  ) {
    const abandoned = await repo.updateGame(game.id, {
      ...(isWhite ? { whiteLastSeenAt: now } : { blackLastSeenAt: now }),
      status: "abandoned",
      result: isWhite ? "1-0" : "0-1",
      resultReason: "Opponent disconnected for over 60 seconds",
    });
    await broadcaster.trigger(getChessChannelName(game.id), "game-updated", {
      game: abandoned,
    });
    return { ok: true, game: abandoned };
  }

  const updated = await repo.updateGame(
    game.id,
    isWhite ? { whiteLastSeenAt: now } : { blackLastSeenAt: now },
  );
  return { ok: true, game: updated };
}
