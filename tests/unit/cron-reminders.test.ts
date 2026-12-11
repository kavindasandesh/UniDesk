import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isAuthorizedCronRequest,
  runDeadlineReminders,
  type DueReminderRow,
} from "@/lib/cron/reminders";

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

describe("Step 4 integration & cron reminders", () => {
  it("contains zero lib/mock imports anywhere in src/", () => {
    expect(existsSync(path.resolve(process.cwd(), "src/lib/mock"))).toBe(
      false,
    );
    const files = collectFiles(path.resolve(process.cwd(), "src"));
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content).not.toContain("lib/mock");
    }
  });

  it("rejects /api/cron requests without a matching Bearer CRON_SECRET", async () => {
    expect(isAuthorizedCronRequest(null, "top-secret")).toBe(false);
    expect(isAuthorizedCronRequest("Bearer wrong", "top-secret")).toBe(false);
    expect(isAuthorizedCronRequest("Bearer top-secret", undefined)).toBe(false);

    const res = await runDeadlineReminders("Bearer wrong-secret", {
      cronSecret: "real-secret",
      async findDueReminders() {
        return [];
      },
      async sendReminderEmail() {},
      async markReminderSent() {},
    });
    expect(res).toEqual({ status: 401, body: { error: "Unauthorized" } });
  });

  it("sends deadline reminders and marks reminderSentAt when authorized", async () => {
    const sentTo: string[] = [];
    const markedIds: string[] = [];
    const sampleRow: DueReminderRow = {
      applicationId: "app-1",
      userEmail: "student@uom.lk",
      userFullName: "Kavinda Perera",
      roleTitle: "Software Intern",
      companyName: "WSO2",
      deadline: "2026-12-13",
    };

    const res = await runDeadlineReminders("Bearer real-secret", {
      cronSecret: "real-secret",
      async findDueReminders() {
        return [sampleRow];
      },
      async sendReminderEmail(row) {
        sentTo.push(row.userEmail);
      },
      async markReminderSent(id) {
        markedIds.push(id);
      },
    });

    expect(res).toEqual({ status: 200, body: { ok: true, sentCount: 1 } });
    expect(sentTo).toEqual(["student@uom.lk"]);
    expect(markedIds).toEqual(["app-1"]);
  });
});
