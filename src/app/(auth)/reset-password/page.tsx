import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Set New Password",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--text)]">
      <Card className="mx-auto flex w-full max-w-[440px] flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo variant="lockup" size="md" href="/" />
          <div className="flex flex-col gap-1">
            <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
              Set a new password
            </h1>
            <p className="text-[14px] text-[var(--text-muted)]">
              Choose a strong password
            </p>
          </div>
        </div>

        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="flex flex-col gap-4">
            <p role="alert" className="text-[14px] text-[var(--danger-text)]">
              This password reset link is missing a token.
            </p>
            <Link
              href="/forgot-password"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Request a new link
            </Link>
          </div>
        )}
      </Card>
    </main>
  );
}
