import { timingSafeEqual } from "node:crypto";

export interface DueReminderRow {
  applicationId: string;
  userEmail: string;
  userFullName: string;
  roleTitle: string;
  companyName: string;
  deadline: string;
}

export interface CronReminderDeps {
  cronSecret?: string;
  findDueReminders: (todayIso: string, maxIso: string) => Promise<DueReminderRow[]>;
  sendReminderEmail: (row: DueReminderRow) => Promise<void>;
  markReminderSent: (applicationId: string, sentAt: Date) => Promise<void>;
  now?: () => Date;
}

export function isAuthorizedCronRequest(
  authHeader: string | null,
  expectedSecret: string | undefined,
): boolean {
  if (!expectedSecret || !authHeader) {
    return false;
  }
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) {
    return false;
  }
  const provided = authHeader.slice(prefix.length);
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expectedSecret, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

export async function runDeadlineReminders(
  authHeader: string | null,
  deps: CronReminderDeps,
): Promise<
  | { status: 401; body: { error: string } }
  | { status: 200; body: { ok: true; sentCount: number } }
> {
  if (!isAuthorizedCronRequest(authHeader, deps.cronSecret)) {
    return { status: 401, body: { error: "Unauthorized" } };
  }

  const now = (deps.now ?? (() => new Date()))();
  const todayIso = now.toISOString().slice(0, 10);
  const threeDaysLater = new Date(now.getTime() + 3 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  const due = await deps.findDueReminders(todayIso, threeDaysLater);
  let sentCount = 0;

  for (const item of due) {
    await deps.sendReminderEmail(item);
    await deps.markReminderSent(item.applicationId, now);
    sentCount += 1;
  }

  return { status: 200, body: { ok: true, sentCount } };
}
