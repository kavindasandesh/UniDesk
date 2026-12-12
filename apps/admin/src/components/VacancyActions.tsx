"use client";

import { useState } from "react";
import { changeAdminVacancyStatus } from "@/lib/vacancy-actions";

export function VacancyActions({
  id,
  status,
}: {
  id: string;
  status: "draft" | "published" | "closed" | "hidden";
}) {
  const [hideOpen, setHideOpen] = useState(false);
  const [error, setError] = useState("");

  async function change(status: "draft" | "published" | "closed" | "hidden", reason = "", password = "") {
    setError("");
    if (status !== "hidden" && !window.confirm(`Change vacancy to ${status}?`)) return;
    const result = await changeAdminVacancyStatus({ id, status, reason, password });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    window.location.reload();
  }

  async function submitHide(formData: FormData) {
    await change(
      "hidden",
      String(formData.get("reason") ?? ""),
      String(formData.get("password") ?? ""),
    );
  }

  return (
    <div className="vacancy-actions">
      {status !== "published" && (
        <button type="button" onClick={() => void change("published")}>
          Publish
        </button>
      )}
      {status === "published" && (
        <button type="button" onClick={() => void change("closed")}>
          Close
        </button>
      )}
      {status !== "hidden" && (
        <button type="button" className="danger-button" onClick={() => setHideOpen(true)}>
          Hide
        </button>
      )}
      {hideOpen && (
        <dialog open aria-label="Hide vacancy confirmation">
          <form action={submitHide}>
            <h2>Hide vacancy</h2>
            <label>
              Reason
              <textarea name="reason" required minLength={10} maxLength={500} />
            </label>
            <label>
              Password confirmation
              <input name="password" type="password" required />
            </label>
            {error && <p role="alert" className="admin-error">{error}</p>}
            <div>
              <button type="button" onClick={() => setHideOpen(false)}>Cancel</button>
              <button type="submit" className="danger-button">Hide vacancy</button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
