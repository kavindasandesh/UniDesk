import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a password reset link for your UniDesk account.",
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--text)]">
      <Card className="mx-auto flex w-full max-w-[440px] flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo variant="lockup" size="md" href="/" />
          <div className="flex flex-col gap-1">
            <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
              Reset Your Password
            </h1>
            <p className="text-[14px] text-[var(--text-muted)]">
              Enter your registered email address to receive a reset link.
            </p>
          </div>
        </div>

        <ForgotPasswordForm />
      </Card>
    </main>
  );
}
