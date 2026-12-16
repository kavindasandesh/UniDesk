import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createDrizzleOnlineChessRepo } from "@/lib/chess/drizzle-repo";
import { createOnlineGameWithRepo } from "@/lib/chess/online-service";

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const result = await createOnlineGameWithRepo(
    userId,
    body,
    createDrizzleOnlineChessRepo(),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ game: result.game }, { status: 201 });
}
