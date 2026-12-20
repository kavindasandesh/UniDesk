"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import {
  changeStudentPasswordAction,
  deleteStudentAccountAction,
} from "@/lib/account/actions";
import { deleteAllSavedLinksAction } from "@/lib/links/actions";
import { useCareerState } from "@/components/app/CareerStateProvider";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";

export interface AccountWorkspaceProps {
  studentName: string;
  studentId: string;
  email: string;
  university?: string | null;
  faculty?: string | null;
  academicYear?: string | null;
}

const INPUT_CLASS =
  "mt-1.5 w-full min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2 text-[16px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]";

export function AccountWorkspace({
  studentName,
  studentId,
  email,
  university,
  faculty,
  academicYear,
}: AccountWorkspaceProps) {
  const router = useRouter();
  const { reopenProfileSetup } = useCareerState();
  const { toast } = useWorkspaceUx();
  const [confirmClearLinks, setConfirmClearLinks] = useState(false);
  const [clearingLinks, setClearingLinks] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwPending, setPwPending] = useState(false);

  const currentPwRef = useRef<HTMLInputElement>(null);
  const newPwRef = useRef<HTMLInputElement>(null);
  const confirmNewPwRef = useRef<HTMLInputElement>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePending, setDeletePending] = useState(false);

  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const deletePasswordRef = useRef<HTMLInputElement>(null);
  const deleteConfirmRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!deleteDialogOpen) return;
    deletePasswordRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setDeleteDialogOpen(false);
        deleteTriggerRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteDialogOpen]);

  function closeDeleteDialog() {
    setDeleteDialogOpen(false);
    setDeleteError(null);
    setDeletePassword("");
    setDeleteConfirmText("");
    deleteTriggerRef.current?.focus();
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError("Current password is required.");
      currentPwRef.current?.focus();
      return;
    }
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      newPwRef.current?.focus();
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError("New passwords do not match.");
      confirmNewPwRef.current?.focus();
      return;
    }

    setPwPending(true);
    try {
      const result = await changeStudentPasswordAction({
        currentPassword,
        newPassword,
      });
      if (!result.ok) {
        setPwError(result.error);
        currentPwRef.current?.focus();
        return;
      }
      setPwSuccess("Your password has been updated.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch {
      setPwError("Unable to update password right now.");
    } finally {
      setPwPending(false);
    }
  }

  async function handleDeleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError(null);

    if (!deletePassword) {
      setDeleteError("Enter your current password to confirm deletion.");
      deletePasswordRef.current?.focus();
      return;
    }
    if (deleteConfirmText.trim() !== "DELETE") {
      setDeleteError("Type DELETE in all caps to confirm.");
      deleteConfirmRef.current?.focus();
      return;
    }

    setDeletePending(true);
    try {
      const result = await deleteStudentAccountAction({
        password: deletePassword,
        confirmation: deleteConfirmText.trim(),
      });
      if (result && !result.ok) {
        setDeleteError(result.error);
        deletePasswordRef.current?.focus();
      }
    } catch {
      // signOut redirects by throwing NEXT_REDIRECT on success
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-[28px] font-bold tracking-tight text-[var(--text)] sm:text-[32px]">
          Account &amp; Security
        </h1>
        <p className="max-w-[70ch] text-[16px] text-[var(--text-muted)]">
          Manage your university profile, password, and account deletion settings.
        </p>
      </header>

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Profile Details
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Update your university, faculty, or academic year at any time.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              reopenProfileSetup();
              router.push("/dashboard");
            }}
          >
            Edit Profile
          </Button>
        </div>

        <dl className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">Full Name</dt>
            <dd className="mt-1 text-[15px] font-medium text-[var(--text)]">{studentName}</dd>
          </div>
          <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">University ID</dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">{studentId}</dd>
          </div>
          <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">Email</dt>
            <dd className="mt-1 truncate text-[15px] text-[var(--text)]">{email}</dd>
          </div>
          <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">University</dt>
            <dd className="mt-1 text-[14px] text-[var(--text)]">{university || "Not set"}</dd>
          </div>
          <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">Faculty / School</dt>
            <dd className="mt-1 text-[14px] text-[var(--text)]">{faculty || "Not set"}</dd>
          </div>
          <div className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">Academic Year</dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">{academicYear || "Not set"}</dd>
          </div>
        </dl>
      </Card>

      <Card className="space-y-4 p-6">
        <div className="space-y-1">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Change Password
          </h2>
          <p className="text-[14px] text-[var(--text-muted)]">
            Use a strong password of at least 8 characters.
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="max-w-lg space-y-4" noValidate>
          <div>
            <label htmlFor="current-password" className="block text-[14px] font-medium text-[var(--text)]">
              Current password
            </label>
            <input
              ref={currentPwRef}
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label htmlFor="new-password" className="block text-[14px] font-medium text-[var(--text)]">
              New password
            </label>
            <input
              ref={newPwRef}
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={INPUT_CLASS}
              required
            />
          </div>
          <div>
            <label htmlFor="confirm-new-password" className="block text-[14px] font-medium text-[var(--text)]">
              Confirm new password
            </label>
            <input
              ref={confirmNewPwRef}
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className={INPUT_CLASS}
              required
            />
          </div>

          {pwError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-[var(--danger)] bg-[var(--danger)]/10 p-3 text-[14px] text-[var(--danger-text)]"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-0.5 h-4 w-4 shrink-0">
                <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
                <path d="M10 6.5v4M10 13.5h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span>{pwError}</span>
            </div>
          )}

          {pwSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3 text-[14px] text-[var(--accent)]"
            >
              <span>{pwSuccess}</span>
            </div>
          )}

          <Button type="submit" disabled={pwPending}>
            {pwPending ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </Card>

      <Card className="space-y-4 p-6">
        <div className="space-y-1">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Your Data &amp; Saved Links
          </h2>
          <p className="text-[14px] text-[var(--text-muted)]">
            Export a JSON copy of your profile metadata or clear your saved study links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const payload = {
                exportedAt: new Date().toISOString(),
                studentName,
                studentId,
                email,
                university: university ?? null,
                faculty: faculty ?? null,
                academicYear: academicYear ?? null,
              };
              const blob = new Blob([JSON.stringify(payload, null, 2)], {
                type: "application/json",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "unidesk-my-data.json";
              a.click();
              URL.revokeObjectURL(url);
              toast("Exported unidesk-my-data.json", "info");
            }}
          >
            Export My Data (JSON)
          </Button>

          {!confirmClearLinks ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmClearLinks(true)}
            >
              Delete All Saved Links
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                disabled={clearingLinks}
                onClick={async () => {
                  setClearingLinks(true);
                  const res = await deleteAllSavedLinksAction();
                  setClearingLinks(false);
                  setConfirmClearLinks(false);
                  if (res.ok) {
                    toast("All saved links deleted.", "info");
                    router.refresh();
                  } else {
                    toast(res.error, "error");
                  }
                }}
                className="border border-[var(--danger)] bg-[var(--danger)] text-[var(--text)] hover:opacity-90"
              >
                {clearingLinks ? "Deleting..." : "Confirm Delete Saved Links"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirmClearLinks(false)}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card className="space-y-4 border-[var(--danger)]/50 p-6">
        <div className="space-y-1">
          <h2 className="text-[18px] font-semibold text-[var(--danger-text)]">
            Delete Account
          </h2>
          <p className="max-w-[70ch] text-[14px] text-[var(--text-muted)]">
            Deleting your account permanently removes your personal profile, saved vacancies,
            application tracker entries, active sessions, and verification tokens. Records
            required by law or financial/audit compliance (such as anonymized audit trails) are
            retained only as legally required.
          </p>
        </div>

        <div>
          <Button
            ref={deleteTriggerRef}
            type="button"
            variant="secondary"
            onClick={() => setDeleteDialogOpen(true)}
            className="border-[var(--danger)] bg-[var(--danger-bg)] text-[var(--danger-text)] hover:bg-[var(--danger)] hover:text-white"
          >
            Delete Account
          </Button>
        </div>
      </Card>

      {deleteDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-dialog-title"
        >
          <div className="w-full max-w-md rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="delete-account-dialog-title"
                  className="text-[20px] font-bold text-[var(--text)]"
                >
                  Confirm Account Deletion
                </h2>
                <p className="mt-1 text-[14px] text-[var(--text-muted)]">
                  This action cannot be undone. You will be signed out immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={closeDeleteDialog}
                aria-label="Close delete account dialog"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <form onSubmit={handleDeleteAccount} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="delete-account-password" className="block text-[14px] font-medium text-[var(--text)]">
                  Current password
                </label>
                <input
                  ref={deletePasswordRef}
                  id="delete-account-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className={INPUT_CLASS}
                  required
                />
              </div>
              <div>
                <label htmlFor="delete-account-confirm" className="block text-[14px] font-medium text-[var(--text)]">
                  Type DELETE to confirm
                </label>
                <input
                  ref={deleteConfirmRef}
                  id="delete-account-confirm"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className={INPUT_CLASS}
                  required
                />
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-[8px] border border-[var(--danger)] bg-[var(--danger)]/10 p-3 text-[14px] text-[var(--danger-text)]"
                >
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={closeDeleteDialog}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={deletePending}
                  className="border border-[var(--danger)] bg-[var(--danger)] text-[var(--text)] hover:opacity-90"
                >
                  {deletePending ? "Deleting..." : "Permanently Delete"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
