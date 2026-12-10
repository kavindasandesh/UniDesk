"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";

export type AuthMode = "login" | "signup";

export interface AuthSplitLayoutProps {
  children: ReactNode;
  forcedMode?: AuthMode;
}

const MODE_COPY: Record<
  AuthMode,
  {
    formHeading: string;
    formSubheading: string;
    welcomeTitle: string;
    welcomeBody: string;
    switchHref: string;
    switchLabel: string;
  }
> = {
  login: {
    formHeading: "Log in to UniDesk",
    formSubheading: "Enter your university ID or email address to continue.",
    welcomeTitle: "Hello, Student!",
    welcomeBody:
      "Register with your university ID and email to browse internships and track every deadline.",
    switchHref: "/signup",
    switchLabel: "Sign up",
  },
  signup: {
    formHeading: "Create your account",
    formSubheading: "Free for university and institute students in Sri Lanka.",
    welcomeTitle: "Welcome Back!",
    welcomeBody:
      "Already have a UniDesk account? Log in with your university ID or email to open your desk.",
    switchHref: "/login",
    switchLabel: "Log in",
  },
};

export function AuthSplitLayout({
  children,
  forcedMode,
}: AuthSplitLayoutProps) {
  const pathname = usePathname();
  const activeMode: AuthMode | null =
    forcedMode ??
    (pathname === "/login"
      ? "login"
      : pathname === "/signup"
        ? "signup"
        : null);

  const prevModeRef = useRef<AuthMode | null>(activeMode);
  const welcomePanelRef = useRef<HTMLElement | null>(null);
  const formPanelRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!activeMode) {
      prevModeRef.current = null;
      return;
    }

    const prevMode = prevModeRef.current;
    prevModeRef.current = activeMode;

    if (!prevMode || prevMode === activeMode) {
      return;
    }

    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const welcomeEl = welcomePanelRef.current;
    const formEl = formPanelRef.current;
    if (
      !welcomeEl ||
      !formEl ||
      typeof welcomeEl.animate !== "function" ||
      typeof formEl.animate !== "function"
    ) {
      return;
    }

    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    const toSignUp = activeMode === "signup";

    if (isDesktop) {
      welcomeEl.animate(
        [
          {
            transform: toSignUp ? "translateX(100%)" : "translateX(-100%)",
            borderRadius: toSignUp
              ? "104px 12px 12px 104px"
              : "12px 104px 104px 12px",
          },
          {
            transform: "translateX(0%)",
            borderRadius: toSignUp
              ? "12px 104px 104px 12px"
              : "104px 12px 12px 104px",
          },
        ],
        {
          duration: 250,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );

      formEl.animate(
        [
          {
            transform: toSignUp ? "translateX(-100%)" : "translateX(100%)",
            opacity: 0.25,
          },
          {
            transform: "translateX(0%)",
            opacity: 1,
          },
        ],
        {
          duration: 250,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    } else {
      welcomeEl.animate(
        [
          {
            transform: toSignUp ? "translateY(24px)" : "translateY(-24px)",
            opacity: 0.4,
          },
          { transform: "translateY(0)", opacity: 1 },
        ],
        {
          duration: 220,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );

      formEl.animate(
        [
          {
            transform: toSignUp ? "translateY(-20px)" : "translateY(20px)",
            opacity: 0.35,
          },
          { transform: "translateY(0)", opacity: 1 },
        ],
        {
          duration: 220,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }
  }, [activeMode]);

  // Pass through routes like /forgot-password untouched.
  if (!activeMode) {
    return <>{children}</>;
  }

  const copy = MODE_COPY[activeMode];
  const isSignUp = activeMode === "signup";

  const welcomePanel = (
    <aside
      ref={welcomePanelRef}
      aria-label={isSignUp ? "Switch to log in" : "Switch to sign up"}
      data-panel="welcome"
      data-side={isSignUp ? "left" : "right"}
      className={`relative z-10 flex flex-col items-center justify-center gap-4 bg-[var(--surface-2)] px-6 py-8 text-center sm:px-10 lg:py-12 ${
        isSignUp
          ? "max-lg:rounded-b-[36px] max-lg:border-b-2 max-lg:border-[var(--accent)] lg:rounded-r-[104px] lg:border-r-2 lg:border-[var(--accent)] lg:shadow-[10px_0_30px_-14px_rgba(184,240,30,0.3)]"
          : "max-lg:rounded-t-[36px] max-lg:border-t-2 max-lg:border-[var(--accent)] lg:rounded-l-[104px] lg:border-l-2 lg:border-[var(--accent)] lg:shadow-[-10px_0_30px_-14px_rgba(184,240,30,0.3)]"
      }`}
    >
      <h2 className="text-[24px] font-bold leading-tight tracking-tight text-[var(--text)] sm:text-[32px]">
        {copy.welcomeTitle}
      </h2>
      <p className="max-w-[30ch] text-[16px] leading-relaxed text-[var(--text-muted)]">
        {copy.welcomeBody}
      </p>
      <Link
        href={copy.switchHref}
        className="mt-2 inline-flex min-h-[44px] min-w-[148px] items-center justify-center rounded-[8px] border border-[var(--accent)] bg-[var(--surface)] px-7 py-2.5 text-[16px] font-semibold text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[var(--accent)] hover:text-[var(--on-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
      >
        {copy.switchLabel}
      </Link>
    </aside>
  );

  const formPanel = (
    <main
      ref={formPanelRef}
      data-panel="form"
      data-side={isSignUp ? "right" : "left"}
      className="flex flex-col justify-center bg-[var(--surface)] px-6 py-8 sm:px-10 lg:py-10"
    >
      <div className="mx-auto flex w-full max-w-[380px] flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo variant="lockup" size="md" href="/" />
          <div className="flex flex-col gap-1">
            <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
              {copy.formHeading}
            </h1>
            <p className="text-[14px] leading-snug text-[var(--text-muted)]">
              {copy.formSubheading}
            </p>
          </div>
        </div>

        {children}
      </div>
    </main>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-6 text-[var(--text)] sm:px-6 sm:py-10">
      <div
        data-auth-mode={activeMode}
        className="auth-panel-enter grid w-full max-w-[920px] grid-cols-1 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] lg:min-h-[580px] lg:grid-cols-2"
      >
        {isSignUp ? (
          <>
            {welcomePanel}
            {formPanel}
          </>
        ) : (
          <>
            {formPanel}
            {welcomePanel}
          </>
        )}
      </div>
    </div>
  );
}
