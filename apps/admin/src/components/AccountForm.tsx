"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  changeAdminPassword,
  resetAdminTotp,
  signOutAllAdminSessions,
} from "@/lib/account-actions";

export function AccountForm({
  recoveryCodesCount,
}: {
  recoveryCodesCount: number;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [totp, setTotp] = useState<{
    qrDataUrl: string;
    manualKey: string;
    recoveryCodes: string[];
  } | null>(null);

  async function changePassword(formData: FormData) {
    setError("");
    const result = await changeAdminPassword({
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/login");
  }

  async function resetTotp(formData: FormData) {
    setError("");
    const result = await resetAdminTotp({
      password: String(formData.get("password") ?? ""),
      code: String(formData.get("code") ?? ""),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTotp({
      qrDataUrl: result.qrDataUrl,
      manualKey: result.manualKey,
      recoveryCodes: result.recoveryCodes,
    });
  }

  async function signOutAll() {
    setError("");
    await signOutAllAdminSessions();
  }

  return (
    <div className="account-grid">
      <form action={changePassword} className="admin-card account-form">
        <h2>Change password</h2>
        <label>
          Current password
          <input name="currentPassword" type="password" required />
        </label>
        <label>
          New password
          <input name="newPassword" type="password" minLength={12} required />
        </label>
        <button type="submit">Change password</button>
      </form>

      <form action={resetTotp} className="admin-card account-form">
        <h2>Reset TOTP</h2>
        <p className="admin-muted">
          Recovery codes: {recoveryCodesCount}
        </p>
        <label>
          Password
          <input name="password" type="password" required />
        </label>
        <label>
          Current six-digit code
          <input name="code" inputMode="numeric" pattern="[0-9]{6}" required />
        </label>
        <button type="submit">Reset authenticator</button>
      </form>

      {totp && (
        <article className="admin-card account-form">
          <h2>New authenticator setup</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={totp.qrDataUrl} alt="Authenticator QR code" />
          <p>Manual key: <code>{totp.manualKey}</code></p>
          <h3>Recovery codes</h3>
          <ul>
            {totp.recoveryCodes.map((code) => (
              <li key={code}><code>{code}</code></li>
            ))}
          </ul>
        </article>
      )}

      <article className="admin-card account-form">
        <h2>Sessions</h2>
        <form action={signOutAll}>
          <button type="submit" className="danger-button">
            Sign out all sessions
          </button>
        </form>
      </article>

      {error && <p role="alert" className="admin-error">{error}</p>}
    </div>
  );
}
