import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui/ComingSoon";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Password reset will be available in an upcoming step.",
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--text)]">
      <ComingSoon
        title="Password reset is coming soon"
        description="Hashed-token password reset emails are scheduled for Step 3b alongside backend authentication."
        backHref="/login"
        backLabel="Back to log in"
      />
    </main>
  );
}
