"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@unidesk/ui/Logo";
import { Sidebar, type SidebarNavItem } from "@unidesk/ui/Sidebar";
import { useCareerState } from "@/components/app/CareerStateProvider";
import { signOutAction } from "@/lib/api/auth";
import { InstallAppBanner } from "@/components/app/InstallAppBanner";

const COMING_SOON_ITEMS: ReadonlyArray<{
  id: string;
  label: string;
  icon: ReactNode;
}> = [
  {
    id: "projects",
    label: "Projects",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path
          d="M2.5 5.5A1.5 1.5 0 0 1 4 4h4l1.8 2H16a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "events",
    label: "Events",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="2.5" y="4" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M6.5 2.5v3M13.5 2.5v3M2.5 8.5h15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "resources",
    label: "Resources",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path d="M10 2.5 3 6.2v7.6l7 3.7 7-3.7V6.2l-7-3.7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M3 6.2 10 10l7-3.8M10 10v7.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: "news",
    label: "News",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="2.5" y="3.5" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M6 7.5h8M6 10.5h8M6 13.5h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "gpa",
    label: "GPA",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="3.5" y="2.5" width="13" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M6.5 6h7M6.5 10h2M11.5 10h2M6.5 13.5h2M11.5 13.5h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "play",
    label: "Play",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8.5 7.2 13.2 10l-4.7 2.8V7.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "studio",
    label: "Studio",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path d="M4 14.5 13.5 5l2 2L6 16.5H4v-2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function AppShell({
  children,
  studentName = "Student",
  studentId = "",
}: {
  children: ReactNode;
  studentName?: string;
  studentId?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeSection = searchParams.get("section");
  const { reopenProfileSetup, vacancies } = useCareerState();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    mobileMenuCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileMenuOpen(false);
        mobileMenuTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const navItems: SidebarNavItem[] = useMemo(() => {
    const coreItems: SidebarNavItem[] = [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/dashboard",
        active: pathname === "/dashboard",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
            <rect x="2.5" y="2.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
            <rect x="11.5" y="2.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
            <rect x="2.5" y="11.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
            <rect x="11.5" y="11.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        ),
      },
      {
        id: "career-hub",
        label: "Career Hub",
        href: "/career-hub",
        badge: vacancies.length,
        active: pathname.startsWith("/career-hub"),
        icon: (
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
            <rect x="2.5" y="6" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        ),
      },
    ];

    const LIVE_ROUTES: Record<string, string> = {
      projects: "/projects",
      events: "/events",
      resources: "/resources",
      news: "/news",
      gpa: "/gpa",
      play: "/play",
      studio: "/studio",
    };

    const deferredItems: SidebarNavItem[] = COMING_SOON_ITEMS.map((item) => {
      const liveHref = LIVE_ROUTES[item.id];
      return {
        id: item.id,
        label: item.label,
        href: liveHref ?? `/coming-soon?section=${item.id}`,
        active: liveHref
          ? pathname === liveHref || pathname.startsWith(`${liveHref}/`)
          : pathname.startsWith("/coming-soon") &&
            (activeSection === item.id || (!activeSection && item.id === "projects")),
        icon: item.icon,
      };
    });

    return [...coreItems, ...deferredItems];
  }, [pathname, activeSection, vacancies.length]);

  const mobileTabs = useMemo(
    () => [
      navItems[0],
      navItems[1],
      navItems[2],
      navItems[6],
    ],
    [navItems],
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] gap-4 px-4 py-4 pb-24 lg:px-6 lg:py-6 lg:pb-6">
        <div className="hidden lg:block">
          <div className="sticky top-6">
            <Sidebar
              items={navItems}
              studentName={studentName}
              studentId={studentId}
              logoutHref="/login"
              accountHref="/account"
              onLogout={() => {
                void signOutAction();
              }}
              onEditProfile={() => {
                reopenProfileSetup();
                if (pathname !== "/dashboard") {
                  router.push("/dashboard");
                }
              }}
              className="min-h-[calc(100vh-48px)]"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <header className="flex min-h-[56px] items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 lg:hidden">
            <Logo variant="lockup" size="sm" href="/dashboard" />
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Account
              </Link>
              <button
                ref={mobileMenuTriggerRef}
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-sheet"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-[14px] font-medium text-[var(--text)] transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Menu
              </button>
            </div>
          </header>

          {mobileMenuOpen && (
            <div
              id="mobile-nav-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation menu"
              className="fixed inset-0 z-50 flex justify-end bg-black/75 lg:hidden"
            >
              <div className="flex h-full w-72 max-w-[85vw] flex-col justify-between border-l border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="space-y-4 overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <Logo variant="lockup" size="sm" href="/dashboard" />
                    <button
                      ref={mobileMenuCloseRef}
                      type="button"
                      aria-label="Close navigation menu"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        mobileMenuTriggerRef.current?.focus();
                      }}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                    >
                      <span aria-hidden="true">✕</span>
                    </button>
                  </div>
                  <nav aria-label="All workspace sections" className="space-y-1">
                    {navItems.map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex min-h-[44px] items-center gap-3 rounded-[8px] px-3 py-2 text-[15px] font-medium no-underline ${
                          item.active
                            ? "border-l-2 border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                            : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                        }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    ))}
                  </nav>
                </div>
                <div className="space-y-2 border-t border-[var(--border)] pt-3">
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[14px] font-medium text-[var(--text)] no-underline"
                  >
                    Account &amp; Security
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void signOutAction();
                    }}
                    className="flex min-h-[44px] w-full items-center rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[14px] font-medium text-[var(--text)]"
                  >
                    Log out
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile primary navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-[480px] grid-cols-4 gap-1">
          {mobileTabs.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[8px] px-2 py-1.5 text-[12px] font-medium no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  item.active
                    ? "bg-[var(--surface-2)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                }`}
              >
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-4 left-4 h-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}
                {item.icon}
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <InstallAppBanner />
    </div>
  );
}
