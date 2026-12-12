import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = {
  title: "Check Your Email",
  description: "Verify your email address to activate your UniDesk account.",
};

export default function CheckEmailPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--text)]">
      <Card className="mx-auto flex w-full max-w-[460px] flex-col gap-5 p-6 sm:p-8">
        <Logo variant="lockup" size="md" href="/" />

        <div className="flex flex-col gap-2">
          <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
            Check Your Email
          </h1>
          <p className="text-[16px] text-[var(--text-muted)]">
            We&apos;ve sent a verification link to your email address. Open the
            link in your inbox to activate your UniDesk account before logging
            in.
          </p>
          <p className="text-[14px] text-[var(--text-muted)]">
            Can&apos;t find it? Check your spam or junk folder. The link expires
            in 24 hours.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Go to Log In
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Back to Sign Up
          </Link>
        </div>
      </Card>
    </main>
  );
}
