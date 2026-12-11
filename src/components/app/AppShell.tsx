"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Sidebar, type SidebarNavItem } from "@/components/ui/Sidebar";
import { MOCK_VACANCIES } from "@/lib/mock/vacancies";
import { useCareerState } from "@/components/app/CareerStateProvider";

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

function getPageTitle(pathname: string, section: string | null): string {
  if (pathname.startsWith("/career-hub/")) {
    return "Vacancy Details";
  }
  if (pathname.startsWith("/career-hub")) {
    return "Career Hub";
  }
  if (pathname.startsWith("/coming-soon")) {
    const matched = COMING_SOON_ITEMS.find((item) => item.id === section);
    return matched ? matched.label : "Coming soon";
  }
  return "Dashboard";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeSection = searchParams.get("section");
  const { savedCount } = useCareerState();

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
        badge: MOCK_VACANCIES.length,
        active: pathname.startsWith("/career-hub"),
        icon: (
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
            <rect x="2.5" y="6" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        ),
      },
    ];

    const deferredItems: SidebarNavItem[] = COMING_SOON_ITEMS.map((item) => ({
      id: item.id,
      label: item.label,
      href: `/coming-soon?section=${item.id}`,
      active:
        pathname.startsWith("/coming-soon") &&
        (activeSection === item.id || (!activeSection && item.id === "projects")),
      icon: item.icon,
    }));

    return [...coreItems, ...deferredItems];
  }, [pathname, activeSection]);

  const mobileTabs = useMemo(
    () => [
      navItems[0],
      navItems[1],
      navItems[2],
      navItems[6],
    ],
    [navItems],
  );

  const pageTitle = getPageTitle(pathname, activeSection);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] gap-4 px-4 py-4 pb-24 lg:px-6 lg:py-6 lg:pb-6">
        <div className="hidden lg:block">
          <div className="sticky top-6">
            <Sidebar
              items={navItems}
              studentName="Kavinda Perera"
              studentId="EN121385"
              className="min-h-[calc(100vh-48px)]"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <header className="flex min-h-[64px] items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="lg:hidden">
                <Logo variant="icon" size="sm" href="/dashboard" />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[12px] text-[var(--text-muted)]">
                  UniDesk · Student Workspace
                </span>
                <span className="text-[16px] font-semibold text-[var(--text)]">
                  {pageTitle}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/career-hub"
                className="hidden min-h-[44px] items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] sm:inline-flex"
              >
                <span>Saved</span>
                <span className="inline-flex min-w-[24px] items-center justify-center rounded-[999px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[12px] text-[var(--text)]">
                  {savedCount}
                </span>
              </Link>

              <Link
                href="/login"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                Log out
              </Link>
            </div>
          </header>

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
    </div>
  );
}
