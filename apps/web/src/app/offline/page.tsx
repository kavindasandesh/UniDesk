"use client";

import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { Logo } from "@unidesk/ui/Logo";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-12 text-[var(--text)]">
      <Card className="w-full max-w-md space-y-6 p-6 text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="space-y-2">
          <h1 className="text-[24px] font-bold text-[var(--text)]">
            You&apos;re offline
          </h1>
          <p className="text-[16px] text-[var(--text-muted)]">
            UniDesk couldn&apos;t reach the network. Check your internet connection and try again.
          </p>
        </div>
        <div className="flex justify-center">
          <Button
            type="button"
            onClick={() => {
              window.location.reload();
            }}
          >
            Retry
          </Button>
        </div>
      </Card>
    </main>
  );
}
