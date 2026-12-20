"use client";

import { useEffect, useMemo, useState } from "react";
import PusherClient from "pusher-js";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import {
  moveToUci,
  playMoves,
  squareName,
  TIME_CONTROLS,
  type ChessMove,
} from "@/lib/chess/engine";
import type { OnlineChessGameRecord } from "@/lib/chess/online-service";

const PIECE_GLYPHS: Record<string, string> = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function PlayPage() {
  const [moves, setMoves] = useState<string[]>([]);
  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [vsBot, setVsBot] = useState(true);
  const [onlineMode, setOnlineMode] = useState(false);
  const [onlineGame, setOnlineGame] = useState<OnlineChessGameRecord | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [connectionWarning, setConnectionWarning] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [tcId, setTcId] = useState<string>("5");
  const [paused, setPaused] = useState(false);

  const tc = useMemo(
    () => TIME_CONTROLS.find((t) => t.id === tcId) ?? TIME_CONTROLS[1]!,
    [tcId],
  );
  const [clocks, setClocks] = useState<{ w: number; b: number }>({
    w: tc.baseMs ?? 0,
    b: tc.baseMs ?? 0,
  });

  const game = useMemo(() => playMoves(moves), [moves]);
  const { state, history, legal, check, over } = game;

  const timeExpired = useMemo(() => {
    if (tc.baseMs === null) return null;
    if (clocks.w <= 0) return { result: "0-1" as const, reason: "White flagged" };
    if (clocks.b <= 0) return { result: "1-0" as const, reason: "Black flagged" };
    return null;
  }, [clocks, tc.baseMs]);

  const effectiveOver = over ?? timeExpired;

  useEffect(() => {
    if (tc.baseMs === null || effectiveOver || paused || moves.length === 0) return;
    const timer = setInterval(() => {
      setClocks((prev) => ({
        ...prev,
        [state.turn]: Math.max(0, prev[state.turn] - 250),
      }));
    }, 250);
    return () => clearInterval(timer);
  }, [tc.baseMs, effectiveOver, paused, moves.length, state.turn]);

  const commitMove = (move: ChessMove) => {
    const uci = moveToUci(move);
    if (tc.baseMs !== null && tc.incMs > 0) {
      setClocks((prev) => ({
        ...prev,
        [state.turn]: prev[state.turn] + tc.incMs,
      }));
    }
    setMoves((prev) => [...prev, uci]);
    setSelectedSq(null);
  };

  useEffect(() => {
    if (onlineMode || !vsBot || effectiveOver || state.turn !== "b" || legal.length === 0) return;
    const timeout = setTimeout(() => {
      const captures = legal.filter((m) => m.capture);
      const pool = captures.length > 0 ? captures : legal;
      const pick = pool[Math.floor(Math.random() * pool.length)]!;
      commitMove(pick);
    }, 220);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vsBot, effectiveOver, state.turn, moves.length]);

  const legalForSelected = useMemo(() => {
    if (selectedSq === null || effectiveOver) return [];
    return legal.filter((m) => m.from === selectedSq);
  }, [legal, selectedSq, effectiveOver]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const gameParam = new URLSearchParams(window.location.search).get("game");
    if (!gameParam) return;
    fetch(`/api/chess/${encodeURIComponent(gameParam)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join" }),
    })
      .then((res) => res.json())
      .then((data) => {
        setOnlineMode(true);
        setVsBot(false);
        if (data?.game) {
          setOnlineGame(data.game);
          setMoves(data.game.moves ?? []);
          if (data.game.whiteRemainingMs !== null) {
            setClocks({
              w: data.game.whiteRemainingMs,
              b: data.game.blackRemainingMs ?? data.game.whiteRemainingMs,
            });
          }
        } else if (data?.error) {
          setOnlineError(data.error);
        }
      })
      .catch(() => {
        setOnlineError("Could not join online game.");
      });
  }, []);

  useEffect(() => {
    if (!onlineMode || !onlineGame?.id) return;
    const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
    const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

    let pusher: PusherClient | null = null;
    if (key && cluster) {
      pusher = new PusherClient(key, {
        cluster,
        channelAuthorization: {
          endpoint: "/api/pusher/auth",
          transport: "ajax",
        },
      });
      pusher.connection.bind("error", (err: { data?: { code?: number } }) => {
        if (err?.data?.code === 4004) {
          setConnectionWarning(
            "Live Pusher connection limit reached. Your board stays synced with the server.",
          );
        } else {
          setConnectionWarning(
            "Live connection interrupted. Trying to reconnect within 60s...",
          );
        }
      });
      const channel = pusher.subscribe(`private-chess-${onlineGame.id}`);
      channel.bind("game-updated", (payload: { game?: OnlineChessGameRecord }) => {
        if (payload?.game) {
          setOnlineGame(payload.game);
          setMoves(payload.game.moves ?? []);
          if (payload.game.whiteRemainingMs !== null) {
            setClocks({
              w: payload.game.whiteRemainingMs,
              b: payload.game.blackRemainingMs ?? payload.game.whiteRemainingMs,
            });
          }
        }
      });
    }

    const heartbeat = setInterval(() => {
      fetch(`/api/chess/${encodeURIComponent(onlineGame.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "heartbeat" }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data?.game) {
            setOnlineGame(data.game);
            setMoves(data.game.moves ?? []);
          }
        })
        .catch(() => {});
    }, 10_000);

    return () => {
      clearInterval(heartbeat);
      if (pusher) {
        pusher.disconnect();
      }
    };
  }, [onlineMode, onlineGame?.id]);

  const createOnlineGame = async () => {
    setOnlineError(null);
    setConnectionWarning(null);
    try {
      const res = await fetch("/api/chess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timeControlId: tcId }),
      });
      const data = await res.json();
      if (!res.ok || !data?.game) {
        setOnlineError(data?.error ?? "Unable to create online game.");
        return;
      }
      setOnlineMode(true);
      setVsBot(false);
      setOnlineGame(data.game);
      setMoves([]);
      setSelectedSq(null);
      window.history.replaceState(null, "", `/play?game=${data.game.id}`);
    } catch {
      setOnlineError("Unable to create online game.");
    }
  };

  const handleSquareClick = async (sq: number) => {
    if (effectiveOver || paused) return;
    if (!onlineMode && vsBot && state.turn === "b") return;

    const targetMoves = legalForSelected.filter((m) => m.to === sq);
    if (targetMoves.length > 0) {
      const queenPromo = targetMoves.find((m) => m.promo === "q");
      const chosen = queenPromo ?? targetMoves[0]!;
      if (onlineMode && onlineGame) {
        setOnlineError(null);
        const res = await fetch(`/api/chess/${encodeURIComponent(onlineGame.id)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "move", uci: moveToUci(chosen) }),
        });
        const data = await res.json();
        if (!res.ok) {
          setOnlineError(data?.error ?? "Move rejected by server.");
          if (data?.game) setOnlineGame(data.game);
          return;
        }
        if (data?.game) {
          setOnlineGame(data.game);
          setMoves(data.game.moves ?? []);
        }
        setSelectedSq(null);
        return;
      }
      commitMove(chosen);
      return;
    }

    const hasMovesFromHere = legal.some((m) => m.from === sq);
    setSelectedSq(hasMovesFromHere ? sq : null);
  };

  const resetGame = (nextTcId = tcId) => {
    const nextTc = TIME_CONTROLS.find((t) => t.id === nextTcId) ?? TIME_CONTROLS[1]!;
    setMoves([]);
    setSelectedSq(null);
    setPaused(false);
    setClocks({ w: nextTc.baseMs ?? 0, b: nextTc.baseMs ?? 0 });
  };

  const squares = useMemo(() => {
    const order = Array.from({ length: 64 }, (_, i) => (flipped ? 63 - i : i));
    return order;
  }, [flipped]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[32px] font-normal leading-[1.08] tracking-[-0.04em] text-[var(--text)] sm:text-[40px]">
            Chess
          </h1>
          <p className="mt-1.5 text-[14.5px] text-[var(--text-muted)]">
            Take a break between lectures. Play another student live, against the practice bot, or pass-and-play.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={!onlineMode && vsBot ? "primary" : "secondary"}
            type="button"
            onClick={() => {
              setOnlineMode(false);
              setOnlineGame(null);
              setVsBot(true);
              resetGame();
            }}
          >
            vs Practice Bot
          </Button>
          <Button
            variant={!onlineMode && !vsBot ? "primary" : "secondary"}
            type="button"
            onClick={() => {
              setOnlineMode(false);
              setOnlineGame(null);
              setVsBot(false);
              resetGame();
            }}
          >
            Pass &amp; Play
          </Button>
          <Button
            variant={onlineMode ? "primary" : "secondary"}
            type="button"
            onClick={() => {
              void createOnlineGame();
            }}
          >
            Play Online
          </Button>
          <Button variant="secondary" type="button" onClick={() => setFlipped((f) => !f)}>
            Flip board
          </Button>
        </div>
      </div>

      {onlineMode && (
        <Card className="space-y-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold text-[var(--text)]">
                Online Match{" "}
                {onlineGame
                  ? `(${onlineGame.status}${onlineGame.result ? ` · ${onlineGame.result}` : ""})`
                  : ""}
              </p>
              <p className="text-[13px] text-[var(--text-muted)]">
                {onlineGame?.resultReason ??
                  (onlineGame?.status === "waiting"
                    ? "Share this invite link so a second player can join:"
                    : "Server-validated moves and clocks are active.")}
              </p>
            </div>
            {onlineGame && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const link = `${window.location.origin}/play?game=${onlineGame.id}`;
                  navigator.clipboard?.writeText(link).catch(() => {});
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
              >
                {copiedLink ? "Link Copied" : "Copy Invite Link"}
              </Button>
            )}
          </div>
          {(connectionWarning ||
            (!process.env.NEXT_PUBLIC_PUSHER_KEY ||
              !process.env.NEXT_PUBLIC_PUSHER_CLUSTER)) && (
            <p role="status" className="text-[13px] text-[var(--warning)]">
              {connectionWarning ??
                "Pusher sandbox keys are not configured; online moves still validate on the server."}
            </p>
          )}
          {onlineError && (
            <p role="alert" className="text-[13px] text-[var(--danger-text)]">
              {onlineError}
            </p>
          )}
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_1fr]">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-medium text-[var(--text-muted)]">
              {flipped ? "White" : vsBot ? "Black (Bot)" : "Black"}
            </span>
            {tc.baseMs !== null && (
              <span className="rounded-full border border-[var(--line2)] bg-[var(--soft)] px-3.5 py-1 font-mono text-[14px] font-semibold text-[var(--text)]">
                {formatClock(flipped ? clocks.w : clocks.b)}
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Chess board"
            className="grid aspect-square w-full grid-cols-8 overflow-hidden rounded-[16px] border border-[var(--line2)]"
          >
            {squares.map((sq) => {
              const r = sq >> 3;
              const f = sq & 7;
              const isDark = (r + f) % 2 === 1;
              const piece = state.board[sq];
              const isSelected = selectedSq === sq;
              const isTarget = legalForSelected.some((m) => m.to === sq);
              const lastMove = history[history.length - 1];
              const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  aria-label={`${squareName(sq)}${piece ? ` ${piece}` : ""}`}
                  style={{
                    backgroundColor: isDark ? "#a8737e" : "#efe3d3",
                  }}
                  className="relative flex items-center justify-center text-[clamp(22px,4vw,36px)] leading-none select-none transition-colors"
                >
                  {(isSelected || isLast) && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundColor: isSelected
                          ? "rgba(240, 190, 40, 0.62)"
                          : "rgba(240, 190, 40, 0.40)",
                      }}
                    />
                  )}
                  {piece ? (
                    <span
                      className={
                        piece === piece.toUpperCase()
                          ? "relative z-10 text-[#fdfbf7] drop-shadow-[0_1px_2px_rgba(20,20,22,0.85)]"
                          : "relative z-10 text-[#1e1e22] drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]"
                      }
                    >
                      {PIECE_GLYPHS[piece]}
                    </span>
                  ) : null}
                  {isTarget && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-10 rounded-full ${
                        piece
                          ? "inset-1 border-[3px] border-[#141416]/45"
                          : "h-3.5 w-3.5 bg-[#141416]/30"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[14px] font-medium text-[var(--text-muted)]">
              {flipped ? (vsBot ? "Black (Bot)" : "Black") : "White"}
            </span>
            {tc.baseMs !== null && (
              <span className="rounded-full border border-[var(--line2)] bg-[var(--soft)] px-3.5 py-1 font-mono text-[14px] font-semibold text-[var(--text)]">
                {formatClock(flipped ? clocks.b : clocks.w)}
              </span>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[18px] font-semibold text-[var(--text)]">
                {effectiveOver
                  ? `${effectiveOver.result} · ${effectiveOver.reason}`
                  : `${state.turn === "w" ? "White" : "Black"} to move${check ? " (Check!)" : ""}`}
              </h2>
              <div className="flex gap-2">
                {tc.baseMs !== null && !effectiveOver && (
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                  >
                    {paused ? "Resume" : "Pause"}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  type="button"
                  disabled={moves.length === 0}
                  onClick={() => {
                    setMoves((prev) => prev.slice(0, vsBot ? -2 : -1));
                    setSelectedSq(null);
                  }}
                >
                  Undo
                </Button>
                <Button type="button" onClick={() => resetGame()}>
                  New game
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={history.length === 0}
                  onClick={() => {
                    const pgn = Array.from(
                      { length: Math.ceil(history.length / 2) },
                      (_, idx) => {
                        const w = history[idx * 2]?.san ?? "";
                        const b = history[idx * 2 + 1]?.san ?? "";
                        return `${idx + 1}. ${w}${b ? ` ${b}` : ""}`;
                      },
                    ).join(" ");
                    navigator.clipboard?.writeText(pgn).catch(() => {});
                  }}
                >
                  Copy PGN
                </Button>
              </div>
            </div>

            <div className="inline-flex flex-wrap gap-1 rounded-full bg-[var(--soft)] p-1">
              {TIME_CONTROLS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTcId(t.id);
                    resetGame(t.id);
                  }}
                  className={`min-h-[40px] rounded-full px-4 text-[13.5px] font-semibold transition-colors ${
                    tcId === t.id
                      ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </Card>

          <Card className="space-y-2">
            <h3 className="text-[16px] font-semibold text-[var(--text)]">
              Moves ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-[14px] text-[var(--text-muted)]">
                Select a white piece to start the game.
              </p>
            ) : (
              <div className="grid max-h-[320px] grid-cols-2 gap-1.5 overflow-y-auto font-mono text-[14px]">
                {Array.from({ length: Math.ceil(history.length / 2) }, (_, idx) => {
                  const w = history[idx * 2];
                  const b = history[idx * 2 + 1];
                  return (
                    <div
                      key={idx}
                      className="col-span-2 grid grid-cols-[36px_1fr_1fr] rounded-[6px] bg-[var(--surface-2)] px-2.5 py-1"
                    >
                      <span className="text-[var(--text-muted)]">{idx + 1}.</span>
                      <span className="text-[var(--text)]">{w?.san}</span>
                      <span className="text-[var(--text-muted)]">{b?.san ?? ""}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
