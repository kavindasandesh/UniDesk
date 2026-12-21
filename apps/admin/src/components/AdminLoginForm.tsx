"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Logo } from "@unidesk/ui/Logo";
import {
  beginAdminLogin,
  confirmAdminTotp,
} from "@/lib/actions";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"password" | "totp" | "setup">("password");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualKey, setManualKey] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  async function submitPassword(formData: FormData) {
    setError("");
    setSubmitting(true);
    try {
      const result = await beginAdminLogin(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.mode === "setup") {
        setQrDataUrl(result.qrDataUrl);
        setManualKey(result.manualKey);
        setMode("setup");
      } else {
        setMode("totp");
      }
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitTotp(formData: FormData) {
    setError("");
    setSubmitting(true);
    try {
      const result = await confirmAdminTotp(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if ("recoveryCodes" in result && result.recoveryCodes) {
        setRecoveryCodes(result.recoveryCodes);
        return;
      }
      router.push("/admin");
    } catch {
      setError("Unable to verify authenticator code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (recoveryCodes.length > 0) {
    return (
      <section className="admin-login-card">
        <div className="admin-login-brand">
          <Logo variant="lockup" size="md" href="/login" />
          <span className="admin-role-pill">Recovery</span>
        </div>
        <h1>Save Recovery Codes</h1>
        <p className="admin-muted">
          These single-use codes are shown once. Store them in a safe place.
        </p>
        <ul className="admin-recovery-list">
          {recoveryCodes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <button
          type="button"
          className="admin-btn-primary"
          onClick={() => router.push("/admin")}
        >
          Continue to Admin
        </button>
      </section>
    );
  }

  return (
    <section className="admin-login-card">
      <div className="admin-login-brand">
        <Logo variant="lockup" size="md" href="/login" />
        <span className="admin-role-pill">Admin</span>
      </div>

      {mode === "password" ? (
        <>
          <div className="admin-login-heading">
            <h1>Admin Sign In</h1>
            <p className="admin-muted">
              Enter your administrator email and password to continue.
            </p>
          </div>
          {searchParams.get("invited") === "1" && (
            <p role="status" className="admin-status-box">
              Invitation accepted. Sign in to set up your authenticator.
            </p>
          )}
          <form action={submitPassword} className="admin-login-form">
            <div className="admin-field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="admin@university.lk"
                required
                className="admin-input"
              />
            </div>
            <div className="admin-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                className="admin-input"
              />
            </div>
            <button type="submit" disabled={submitting} className="admin-btn-primary">
              {submitting ? "Signing in..." : "Continue"}
            </button>
          </form>
        </>
      ) : (
        <>
          <div className="admin-login-heading">
            <h1>
              {mode === "setup" ? "Set Up Authenticator" : "Authenticator Code"}
            </h1>
            <p className="admin-muted">
              {mode === "setup"
                ? "Scan this QR code with your authenticator app, then enter the 6-digit code."
                : "Enter the 6-digit code from your authenticator app or a recovery code."}
            </p>
          </div>
          {mode === "setup" && (
            <div className="admin-totp-setup">
              {qrDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="QR code for authenticator setup"
                  width={200}
                  height={200}
                  className="admin-qr-img"
                />
              )}
              <p className="admin-muted">
                Manual key: <code className="admin-mono-code">{manualKey}</code>
              </p>
            </div>
          )}
          <form action={submitTotp} className="admin-login-form">
            <div className="admin-field">
              <label htmlFor="code">
                {mode === "setup"
                  ? "Six-digit code"
                  : "Authenticator code or recovery code"}
              </label>
              <input
                id="code"
                name="code"
                inputMode={mode === "setup" ? "numeric" : "text"}
                autoCapitalize="characters"
                autoComplete="one-time-code"
                placeholder={mode === "setup" ? "123456" : "123456"}
                maxLength={8}
                required
                className="admin-input admin-mono-input"
              />
            </div>
            <button type="submit" disabled={submitting} className="admin-btn-primary">
              {submitting ? "Verifying..." : "Confirm"}
            </button>
          </form>
        </>
      )}

      {error && (
        <p role="alert" className="admin-alert">
          {error}
        </p>
      )}
    </section>
  );
}
