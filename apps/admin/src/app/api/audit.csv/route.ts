import { and, desc, eq, gte, ilike, lte } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@unidesk/db";
import { auditLogs, users } from "@unidesk/db/schema";
import { getAdminSession } from "@/lib/session";

function csvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") {
    return new NextResponse("Not Found", { status: 404 });
  }
  const actor = request.nextUrl.searchParams.get("actor")?.trim() ?? "";
  const action = request.nextUrl.searchParams.get("action")?.trim() ?? "";
  const target = request.nextUrl.searchParams.get("target")?.trim() ?? "";
  const dateFrom = request.nextUrl.searchParams.get("dateFrom") ?? "";
  const dateTo = request.nextUrl.searchParams.get("dateTo") ?? "";

  const filters = [];
  if (actor) filters.push(ilike(users.fullName, `%${actor}%`));
  if (action) filters.push(ilike(auditLogs.action, `%${action}%`));
  if (target) filters.push(ilike(auditLogs.targetType, `%${target}%`));
  if (dateFrom) filters.push(gte(auditLogs.createdAt, new Date(`${dateFrom}T00:00:00.000Z`)));
  if (dateTo) filters.push(lte(auditLogs.createdAt, new Date(`${dateTo}T23:59:59.999Z`)));

  const rows = await db
    .select({
      createdAt: auditLogs.createdAt,
      actorName: users.fullName,
      action: auditLogs.action,
      targetType: auditLogs.targetType,
      targetId: auditLogs.targetId,
      reason: auditLogs.reason,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(auditLogs.createdAt))
    .limit(10_000);

  const lines = [
    ["Timestamp", "Actor", "Action", "Target Type", "Target ID", "Reason"]
      .map(csvCell)
      .join(","),
    ...rows.map((row) =>
      [
        row.createdAt.toISOString(),
        row.actorName ?? "System",
        row.action,
        row.targetType ?? "",
        row.targetId ?? "",
        row.reason ?? "",
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  return new NextResponse(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="unidesk-audit-log.csv"',
      "Cache-Control": "no-store",
    },
  });
}
