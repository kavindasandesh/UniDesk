import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@unidesk/ui/Logo";
import { Card } from "@unidesk/ui/Card";

export const metadata: Metadata = {
  title: "Privacy Policy — UniDesk",
  description:
    "How UniDesk collects, protects, and deletes student account data.",
  openGraph: {
    title: "Privacy Policy — UniDesk",
    description:
      "How UniDesk collects, protects, and deletes student account data.",
    type: "website",
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />
          <Link href="/login" className="text-[14px] font-medium text-[var(--accent)] underline">
            Log In
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        <h1 className="text-[32px] font-semibold tracking-tight">Privacy Policy</h1>
        <Card className="prose-measure space-y-4 text-[15px] text-[var(--text-muted)]">
          <p>
            UniDesk collects only the account and profile details you provide (name, university ID, email address, institution, faculty, and academic year) to power student workspace features.
          </p>
          <p>
            Document Studio PDF tools run entirely in your browser — files you merge, split, rotate, or convert are never uploaded to our servers.
          </p>
          <p>
            Passwords are hashed with Argon2id and never stored in plaintext. Session cookies are HttpOnly and protected with CSRF and strict security headers.
          </p>
        </Card>
      </main>
    </div>
  );
}
