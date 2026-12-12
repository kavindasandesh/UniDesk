"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { acceptAdminInvite } from "@/lib/admin-actions";

export function InviteAcceptanceForm({
  token,
  email,
  role,
}: {
  token: string;
  email: string;
  role: "admin" | "super_admin";
}) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function submit(formData: FormData) {
    setError("");
    const result = await acceptAdminInvite(formData);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/login?invited=1");
    router.refresh();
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
      <h1>Accept admin invitation</h1>
      <p>{email}</p>
      <p>Role: {role === "super_admin" ? "Super admin" : "Admin"}</p>
      <form action={submit}>
        <input type="hidden" name="token" value={token} />
        <label htmlFor="fullName">Full name</label>
        <input
          id="fullName"
          name="fullName"
          autoComplete="name"
          minLength={2}
          maxLength={120}
          required
          style={{ width: "100%", minHeight: 44, margin: "8px 0 16px" }}
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={1024}
          required
          style={{ width: "100%", minHeight: 44, margin: "8px 0 16px" }}
        />
        <label htmlFor="confirmPassword">Confirm password</label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={1024}
          required
          style={{ width: "100%", minHeight: 44, margin: "8px 0 16px" }}
        />
        <button type="submit" style={{ width: "100%", minHeight: 44 }}>
          Accept invitation
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
