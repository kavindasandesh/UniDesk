"use client";

import { useState } from "react";
import { actOnUser } from "@/lib/user-actions";

export function UserActions({
  userId,
  locked,
}: {
  userId: string;
  locked: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<"suspend" | "unsuspend" | "unlock">(
    locked ? "unsuspend" : "suspend",
  );
  const [error, setError] = useState("");

  async function submit(formData: FormData) {
    setError("");
    const result = await actOnUser({
      userId,
      action,
      reason: String(formData.get("reason") ?? ""),
      password: String(formData.get("password") ?? "") || undefined,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOpen(false);
  }

  async function sendReset() {
    setError("");
    const result = await actOnUser({
      userId,
      action: "reset_password",
      reason: "Password reset link issued",
    });
    if (!result.ok) setError(result.error);
  }

  return (
    <>
      <div className="table-actions">
        {locked ? (
          <button type="button" onClick={() => {
            setAction("unsuspend");
            setOpen(true);
          }}>
            Unsuspend
          </button>
        ) : (
          <button type="button" className="danger-button" onClick={() => {
            setAction("suspend");
            setOpen(true);
          }}>
            Suspend
          </button>
        )}
        <button type="button" onClick={() => {
          setAction("unlock");
          setOpen(true);
        }}>
          Unlock
        </button>
        <button type="button" onClick={() => void sendReset()}>
          Reset link
        </button>
      </div>
      {error && <p role="alert" className="admin-error">{error}</p>}
      {open && (
        <dialog open aria-label="Confirm user action">
          <form action={submit}>
            <h2>{action === "suspend" ? "Suspend user" : action === "unsuspend" ? "Unsuspend user" : "Unlock user"}</h2>
            <label>
              Reason
              <textarea name="reason" required minLength={10} maxLength={500} />
            </label>
            {action === "suspend" && (
              <label>
                Password confirmation
                <input name="password" type="password" required />
              </label>
            )}
            <div className="table-actions">
              <button type="button" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit">Confirm</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
