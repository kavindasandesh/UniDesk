import { describe, expect, it, vi } from "vitest";
import {
  authorizeChessChannelWithRepo,
  createOnlineGameWithRepo,
  heartbeatOnlineGameWithRepo,
  joinOnlineGameWithRepo,
  submitOnlineMoveWithRepo,
  type OnlineChessGameRecord,
  type OnlineChessRepo,
  type PusherBroadcaster,
} from "../../src/lib/chess/online-service";

function makeMemoryRepo(): OnlineChessRepo {
  const store = new Map<string, OnlineChessGameRecord>();
  return {
    async createGame(input) {
      const id = "11111111-1111-4111-8111-111111111111";
      const record: OnlineChessGameRecord = {
        id,
        whiteUserId: input.whiteUserId,
        blackUserId: null,
        timeControlId: input.timeControlId,
        moves: [],
        whiteRemainingMs: input.whiteRemainingMs,
        blackRemainingMs: input.blackRemainingMs,
        turnStartedAt: null,
        status: "waiting",
        result: null,
        resultReason: null,
        whiteLastSeenAt: new Date("2026-12-16T10:00:00Z"),
        blackLastSeenAt: null,
        createdAt: new Date("2026-12-16T10:00:00Z"),
      };
      store.set(id, record);
      return record;
    },
    async findGameById(gameId) {
      return store.get(gameId) ?? null;
    },
    async updateGame(gameId, patch) {
      const existing = store.get(gameId)!;
      const updated = { ...existing, ...patch };
      store.set(gameId, updated);
      return updated;
    },
  };
}

function makeBroadcaster(): PusherBroadcaster {
  return {
    trigger: vi.fn(async () => {}),
    authorizeChannel: vi.fn((socketId, channel) => ({
      auth: `${socketId}:${channel}`,
    })),
  };
}

describe("Online chess server enforcement (2f)", () => {
  const whiteId = "aaaa1111-1111-4111-8111-111111111111";
  const blackId = "bbbb2222-2222-4222-8222-222222222222";
  const intruderId = "cccc3333-3333-4333-8333-333333333333";

  it("rejects illegal moves on the server", async () => {
    const repo = makeMemoryRepo();
    const broadcaster = makeBroadcaster();
    const t0 = new Date("2026-12-16T10:00:00Z");

    const created = await createOnlineGameWithRepo(whiteId, { timeControlId: "5" }, repo);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await joinOnlineGameWithRepo(blackId, created.game.id, t0, repo, broadcaster);

    const illegal = await submitOnlineMoveWithRepo(
      whiteId,
      created.game.id,
      { uci: "e2e5" },
      new Date(t0.getTime() + 1000),
      repo,
      broadcaster,
    );
    expect(illegal.ok).toBe(false);
    if (!illegal.ok) {
      expect(illegal.error).toContain("Illegal");
    }
  });

  it("prevents unauthorized players from subscribing to a private game channel", async () => {
    const repo = makeMemoryRepo();
    const broadcaster = makeBroadcaster();
    const created = await createOnlineGameWithRepo(whiteId, { timeControlId: "5" }, repo);
    if (!created.ok) throw new Error("setup failed");

    const denied = await authorizeChessChannelWithRepo(
      intruderId,
      `private-chess-${created.game.id}`,
      "123.456",
      repo,
      broadcaster,
    );
    expect(denied).toEqual({ ok: false, status: 403 });

    const allowed = await authorizeChessChannelWithRepo(
      whiteId,
      `private-chess-${created.game.id}`,
      "123.456",
      repo,
      broadcaster,
    );
    expect(allowed.ok).toBe(true);
  });

  it("ends the game when the server clock expires", async () => {
    const repo = makeMemoryRepo();
    const broadcaster = makeBroadcaster();
    const t0 = new Date("2026-12-16T10:00:00Z");

    const created = await createOnlineGameWithRepo(whiteId, { timeControlId: "5" }, repo);
    if (!created.ok) throw new Error("setup failed");
    await joinOnlineGameWithRepo(blackId, created.game.id, t0, repo, broadcaster);

    const expired = await submitOnlineMoveWithRepo(
      whiteId,
      created.game.id,
      { uci: "e2e4" },
      new Date(t0.getTime() + 305_000),
      repo,
      broadcaster,
    );
    expect(expired.ok).toBe(false);
    if (!expired.ok) {
      expect(expired.error).toContain("Time expired");
      expect(expired.game?.status).toBe("finished");
      expect(expired.game?.result).toBe("0-1");
    }
  });

  it("resumes when reconnecting within 60s, and abandons after >60s", async () => {
    const repo = makeMemoryRepo();
    const broadcaster = makeBroadcaster();
    const t0 = new Date("2026-12-16T10:00:00Z");

    const created = await createOnlineGameWithRepo(whiteId, { timeControlId: "5" }, repo);
    if (!created.ok) throw new Error("setup failed");
    await joinOnlineGameWithRepo(blackId, created.game.id, t0, repo, broadcaster);

    // Reconnect within 30s -> still active
    const within = await heartbeatOnlineGameWithRepo(
      whiteId,
      created.game.id,
      new Date(t0.getTime() + 30_000),
      repo,
      broadcaster,
    );
    expect(within.ok).toBe(true);
    if (within.ok) {
      expect(within.game.status).toBe("active");
    }

    // Opponent absent for >60s -> abandoned
    const afterGrace = await heartbeatOnlineGameWithRepo(
      whiteId,
      created.game.id,
      new Date(t0.getTime() + 95_000),
      repo,
      broadcaster,
    );
    expect(afterGrace.ok).toBe(true);
    if (afterGrace.ok) {
      expect(afterGrace.game.status).toBe("abandoned");
      expect(afterGrace.game.result).toBe("1-0");
    }
  });
});
