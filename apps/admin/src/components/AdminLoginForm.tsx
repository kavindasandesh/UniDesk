"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  beginAdminLogin,
  confirmAdminTotp,
} from "@/lib/actions";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"password" | "totp" | "setup">("password");
  const [error, setError] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [manualKey, setManualKey] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  async function submitPassword(formData: FormData) {
    setError("");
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
  }

  async function submitTotp(formData: FormData) {
    setError("");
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
  }

  if (recoveryCodes.length > 0) {
    return (
      <section style={{ width: "min(480px, 100%)" }}>
        <h1>Save recovery codes</h1>
        <p>These codes are shown once.</p>
        <ul>
          {recoveryCodes.map((code) => (
            <li key={code} style={{ fontFamily: "monospace" }}>
              {code}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => router.push("/admin")}>
          Continue
        </button>
      </section>
    );
  }

  return (
    <section
      style={{
        width: "min(420px, 100%)",
        padding: 24,
        borderRadius: 12,
        border: "1px solid var(--border)",
        background: "var(--surface)",
      }}
    >
      {mode === "password" ? (
        <>
          <h1 style={{ marginTop: 0 }}>Admin sign in</h1>
          {searchParams.get("invited") === "1" && (
            <p role="status">
              Invitation accepted. Sign in to set up your authenticator.
            </p>
          )}
          <form action={submitPassword}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              style={{ width: "100%", minHeight: 44, margin: "8px 0 16px" }}
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              style={{ width: "100%", minHeight: 44, margin: "8px 0 16px" }}
            />
            <button
              type="submit"
              style={{
                width: "100%",
                minHeight: 44,
                borderRadius: 8,
                border: 0,
                background: "var(--accent)",
                color: "var(--on-accent)",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Continue
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 style={{ marginTop: 0 }}>
            {mode === "setup" ? "Set up authenticator" : "Authenticator code"}
          </h1>
          {mode === "setup" && (
            <div>
              {qrDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrDataUrl}
                  alt="QR code for authenticator setup"
                  width={220}
                  height={220}
                />
              )}
              <p>
                Manual key: <code>{manualKey}</code>
              </p>
            </div>
          )}
          <form action={submitTotp}>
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
              maxLength={8}
              required
              style={{ width: "100%", minHeight: 44, margin: "8px 0 16px" }}
            />
            <button type="submit" style={{ width: "100%", minHeight: 44 }}>
              Confirm
            </button>
          </form>
        </>
      )}
      {error && (
        <p role="alert" style={{ color: "var(--danger-text)" }}>
          {error}
        </p>
      )}
    </section>
  );
}
