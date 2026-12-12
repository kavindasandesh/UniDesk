import { inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@unidesk/db";
import { appSettings } from "@unidesk/db/schema";
import { SettingsForm } from "@/components/SettingsForm";
import { getAdminSession } from "@/lib/session";

export default async function SettingsPage() {
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") notFound();
  const rows = await db
    .select()
    .from(appSettings)
    .where(inArray(appSettings.key, [
      "maintenance_mode",
      "announcement",
      "feature_flags",
    ]));
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const maintenance = byKey.get("maintenance_mode") as
    | { enabled?: boolean; message?: string }
    | undefined;
  const announcement = byKey.get("announcement") as
    | { enabled?: boolean; message?: string }
    | undefined;
  const features = (byKey.get("feature_flags") ?? {}) as Record<
    "career_hub" | "projects" | "events" | "resources" | "news" | "gpa" | "play" | "studio",
    boolean
  >;

  return (
    <section className="admin-page">
      <header className="admin-page-header">
        <div>
          <p className="admin-eyebrow">Application</p>
          <h1>Settings</h1>
        </div>
      </header>
      <SettingsForm
        initial={{
          maintenance: {
            enabled: maintenance?.enabled ?? false,
            message: maintenance?.message ?? "",
          },
          announcement: {
            enabled: announcement?.enabled ?? false,
            message: announcement?.message ?? "",
          },
          features: {
            career_hub: features.career_hub ?? true,
            projects: features.projects ?? false,
            events: features.events ?? false,
            resources: features.resources ?? false,
            news: features.news ?? false,
            gpa: features.gpa ?? false,
            play: features.play ?? false,
            studio: features.studio ?? false,
          },
        }}
      />
    </section>
  );
}
