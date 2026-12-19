import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@unidesk/ui/Logo";
import { Card } from "@unidesk/ui/Card";

export const metadata: Metadata = {
  title: "Terms of Service — UniDesk",
  description:
    "Terms and acceptable use guidelines for using UniDesk.",
  openGraph: {
    title: "Terms of Service — UniDesk",
    description:
      "Terms and acceptable use guidelines for using UniDesk.",
    type: "website",
  },
};

export default function TermsPage() {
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
        <h1 className="text-[32px] font-semibold tracking-tight">Terms of Service</h1>
        <Card className="prose-measure space-y-4 text-[15px] text-[var(--text-muted)]">
          <p>
            UniDesk is provided for university and institute students, lecturers, and mentors. You agree to use accurate account information and respect campus community guidelines when posting events, resources, or news.
          </p>
          <p>
            Moderators and administrators may hide or remove content that violates academic integrity, safety, or local laws.
          </p>
        </Card>
      </main>
    </div>
  );
}
