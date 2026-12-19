import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createDrizzleOnlineChessRepo } from "@/lib/chess/drizzle-repo";
import { authorizeChessChannelWithRepo } from "@/lib/chess/online-service";
import { getPusherBroadcaster } from "@/lib/chess/pusher-server";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let socketId = "";
  let channelName = "";
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    socketId = typeof body.socket_id === "string" ? body.socket_id : "";
    channelName = typeof body.channel_name === "string" ? body.channel_name : "";
  } else {
    const form = await request.formData().catch(() => null);
    socketId = String(form?.get("socket_id") ?? "");
    channelName = String(form?.get("channel_name") ?? "");
  }

  const result = await authorizeChessChannelWithRepo(
    userId,
    channelName,
    socketId,
    createDrizzleOnlineChessRepo(),
    getPusherBroadcaster(),
  );

  if (!result.ok) {
    return NextResponse.json(
      { error: result.status === 403 ? "Forbidden" : "Bad request" },
      { status: result.status },
    );
  }

  return NextResponse.json(result.auth);
}
