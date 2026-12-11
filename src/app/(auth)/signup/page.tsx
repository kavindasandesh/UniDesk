import type { Metadata } from "next";
import Link from "next/link";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { SignUpForm } from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a free UniDesk student account with your university ID and email address.",
};

export default function SignUpPage() {
  return (
    <AuthSplitLayout
      heading="Create your account"
      subheading="Free for university and institute students in Sri Lanka."
      footer={
        <p className="flex flex-wrap items-center justify-center gap-1">
          <span>Already have an account?</span>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] min-w-[44px] items-center rounded-[8px] px-2 font-semibold text-[var(--text)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Log in
          </Link>
        </p>
      }
    >
      <SignUpForm />
    </AuthSplitLayout>
  );
}
