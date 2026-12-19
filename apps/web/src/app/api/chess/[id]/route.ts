import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createDrizzleOnlineChessRepo } from "@/lib/chess/drizzle-repo";
import {
  heartbeatOnlineGameWithRepo,
  joinOnlineGameWithRepo,
  submitOnlineMoveWithRepo,
} from "@/lib/chess/online-service";
import { getPusherBroadcaster } from "@/lib/chess/pusher-server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const repo = createDrizzleOnlineChessRepo();
  const game = await repo.findGameById(id);
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  return NextResponse.json({ game });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    action?: string;
    uci?: string;
  };
  const repo = createDrizzleOnlineChessRepo();
  const broadcaster = getPusherBroadcaster();
  const now = new Date();

  if (body.action === "join") {
    const res = await joinOnlineGameWithRepo(userId, id, now, repo, broadcaster);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  if (body.action === "heartbeat") {
    const res = await heartbeatOnlineGameWithRepo(userId, id, now, repo, broadcaster);
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  if (body.action === "move") {
    const res = await submitOnlineMoveWithRepo(
      userId,
      id,
      { uci: body.uci },
      now,
      repo,
      broadcaster,
    );
    return NextResponse.json(res, { status: res.ok ? 200 : 400 });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
