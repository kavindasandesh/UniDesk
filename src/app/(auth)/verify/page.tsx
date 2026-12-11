import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { createDrizzleAuthRepo } from "@/lib/auth/drizzle-repo";
import { verifyEmailTokenWithService } from "@/lib/auth/service";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Confirm your email address to activate your UniDesk account.",
};

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const result = await verifyEmailTokenWithService(token, {
    repo: createDrizzleAuthRepo(),
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--text)]">
      <Card className="mx-auto flex w-full max-w-[460px] flex-col gap-5 p-6 sm:p-8">
        <Logo variant="lockup" size="md" href="/" />

        {result.ok ? (
          <>
            <div className="flex flex-col gap-2">
              <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
                Email verified
              </h1>
              <p className="text-[16px] text-[var(--text-muted)]">
                Your UniDesk account is now active. You can log in with your
                university ID or email address.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Log in
            </Link>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
                Verification failed
              </h1>
              <p
                role="alert"
                className="text-[16px] text-[var(--danger-text)]"
              >
                {result.error}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Back to sign up
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Log in
              </Link>
            </div>
          </>
        )}
      </Card>
    </main>
  );
}
