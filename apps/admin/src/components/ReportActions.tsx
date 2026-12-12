"use client";

import { useState } from "react";
import { actOnReport } from "@/lib/report-actions";

export function ReportActions({
  reportId,
}: {
  reportId: string;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<
    "dismiss" | "hide_vacancy" | "delete_vacancy"
  >("dismiss");
  const [error, setError] = useState("");

  function openDialog(nextAction: typeof action) {
    setAction(nextAction);
    setError("");
    setOpen(true);
  }

  async function submit(formData: FormData) {
    setError("");
    const note = String(formData.get("note") ?? "");
    const password = String(formData.get("password") ?? "");
    const result = await actOnReport({
      reportId,
      action,
      note,
      password: action === "dismiss" ? undefined : password,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
  }

  return (
    <>
      <div className="report-actions">
        <button type="button" onClick={() => openDialog("dismiss")}>
          Dismiss
        </button>
        <button type="button" onClick={() => openDialog("hide_vacancy")}>
          Hide vacancy
        </button>
        <button
          type="button"
          className="danger-button"
          onClick={() => openDialog("delete_vacancy")}
        >
          Delete vacancy
        </button>
      </div>
      {open && (
        <dialog open aria-label="Resolve report">
          <form action={submit}>
            <h2>
              {action === "dismiss"
                ? "Dismiss report"
                : action === "hide_vacancy"
                  ? "Hide reported vacancy"
                  : "Delete reported vacancy"}
            </h2>
            <label>
              Resolution note
              <textarea name="note" required minLength={10} maxLength={1000} />
            </label>
            {action !== "dismiss" && (
              <label>
                Password confirmation
                <input name="password" type="password" required />
              </label>
            )}
            {error && (
              <p role="alert" className="admin-error">
                {error}
              </p>
            )}
            <div className="report-dialog-actions">
              <button type="button" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                type="submit"
                className={action === "delete_vacancy" ? "danger-button" : ""}
              >
                Confirm
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
