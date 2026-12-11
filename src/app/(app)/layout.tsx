import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app/AppShell";
import { CareerStateProvider } from "@/components/app/CareerStateProvider";

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <CareerStateProvider>
      <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
        <AppShell>{children}</AppShell>
      </Suspense>
    </CareerStateProvider>
  );
}
