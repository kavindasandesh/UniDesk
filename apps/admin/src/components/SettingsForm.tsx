"use client";

import { useState } from "react";
import { updateSettings } from "@/lib/settings-actions";

export interface SettingsRecord {
  maintenance: { enabled: boolean; message: string };
  announcement: { enabled: boolean; message: string };
  features: Record<
    "career_hub" | "projects" | "events" | "resources" | "news" | "gpa" | "play" | "studio",
    boolean
  >;
}

export function SettingsForm({ initial }: { initial: SettingsRecord }) {
  const [error, setError] = useState("");

  async function submit(formData: FormData) {
    setError("");
    const bool = (name: string) => formData.get(name) === "on";
    const result = await updateSettings({
      maintenanceEnabled: bool("maintenanceEnabled"),
      maintenanceMessage: String(formData.get("maintenanceMessage") ?? ""),
      announcementEnabled: bool("announcementEnabled"),
      announcementMessage: String(formData.get("announcementMessage") ?? ""),
      careerHub: bool("careerHub"),
      projects: bool("projects"),
      events: bool("events"),
      resources: bool("resources"),
      news: bool("news"),
      gpa: bool("gpa"),
      play: bool("play"),
      studio: bool("studio"),
    });
    if (!result.ok) setError(result.error);
  }

  return (
    <form action={submit} className="settings-form">
      <fieldset>
        <legend>Maintenance mode</legend>
        <label className="settings-toggle">
          <input
            type="checkbox"
            name="maintenanceEnabled"
            defaultChecked={initial.maintenance.enabled}
          />
          Enabled
        </label>
        <label>
          Message
          <textarea name="maintenanceMessage" maxLength={500} defaultValue={initial.maintenance.message} />
        </label>
      </fieldset>
      <fieldset>
        <legend>Announcement banner</legend>
        <label className="settings-toggle">
          <input
            type="checkbox"
            name="announcementEnabled"
            defaultChecked={initial.announcement.enabled}
          />
          Enabled
        </label>
        <label>
          Message
          <textarea name="announcementMessage" maxLength={500} defaultValue={initial.announcement.message} />
        </label>
      </fieldset>
      <fieldset>
        <legend>Feature toggles</legend>
        <div className="settings-feature-grid">
          {([
            ["careerHub", "Career Hub"],
            ["projects", "Projects"],
            ["events", "Events"],
            ["resources", "Resources"],
            ["news", "News"],
            ["gpa", "GPA"],
            ["play", "Play"],
            ["studio", "Studio"],
          ] as const).map(([name, label]) => (
            <label key={name} className="settings-toggle">
              <input
                type="checkbox"
                name={name}
                defaultChecked={
                  initial.features[
                    name === "careerHub"
                      ? "career_hub"
                      : name
                  ] ?? false
                }
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="admin-error">{error}</p>}
      <button type="submit">Save settings</button>
    </form>
  );
}
