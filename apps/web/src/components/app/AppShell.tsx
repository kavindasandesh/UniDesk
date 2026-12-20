"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@unidesk/ui/Logo";
import { Sidebar, type SidebarNavItem } from "@unidesk/ui/Sidebar";
import { useCareerState } from "@/components/app/CareerStateProvider";
import { InstallAppBanner } from "@/components/app/InstallAppBanner";
import {
  WorkspaceUxProvider,
  useWorkspaceUx,
} from "@/components/app/WorkspaceUxProvider";
import { useTheme } from "@/components/ThemeProvider";
import { signOutAction } from "@/lib/api/auth";
import { getDaysRemaining } from "@/lib/vacancies/dates";

const WORKSPACE_SECTIONS: ReadonlyArray<{
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
}> = [
  {
    id: "projects",
    label: "Projects",
    href: "/projects",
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
    id: "resources",
    label: "Marketplace",
    href: "/resources",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path
          d="M10 2.5 3 6.2v7.6l7 3.7 7-3.7V6.2l-7-3.7Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M3 6.2 10 10l7-3.8M10 10v7.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: "studio",
    label: "Scan & PDF",
    href: "/studio",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path
          d="M3 6.5V5a1.5 1.5 0 0 1 1.5-1.5H6M14 3.5h1.5A1.5 1.5 0 0 1 17 5v1.5M17 13.5V15a1.5 1.5 0 0 1-1.5 1.5H14M6 16.5H4.5A1.5 1.5 0 0 1 3 15v-1.5M5.5 10h9"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "gpa",
    label: "GPA Tracker",
    href: "/gpa",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="3.5" y="2.5" width="13" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M6.5 6h7M6.5 10h2M11.5 10h2M6.5 13.5h2M11.5 13.5h2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "events",
    label: "Uni Events",
    href: "/events",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="2.5" y="4" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M6.5 2.5v3M13.5 2.5v3M2.5 8.5h15"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "news",
    label: "Uni News",
    href: "/news",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="2.5" y="3.5" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M6 7.5h8M6 10.5h8M6 13.5h5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "links",
    label: "Saved Links",
    href: "/links",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path
          d="M8.5 11.5a3.5 3.5 0 0 0 5 .4l2-2a3.5 3.5 0 0 0-5-5l-1.1 1.1M11.5 8.5a3.5 3.5 0 0 0-5-.4l-2 2a3.5 3.5 0 0 0 5 5l1.1-1.1"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "play",
    label: "Chess",
    href: "/play",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path
          d="M5.5 16.5h9M6.5 14h7l-.8-3.8c1.4-1.4 1.4-3.8 0-5.2L10.5 3.5 9.8 5 6 7.2l.8 1.5 2.2-.8-2.5 6.1Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

function TopUtilityBar({ navItems }: { navItems: SidebarNavItem[] }) {
  const router = useRouter();
  const { vacancies, savedIds, trackedCount, profileSetup } = useCareerState();
  const { openCreateModal } = useWorkspaceUx();

  const [query, setQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifSeenCount, setNotifSeenCount] = useState(0);

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifWrapRef = useRef<HTMLDivElement>(null);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
    [],
  );

  const notifications = useMemo(() => {
    const items: Array<{ id: string; text: string; meta: string; href: string }> = [];
    if (!profileSetup.completed) {
      items.push({
        id: "profile-setup",
        text: "Complete your university profile to personalise GPA scales and campus filters.",
        meta: "Action needed",
        href: "/dashboard",
      });
    }
    vacancies.forEach((v) => {
      const days = getDaysRemaining(v.deadline);
      if (days !== null && days >= 0 && days <= 7) {
        const isSaved = savedIds.includes(v.id);
        items.push({
          id: `vac-${v.id}`,
          text: `"${v.title}" at ${v.company} closes ${
            days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`
          }`,
          meta: isSaved ? "Saved role" : "Closing soon",
          href: `/career-hub/${v.id}`,
        });
      }
    });
    if (trackedCount > 0) {
      items.push({
        id: "tracked-apps",
        text: `You are tracking ${trackedCount} internship application${
          trackedCount === 1 ? "" : "s"
        }.`,
        meta: "Career Hub",
        href: "/career-hub",
      });
    }
    return items.slice(0, 12);
  }, [profileSetup.completed, vacancies, savedIds, trackedCount]);

  const unreadCount = Math.max(0, notifications.length - notifSeenCount);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const results: Array<{
      id: string;
      label: string;
      kind: string;
      href: string;
    }> = [];

    const allPages = [
      ...navItems.map((n) => ({ id: `pg-${n.id}`, label: n.label, href: n.href })),
      { id: "pg-account", label: "Account & Security", href: "/account" },
      { id: "pg-unis", label: "Universities Directory", href: "/universities" },
    ];

    if (!q) {
      return allPages.map((p) => ({
        id: p.id,
        label: p.label,
        kind: "Jump to",
        href: p.href,
      }));
    }

    allPages.forEach((p) => {
      if (p.label.toLowerCase().includes(q) || p.href.toLowerCase().includes(q)) {
        results.push({
          id: p.id,
          label: `Go to ${p.label}`,
          kind: "Page",
          href: p.href,
        });
      }
    });

    vacancies.forEach((v) => {
      const hay = `${v.title} ${v.company} ${v.location ?? ""} ${v.field ?? ""}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({
          id: `job-${v.id}`,
          label: `${v.title} · ${v.company}`,
          kind: "Opportunity",
          href: `/career-hub/${v.id}`,
        });
      }
    });

    if ("scan".includes(q) || "camera".includes(q) || "pdf".includes(q)) {
      results.push({
        id: "tool-scan",
        label: "Document Scanner & PDF Studio",
        kind: "Tool",
        href: "/studio?tool=scan",
      });
    }
    if ("chess".includes(q) || "play".includes(q)) {
      results.push({
        id: "tool-chess",
        label: "Chess Arena — Play live or practice",
        kind: "Play",
        href: "/play",
      });
    }

    return results.slice(0, 10);
  }, [query, navItems, vacancies]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() ?? "";
      const isTyping =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        Boolean(target?.isContentEditable);

      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setPaletteOpen(true);
        searchInputRef.current?.focus();
      } else if (e.key === "/" && !isTyping) {
        e.preventDefault();
        setPaletteOpen(true);
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        if (paletteOpen) {
          setPaletteOpen(false);
          searchInputRef.current?.blur();
        }
        if (notifOpen) {
          setNotifOpen(false);
        }
      }
    };

    const onClickOutside = (e: MouseEvent) => {
      const node = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(node)) {
        setPaletteOpen(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(node)) {
        setNotifOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [paletteOpen, notifOpen]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-4 py-2.5 shadow-[0_12px_32px_rgba(16,16,16,0.06)]">
      {/* Global Search / Command Palette */}
      <div ref={searchWrapRef} className="relative min-w-[220px] max-w-md flex-1">
        <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[var(--text-muted)]">
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
            <circle cx="9" cy="9" r="5.8" stroke="currentColor" strokeWidth="1.6" />
            <path d="m16.5 16.5-3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>
        <input
          ref={searchInputRef}
          type="search"
          value={query}
          onFocus={() => setPaletteOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setPaletteOpen(true);
          }}
          placeholder="Search or jump to… (Ctrl K)"
          aria-label="Search everything"
          className="min-h-[44px] w-full rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] pr-4 pl-10 text-[15px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        />

        {paletteOpen && (
          <div
            role="region"
            aria-label="Quick search results"
            className="absolute right-0 left-0 top-[calc(100%+8px)] z-40 max-h-80 overflow-y-auto rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-2 shadow-2xl"
          >
            {searchResults.length === 0 ? (
              <p className="px-3 py-2.5 text-[14px] text-[var(--text-muted)]">
                No matches found.
              </p>
            ) : (
              searchResults.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setPaletteOpen(false);
                    setQuery("");
                    router.push(r.href);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[14px] px-3.5 py-2 text-left text-[14px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                >
                  <span className="truncate font-semibold">{r.label}</span>
                  <span className="shrink-0 font-mono text-[12px] text-[var(--text-muted)]">
                    {r.kind}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Right Utility Actions */}
      <div className="flex items-center gap-2">
        <span className="hidden items-center gap-1.5 rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-1.5 font-mono text-[12px] font-bold text-[var(--text-muted)] sm:inline-flex">
          {todayLabel}
        </span>

        <Link
          href="/play"
          className="hidden min-h-[44px] items-center gap-1.5 rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-2 text-[14px] font-bold text-[var(--text)] no-underline transition-colors hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] md:inline-flex"
        >
          <span>♞</span>
          <span>Play chess</span>
        </Link>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill)] px-4 py-2 text-[14px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          <span aria-hidden="true">+</span>
          <span>Create</span>
        </button>

        {/* Notifications Bell */}
        <div ref={notifWrapRef} className="relative">
          <button
            type="button"
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => {
                const next = !prev;
                if (next) setNotifSeenCount(notifications.length);
                return next;
              });
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] transition-colors hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path
                d="M5 7a5 5 0 0 1 10 0c0 5.5 2.2 7 2.2 7H2.8S5 12.5 5 7ZM8.5 16.8a1.6 1.6 0 0 0 3 0"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-0.5 -right-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full border border-[var(--edge)] bg-[var(--accent-fill)] px-1 font-mono text-[11px] font-bold text-[var(--on-accent-fill)]"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}

          {notifOpen && (
            <div
              role="region"
              aria-label="Notifications panel"
              className="absolute right-0 top-[calc(100%+8px)] z-40 w-80 max-w-[90vw] rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-3 shadow-2xl"
            >
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-[14px] font-extrabold text-[var(--text)]">
                  Notifications
                </h3>
                <span className="font-mono text-[12px] font-bold text-[var(--text-muted)]">
                  {notifications.length}
                </span>
              </div>
              {notifications.length === 0 ? (
                <p className="py-3 text-[14px] text-[var(--text-muted)]">
                  You&apos;re all caught up.
                </p>
              ) : (
                <div className="max-h-72 space-y-1 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        router.push(n.href);
                      }}
                      className="flex w-full flex-col gap-0.5 rounded-[14px] px-3 py-2 text-left transition-colors hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                    >
                      <span className="text-[13px] font-medium text-[var(--text)]">{n.text}</span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {n.meta}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AppShellInner({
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
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hideBottomBar, setHideBottomBar] = useState(false);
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

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y > lastY + 8 && y > 140) setHideBottomBar(true);
        else if (y < lastY - 8 || y < 140) setHideBottomBar(false);
        lastY = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
            <path
              d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        ),
      },
    ];

    const extra: SidebarNavItem[] = WORKSPACE_SECTIONS.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
      active:
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`) ||
        (pathname.startsWith("/coming-soon") && activeSection === item.id),
      icon: item.icon,
    }));

    return [...coreItems, ...extra];
  }, [pathname, activeSection, vacancies.length]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] gap-4 px-4 py-4 pb-24 lg:px-6 lg:py-6 lg:pb-6">
        <div className="hidden shrink-0 lg:block">
          <div className="sticky top-6">
            <Sidebar
              items={navItems}
              studentName={studentName}
              studentId={studentId}
              logoutHref="/login"
              accountHref="/account"
              theme={theme}
              onToggleTheme={toggleTheme}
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

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Mobile top header */}
          <header className="flex min-h-[56px] items-center justify-between gap-3 rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-4 py-2.5 lg:hidden">
            <Logo variant="lockup" size="sm" href="/dashboard" />
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[14px] font-bold text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Account
              </Link>
              <button
                ref={mobileMenuTriggerRef}
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-sheet"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[14px] font-bold text-[var(--text)] transition-colors duration-150 hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Menu
              </button>
            </div>
          </header>

          {/* Global search, Create new, Chess shortcut & Notifications */}
          <TopUtilityBar navItems={navItems} />

          {mobileMenuOpen && (
            <div
              id="mobile-nav-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation menu"
              className="fixed inset-0 z-50 flex justify-end bg-black/75 lg:hidden"
            >
              <div className="flex h-full w-72 max-w-[85vw] flex-col justify-between border-l-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4">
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
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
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
                        className={`flex min-h-[44px] items-center gap-3 rounded-full px-3.5 py-2 text-[15px] font-bold no-underline transition-colors ${
                          item.active
                            ? "border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                            : "text-[var(--text-muted)] hover:bg-[var(--mint-bg)] hover:text-[var(--text)]"
                        }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    ))}
                  </nav>
                </div>
                <div className="space-y-2 border-t border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 text-[14px] font-bold text-[var(--text)] hover:bg-[var(--mint-bg)]"
                  >
                    <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>
                    <span className="font-mono text-[12px] text-[var(--text-muted)]">
                      {theme === "dark" ? "☀" : "☾"}
                    </span>
                  </button>
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 text-[14px] font-bold text-[var(--text)] no-underline hover:bg-[var(--mint-bg)]"
                  >
                    My Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void signOutAction();
                    }}
                    className="flex min-h-[44px] w-full items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--bg)] px-3.5 text-[14px] font-bold text-[var(--text)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
                  >
                    Log out
                  </button>
                </div>
              </div>
            </div>
          )}

          <main id="main-content" className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile bottom tab bar with center Scan action (matching unidesk.html BNAV) */}
      <nav
        aria-label="Mobile primary navigation"
        className={`fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-[var(--edge)] bg-[var(--surface)]/95 px-2 py-1.5 backdrop-blur-md transition-transform duration-200 lg:hidden ${
          hideBottomBar ? "translate-y-full" : "translate-y-0"
        }`}
      >
        <ul className="mx-auto grid max-w-[520px] grid-cols-5 items-center gap-1">
          {[navItems[0]!, navItems[1]!].map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[14px] px-1.5 py-1 text-[11px] font-bold no-underline transition-colors ${
                  item.active
                    ? "bg-[var(--mint-bg)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                }`}
              >
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 right-3 left-3 h-[2px] rounded-full bg-[var(--accent)]"
                  />
                )}
                {item.icon}
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          ))}

          <li className="flex justify-center">
            <Link
              href="/studio?tool=scan"
              aria-label="Scan a document"
              className="flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill)] px-3 py-1 text-[11px] font-extrabold text-[var(--on-accent-fill)] no-underline shadow-md"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                <path
                  d="M3 6.5V5a1.5 1.5 0 0 1 1.5-1.5H6M14 3.5h1.5A1.5 1.5 0 0 1 17 5v1.5M17 13.5V15a1.5 1.5 0 0 1-1.5 1.5H14M6 16.5H4.5A1.5 1.5 0 0 1 3 15v-1.5M5.5 10h9"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <span>Scan</span>
            </Link>
          </li>

          <li>
            <Link
              href={navItems[3]!.href}
              aria-current={navItems[3]!.active ? "page" : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[8px] px-1.5 py-1 text-[11px] font-medium no-underline transition-colors ${
                navItems[3]!.active
                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              }`}
            >
              {navItems[3]!.icon}
              <span className="truncate">Market</span>
            </Link>
          </li>

          <li>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex min-h-[44px] w-full flex-col items-center justify-center gap-1 rounded-[8px] px-1.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
      <InstallAppBanner />
    </div>
  );
}

export function AppShell(props: {
  children: ReactNode;
  studentName?: string;
  studentId?: string;
}) {
  return (
    <WorkspaceUxProvider>
      <AppShellInner {...props} />
    </WorkspaceUxProvider>
  );
}
