import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create a free UniDesk student account with your university ID and email address.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
