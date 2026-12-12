"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import { appSettings, auditLogs } from "@unidesk/db/schema";
import { getRequestIpHash } from "@/lib/audit";
import { getAdminSession } from "@/lib/session";

const settingsSchema = z.object({
  maintenanceEnabled: z.boolean(),
  maintenanceMessage: z.string().trim().max(500),
  announcementEnabled: z.boolean(),
  announcementMessage: z.string().trim().max(500),
  careerHub: z.boolean(),
  projects: z.boolean(),
  events: z.boolean(),
  resources: z.boolean(),
  news: z.boolean(),
  gpa: z.boolean(),
  play: z.boolean(),
  studio: z.boolean(),
});

export async function updateSettings(input: z.infer<typeof settingsSchema>) {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") {
    return { ok: false as const, error: "Forbidden." };
  }
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid settings." };
  }

  const values = [
    {
      key: "maintenance_mode",
      value: {
        enabled: parsed.data.maintenanceEnabled,
        message: parsed.data.maintenanceMessage,
      },
    },
    {
      key: "announcement",
      value: {
        enabled: parsed.data.announcementEnabled,
        message: parsed.data.announcementMessage,
      },
    },
    {
      key: "feature_flags",
      value: {
        career_hub: parsed.data.careerHub,
        projects: parsed.data.projects,
        events: parsed.data.events,
        resources: parsed.data.resources,
        news: parsed.data.news,
        gpa: parsed.data.gpa,
        play: parsed.data.play,
        studio: parsed.data.studio,
      },
    },
  ];

  const ipHash = await getRequestIpHash();
  await db.transaction(async (tx) => {
    for (const item of values) {
      await tx
        .insert(appSettings)
        .values({
          key: item.key,
          value: item.value,
          updatedBy: session.userId,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: appSettings.key,
          set: {
            value: item.value,
            updatedBy: session.userId,
            updatedAt: new Date(),
          },
        });
    }
    await tx.insert(auditLogs).values({
      actorId: session.userId,
      action: "settings.update",
      targetType: "app_settings",
      targetId: "feature_settings",
      reason: "Updated application settings",
      after: values,
      ipHash,
    });
  });

  revalidatePath("/admin/settings");
  revalidatePath("/admin");
  return { ok: true as const };
}
