import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@unidesk/ui/Logo";
import { Card } from "@unidesk/ui/Card";

export const metadata: Metadata = {
  title: "About UniDesk — Sri Lankan Student Workspace",
  description:
    "Learn about UniDesk, the all-in-one workspace built for Sri Lankan university students.",
  openGraph: {
    title: "About UniDesk — Sri Lankan Student Workspace",
    description:
      "Learn about UniDesk, the all-in-one workspace built for Sri Lankan university students.",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-4 text-[14px] font-semibold text-[var(--on-accent-fill)] no-underline"
          >
            Open Dashboard
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
        <h1 className="text-[32px] font-semibold tracking-tight">About UniDesk</h1>
        <Card className="prose-measure space-y-4 text-[15px] text-[var(--text-muted)]">
          <p>
            UniDesk is an all-in-one workspace built for university and institute students in Sri Lanka — bringing together Career Hub, project collaboration, campus events, resource sharing, GPA calculation, browser-side PDF tools, and live chess in one place.
          </p>
          <p>
            Browse the{" "}
            <Link href="/universities" className="text-[var(--accent)] underline">
              Sri Lankan Universities Directory
            </Link>{" "}
            or review our{" "}
            <Link href="/privacy" className="text-[var(--accent)] underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" className="text-[var(--accent)] underline">
              Terms of Service
            </Link>
            .
          </p>
        </Card>
      </main>
    </div>
  );
}
