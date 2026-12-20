"use client";

import { useEffect, useState } from "react";
import { Button } from "@unidesk/ui/Button";

const VISITED_KEY = "unidesk_pwa_visited";
const DISMISSED_KEY = "unidesk_pwa_dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in unsupported environments
      });
    }

    const hasVisitedBefore = window.localStorage.getItem(VISITED_KEY) === "1";
    const isDismissed = window.localStorage.getItem(DISMISSED_KEY) === "1";
    window.localStorage.setItem(VISITED_KEY, "1");

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      if (!hasVisitedBefore || isDismissed) return;
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (!visible || !deferredPrompt) {
    return null;
  }

  return (
    <aside
      aria-label="Install UniDesk app"
      className="fixed bottom-20 right-4 z-40 flex max-w-sm items-center gap-3 rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4 shadow-xl lg:bottom-6"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[var(--text)]">Install UniDesk</p>
        <p className="text-[13px] text-[var(--text-muted)]">
          Add UniDesk to your device for quick access and an offline fallback.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          onClick={async () => {
            await deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            setVisible(false);
            setDeferredPrompt(null);
          }}
        >
          Install
        </Button>
        <button
          type="button"
          aria-label="Dismiss install prompt"
          onClick={() => {
            window.localStorage.setItem(DISMISSED_KEY, "1");
            setVisible(false);
          }}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    </aside>
  );
}
