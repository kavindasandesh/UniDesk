import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Log In",
  description:
    "Log in to UniDesk using your university registration ID or email address.",
};

export default function LoginPage() {
  return <LoginForm />;
}
