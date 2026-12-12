"use client";

import { useState } from "react";
import { actOnAdmin, inviteAdmin } from "@/lib/admin-actions";

export interface AdminManagerRecord {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "super_admin";
}

export function AdminManager({ admins }: { admins: AdminManagerRecord[] }) {
  const [error, setError] = useState("");

  async function invite(formData: FormData) {
    setError("");
    const result = await inviteAdmin({
      email: String(formData.get("email") ?? ""),
      role: String(formData.get("role")) as "admin" | "super_admin",
    });
    if (!result.ok) setError(result.error);
  }

  async function act(
    userId: string,
    action: "revoke" | "remove" | "role_change",
    password: string,
    reason: string,
    role?: "admin" | "super_admin",
  ) {
    setError("");
    const result = await actOnAdmin({
      userId,
      action,
      password,
      reason,
      role,
    });
    if (!result.ok) setError(result.error);
  }

  return (
    <div className="admin-manager">
      {error && <p role="alert" className="admin-error">{error}</p>}
      <form action={invite} className="admin-invite-form">
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Role
          <select name="role">
            <option value="admin">Admin</option>
            <option value="super_admin">Super admin</option>
          </select>
        </label>
        <button type="submit">Send invite</button>
      </form>
      <div className="admin-card-grid">
        {admins.map((admin) => (
          <article key={admin.id} className="admin-card">
            <h2>{admin.fullName}</h2>
            <p>{admin.email}</p>
            <span className="status-pill">{admin.role}</span>
            <AdminActions
              admin={admin}
              onAct={act}
            />
          </article>
        ))}
      </div>
    </div>
  );
}

function AdminActions({
  admin,
  onAct,
}: {
  admin: AdminManagerRecord;
  onAct: (
    userId: string,
    action: "revoke" | "remove" | "role_change",
    password: string,
    reason: string,
    role?: "admin" | "super_admin",
  ) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<"revoke" | "remove" | "role_change">("revoke");

  async function submit(formData: FormData) {
    await onAct(
      admin.id,
      action,
      String(formData.get("password") ?? ""),
      String(formData.get("reason") ?? ""),
      action === "role_change"
        ? String(formData.get("role")) as "admin" | "super_admin"
        : undefined,
    );
  }

  function openDialog(nextAction: typeof action) {
    setAction(nextAction);
    setOpen(true);
  }

  return (
    <>
      <div className="table-actions">
        <button type="button" onClick={() => openDialog("revoke")}>Revoke sessions</button>
        <button type="button" onClick={() => openDialog("role_change")}>Change role</button>
        <button type="button" className="danger-button" onClick={() => openDialog("remove")}>Remove admin</button>
      </div>
      {open && (
        <dialog open aria-label="Confirm super-admin action">
          <form action={submit}>
            <h2>Confirm action</h2>
            {action === "role_change" && (
              <label>
                Role
                <select name="role" defaultValue={admin.role}>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super admin</option>
                </select>
              </label>
            )}
            <label>
              Reason
              <textarea name="reason" required minLength={10} maxLength={500} />
            </label>
            <label>
              Password confirmation
              <input name="password" type="password" required />
            </label>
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
