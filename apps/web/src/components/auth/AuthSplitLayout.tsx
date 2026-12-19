"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@unidesk/ui/Logo";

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
    formHeading: "Log In",
    formSubheading: "",
    welcomeTitle: "Ready To Level Up?",
    welcomeBody:
      "Start Your Next Chapter & Discover New Opportunities",
    switchHref: "/signup",
    switchLabel: "Sign Up",
  },
  signup: {
    formHeading: "Create Your Account",
    formSubheading: "",
    welcomeTitle: "Welcome Back!",
    welcomeBody:
      "Already Have a UniDesk Account? Log In",
    switchHref: "/login",
    switchLabel: "Log In",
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
  const tileBgRef = useRef<HTMLDivElement | null>(null);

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
    const tileBgEl = tileBgRef.current;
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
              ? "144px 0px 0px 144px"
              : "0px 144px 144px 0px",
          },
          {
            transform: "translateX(0%)",
            borderRadius: toSignUp
              ? "0px 144px 144px 0px"
              : "144px 0px 0px 144px",
          },
        ],
        {
          duration: 250,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );

      if (tileBgEl && typeof tileBgEl.animate === "function") {
        tileBgEl.animate(
          [
            {
              transform: toSignUp ? "translateX(85%)" : "translateX(-85%)",
              opacity: 0.35,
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
      }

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
      className={`acrylic-panel relative z-20 flex flex-col items-center justify-center gap-5 overflow-hidden px-6 py-10 text-center sm:px-12 lg:min-h-screen lg:py-16 ${
        isSignUp
          ? "max-lg:rounded-b-[40px] max-lg:border-b-2 max-lg:border-[var(--accent)] lg:rounded-r-[144px] lg:border-r-2 lg:border-[var(--accent)] lg:shadow-[18px_0_48px_-18px_rgba(184,240,30,0.28)]"
          : "max-lg:rounded-t-[40px] max-lg:border-t-2 max-lg:border-[var(--accent)] lg:rounded-l-[144px] lg:border-l-2 lg:border-[var(--accent)] lg:shadow-[-18px_0_48px_-18px_rgba(184,240,30,0.28)]"
      }`}
    >
      <div
        aria-hidden="true"
        className="acrylic-noise pointer-events-none absolute inset-0"
      />

      {/* Localized readability scrim behind copy so WCAG AA/AAA contrast holds over bright portrait highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[460px] max-w-full rounded-full bg-[radial-gradient(closest-side,rgba(15,16,20,0.0)_0%,rgba(15,16,20,0.0)_64%,transparent_100%)]"
      />

      <span className="relative inline-flex items-center rounded-[999px] border border-[rgba(242,242,240,0.0)] bg-[rgba(15,16,20,0.0)] px-3.5 py-1 font-mono text-[12px] font-medium text-[var(--text-muted)] backdrop-blur-md">
        UniDesk · Sri Lanka
      </span>

      <h2 className="relative text-[32px] font-bold leading-tight tracking-tight text-[var(--text)] drop-shadow-[0_2px_12px_rgba(15,16,20,0.75)] sm:text-[40px]">
        {copy.welcomeTitle}
      </h2>

      <p className="relative max-w-[32ch] text-[16px] leading-relaxed text-[var(--text-muted)] drop-shadow-[0_1px_8px_rgba(15,16,20,0.85)]">
        {copy.welcomeBody}
      </p>

      <Link
        href={copy.switchHref}
        className="relative mt-2 inline-flex min-h-[44px] min-w-[164px] items-center justify-center rounded-[8px] border border-[var(--accent)] bg-[rgba(15,16,20,0.8)] px-8 py-2.5 text-[16px] font-semibold text-[var(--text)] no-underline backdrop-blur-md transition-colors duration-150 hover:bg-[var(--accent)] hover:text-[var(--on-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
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
      className="relative z-10 flex flex-col items-center justify-center px-4 py-6 sm:px-8 lg:min-h-screen lg:px-10 lg:py-6"
    >
      <div
        className={`acrylic-card relative flex w-full flex-col gap-5 overflow-hidden rounded-[12px] border border-[rgba(242,242,240,0.09)] p-6 sm:p-7 ${
          isSignUp ? "max-w-[540px]" : "max-w-[440px]"
        }`}
      >
        <div
          aria-hidden="true"
          className="acrylic-noise pointer-events-none absolute inset-0"
        />

        <div className="relative flex flex-col items-center gap-3 text-center">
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

        <div className="relative">{children}</div>
      </div>
    </main>
  );

  return (
    <div
      data-auth-mode={activeMode}
      className="auth-panel-enter relative grid min-h-screen w-full grid-cols-1 overflow-x-clip bg-[var(--bg)] text-[var(--text)] lg:grid-cols-2"
    >
      {/* Unified backdrop: existing architectural grid on the form side + isometric artwork behind the acrylic tile side */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="acrylic-grid-backdrop absolute inset-0" />

        {/* Half-canvas atmospheric glow positioned behind the curved acrylic welcome tile and feathered into --bg */}
        <div
          ref={tileBgRef}
          className={`absolute inset-x-0 bg-[var(--bg)] lg:inset-y-0 lg:w-[55%] ${
            isSignUp
              ? "auth-tile-bg-left top-0 h-[44%] lg:right-auto lg:left-0 lg:h-full"
              : "auth-tile-bg-right bottom-0 h-[46%] lg:right-0 lg:left-auto lg:h-full"
          }`}
        >
          <div
            className={`h-full w-full ${
              isSignUp
                ? "bg-[radial-gradient(ellipse_at_25%_35%,rgba(184,240,30,0.18),transparent_60%),radial-gradient(circle_at_70%_75%,rgba(47,143,91,0.16),transparent_55%)]"
                : "bg-[radial-gradient(ellipse_at_75%_35%,rgba(184,240,30,0.18),transparent_60%),radial-gradient(circle_at_30%_75%,rgba(47,143,91,0.16),transparent_55%)]"
            }`}
          />
          {/* Subtle inner-seam match blending the glow edge into --bg */}
          <div
            className={`absolute inset-0 ${
              isSignUp
                ? "bg-gradient-to-r from-transparent from-70% to-[var(--bg)]"
                : "bg-gradient-to-l from-transparent from-70% to-[var(--bg)]"
            }`}
          />
        </div>

        {/* Soft ambient glow on the form half matching the artwork's lime & slate tones */}
        <div
          className={`absolute bottom-10 h-[360px] w-[360px] rounded-full bg-[var(--accent)] opacity-[0.06] blur-[120px] ${
            isSignUp ? "right-[10%]" : "left-[10%]"
          }`}
        />
        <div
          className={`absolute top-16 h-[340px] w-[340px] rounded-full bg-[var(--surface-2)] opacity-85 blur-[96px] ${
            isSignUp ? "right-[14%]" : "left-[14%]"
          }`}
        />
      </div>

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
  );
}
