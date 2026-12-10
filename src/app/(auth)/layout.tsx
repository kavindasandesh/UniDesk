import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AuthSplitLayout>{children}</AuthSplitLayout>;
}
