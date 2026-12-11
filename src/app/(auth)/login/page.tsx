import type { Metadata } from "next";
import Link from "next/link";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Log in",
  description:
    "Log in to UniDesk using your university registration ID or email address.",
};

export default function LoginPage() {
  return (
    <AuthSplitLayout
      heading="Log in to UniDesk"
      subheading="Enter your university ID or email address to continue."
      footer={
        <p className="flex flex-wrap items-center justify-center gap-1">
          <span>New to UniDesk?</span>
          <Link
            href="/signup"
            className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-[8px] px-2 font-semibold text-[var(--text)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <LoginForm />
    </AuthSplitLayout>
  );
}
