"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Logo } from "./Logo";

export interface SidebarNavItem {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: string | number;
  active?: boolean;
}

export interface SidebarProps {
  items?: SidebarNavItem[];
  defaultCollapsed?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  studentName?: string;
  studentId?: string;
  logoutHref?: string;
  onLogout?: () => void;
  onEditProfile?: () => void;
  accountHref?: string;
  theme?: "dark" | "light";
  onToggleTheme?: () => void;
  ariaLabel?: string;
  className?: string;
}

const DEFAULT_ITEMS: SidebarNavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/dev/design#sidebar",
    active: true,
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
    href: "/dev/design#sidebar",
    badge: 12,
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="2.5" y="6" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: "projects",
    label: "Projects",
    href: "/dev/design#sidebar",
    badge: 3,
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
    label: "Uni Events",
    href: "/dev/design#sidebar",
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
    href: "/dev/design#sidebar",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <path d="M10 2.5 3 6.2v7.6l7 3.7 7-3.7V6.2l-7-3.7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M3 6.2 10 10l7-3.8M10 10v7.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: "gpa",
    label: "GPA Tracker",
    href: "/dev/design#sidebar",
    badge: "3.74",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
        <rect x="3.5" y="2.5" width="13" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M6.5 6h7M6.5 10h2M11.5 10h2M6.5 13.5h2M11.5 13.5h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
];

export function Sidebar({
  items = DEFAULT_ITEMS,
  defaultCollapsed = false,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  studentName = "Kavinda Perera",
  studentId = "EN121385",
  logoutHref,
  onLogout,
  onEditProfile,
  accountHref,
  theme = "dark",
  onToggleTheme,
  ariaLabel = "Primary navigation",
  className = "",
}: SidebarProps) {
  const [uncontrolledCollapsed, setUncontrolledCollapsed] =
    useState(defaultCollapsed);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const isCollapsed = controlledCollapsed ?? uncontrolledCollapsed;

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    if (controlledCollapsed === undefined) {
      setUncontrolledCollapsed(next);
    }
    onCollapsedChange?.(next);
  };

  const initials = studentName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <aside
      aria-label={ariaLabel}
      data-collapsed={isCollapsed ? "true" : "false"}
      className={`flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 transition-[width] duration-200 ${
        isCollapsed ? "w-[76px]" : "w-[248px]"
      } ${className}`}
    >
      <div className="flex flex-col gap-4">
        <div
          className={`flex items-center ${
            isCollapsed ? "flex-col gap-2" : "justify-between gap-2 px-1"
          }`}
        >
          <Logo variant={isCollapsed ? "icon" : "lockup"} size="sm" />

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-colors duration-150 cursor-pointer hover:bg-[var(--surface-2)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className={`h-5 w-5 transition-transform duration-200 ${
                isCollapsed ? "rotate-180" : ""
              }`}
            >
              <path
                d="M12.5 5 7.5 10l5 5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <nav aria-label={`${ariaLabel} links`} className="flex flex-col gap-1">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              aria-label={
                isCollapsed
                  ? item.badge !== undefined
                    ? `${item.label} (${item.badge})`
                    : item.label
                  : undefined
              }
              title={isCollapsed ? item.label : undefined}
              className={`relative flex min-h-[44px] min-w-[44px] items-center rounded-[8px] px-3 py-2.5 text-[14px] font-medium no-underline transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                isCollapsed ? "justify-center" : "gap-3"
              } ${
                item.active
                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              }`}
            >
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-[var(--accent)] shadow-[0_0_10px_rgba(184,240,30,0.65)]"
                />
              )}

              <span className="shrink-0">{item.icon}</span>

              {!isCollapsed && (
                <>
                  <span className="truncate">{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-auto inline-flex items-center rounded-[999px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[12px] font-medium text-[var(--text)]">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          ))}
        </nav>
      </div>

      <div className="relative mt-6">
        {(logoutHref || onEditProfile || accountHref || onToggleTheme) && profileMenuOpen && (
          <div
            role="region"
            aria-label="Account actions"
            className="mb-2 flex flex-col gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-1.5 shadow-lg"
          >
            {onToggleTheme && (
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                }}
                className={`flex min-h-[44px] min-w-[44px] w-full items-center rounded-[8px] px-3 py-2 text-[14px] font-medium text-[var(--text)] cursor-pointer transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  isCollapsed ? "justify-center" : "gap-2.5"
                }`}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                title={theme === "dark" ? "Light theme" : "Dark theme"}
              >
                {theme === "dark" ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.6" />
                    <path
                      d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <path
                      d="M15.8 12.6A6.5 6.5 0 0 1 7.4 4.2a6.5 6.5 0 1 0 8.4 8.4Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {!isCollapsed && (
                  <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>
                )}
              </button>
            )}
            {accountHref && (
              <Link
                href={accountHref}
                onClick={() => setProfileMenuOpen(false)}
                className={`flex min-h-[44px] min-w-[44px] w-full items-center rounded-[8px] px-3 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  isCollapsed ? "justify-center" : "gap-2.5"
                }`}
                aria-label="Account settings"
                title="Account settings"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                >
                  <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M4 16.5c0-2.5 2.7-4.5 6-4.5s6 2 6 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                {!isCollapsed && <span>Account</span>}
              </Link>
            )}
            {onEditProfile && (
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onEditProfile();
                }}
                className={`flex min-h-[44px] min-w-[44px] w-full items-center rounded-[8px] px-3 py-2 text-[14px] font-medium text-[var(--text)] cursor-pointer transition-colors duration-150 hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  isCollapsed ? "justify-center" : "gap-2.5"
                }`}
                aria-label="Edit profile"
                title="Edit profile"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                >
                  <path
                    d="M13.5 3.5a1.8 1.8 0 0 1 2.5 2.5L6.5 15.5l-3.5.8.8-3.5 9.7-9.3Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
                {!isCollapsed && <span>Edit profile</span>}
              </button>
            )}

            {onLogout ? (
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onLogout();
                }}
                className={`flex min-h-[44px] min-w-[44px] w-full items-center rounded-[8px] px-3 py-2 text-[14px] font-medium text-[var(--text)] cursor-pointer transition-colors duration-150 hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                  isCollapsed ? "justify-center" : "gap-2.5"
                }`}
                aria-label="Log out"
                title="Log out"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4 shrink-0"
                >
                  <path
                    d="M7.5 3.5H5A1.5 1.5 0 0 0 3.5 5v10A1.5 1.5 0 0 0 5 16.5h2.5M12.5 13.5 16 10l-3.5-3.5M16 10H7.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {!isCollapsed && <span>Log out</span>}
              </button>
            ) : (
              logoutHref && (
                <Link
                  href={logoutHref}
                  className={`flex min-h-[44px] min-w-[44px] items-center rounded-[8px] px-3 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                    isCollapsed ? "justify-center" : "gap-2.5"
                  }`}
                  aria-label="Log out"
                  title="Log out"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0"
                  >
                    <path
                      d="M7.5 3.5H5A1.5 1.5 0 0 0 3.5 5v10A1.5 1.5 0 0 0 5 16.5h2.5M12.5 13.5 16 10l-3.5-3.5M16 10H7.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {!isCollapsed && <span>Log out</span>}
                </Link>
              )
            )}
          </div>
        )}

        {logoutHref || onEditProfile || accountHref ? (
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            aria-expanded={profileMenuOpen}
            aria-label={
              isCollapsed ? `${studentName} ${studentId} account menu` : undefined
            }
            className={`flex min-h-[44px] w-full items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-2.5 text-left cursor-pointer transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
              isCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[999px] border border-[var(--border)] bg-[var(--bg)] font-mono text-[12px] font-medium text-[var(--text)]"
            >
              {initials || "ST"}
            </span>
            {!isCollapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-[var(--text)]">
                    {studentName}
                  </p>
                  <p className="truncate font-mono text-[12px] text-[var(--text-muted)]">
                    {studentId}
                  </p>
                </div>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                >
                  <path
                    d="m5 12 5-5 5 5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </>
            )}
          </button>
        ) : (
          <div
            className={`flex items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-2.5 ${
              isCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[999px] border border-[var(--border)] bg-[var(--bg)] font-mono text-[12px] font-medium text-[var(--text)]"
            >
              {initials || "ST"}
            </span>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-[var(--text)]">
                  {studentName}
                </p>
                <p className="truncate font-mono text-[12px] text-[var(--text-muted)]">
                  {studentId}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
