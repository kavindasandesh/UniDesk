import { NextResponse } from "next/server";
import { createDefaultCronDeps } from "@/lib/cron/drizzle-deps";
import { runDeadlineReminders } from "@/lib/cron/reminders";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const result = await runDeadlineReminders(
    authHeader,
    createDefaultCronDeps(),
  );
  return NextResponse.json(result.body, { status: result.status });
}
