"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@unidesk/ui/Logo";
import { signOutAdmin } from "@/lib/actions";

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  badge?: number;
}

const NAV_ICONS: Record<string, ReactNode> = {
  "/admin": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <rect x="2.5" y="2.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="11.5" y="2.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="2.5" y="11.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="11.5" y="11.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ),
  "/admin/vacancies": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <rect x="2.5" y="6" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  ),
  "/admin/reports": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <path d="M10 3 2.5 16.5h15L10 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 8v4M10 14.2v.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  "/admin/users": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 16.5a6 6 0 0 1 12 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  "/admin/admins": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <path d="M10 2.5 16 5v4.5c0 4-2.5 6.8-6 8-3.5-1.2-6-4-6-8V5l6-2.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  ),
  "/admin/settings": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <circle cx="10" cy="10" r="2.75" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  "/admin/audit": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <rect x="3.5" y="2.5" width="13" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 6.5h7M6.5 10h7M6.5 13.5h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  "/admin/account": (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" width="20" height="20">
      <rect x="4" y="9" width="12" height="8" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
};

export function AdminShell({
  children,
  fullName,
  email,
  role,
}: {
  children: ReactNode;
  fullName: string;
  email: string;
  role: "admin" | "super_admin";
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const pathname = usePathname();

  const items: NavItem[] = [
    { label: "Dashboard", href: "/admin", icon: NAV_ICONS["/admin"] },
    { label: "Vacancies", href: "/admin/vacancies", icon: NAV_ICONS["/admin/vacancies"] },
    { label: "Reports", href: "/admin/reports", icon: NAV_ICONS["/admin/reports"] },
    { label: "Users", href: "/admin/users", icon: NAV_ICONS["/admin/users"] },
  ];
  if (role === "super_admin") {
    items.push(
      { label: "Admins", href: "/admin/admins", icon: NAV_ICONS["/admin/admins"] },
      { label: "Settings", href: "/admin/settings", icon: NAV_ICONS["/admin/settings"] },
    );
  }
  items.push(
    { label: "Audit log", href: "/admin/audit", icon: NAV_ICONS["/admin/audit"] },
    { label: "Account", href: "/admin/account", icon: NAV_ICONS["/admin/account"] },
  );

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "AD";

  const nav = (
    <nav aria-label="Admin navigation" className="admin-nav">
      {items.map((item) => {
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setSheetOpen(false)}
            aria-current={isActive ? "page" : undefined}
            className={`admin-nav-link ${isActive ? "active" : ""}`}
          >
            <span aria-hidden="true" className="admin-nav-icon-svg">
              {item.icon}
            </span>
            {!collapsed && <span>{item.label}</span>}
            {item.badge !== undefined && !collapsed && (
              <span className="admin-nav-badge">{item.badge}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="admin-shell">
      <aside
        className={`admin-sidebar ${collapsed ? "is-collapsed" : ""}`}
        aria-label="Admin sidebar"
      >
        <div className="admin-sidebar-top">
          <Logo
            variant={collapsed ? "icon" : "lockup"}
            size="sm"
            href="/admin"
          />
          <button
            type="button"
            className="admin-collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              width="16"
              height="16"
              style={{
                transform: collapsed ? "rotate(180deg)" : undefined,
                transition: "transform 150ms",
              }}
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

        {nav}

        <div className="admin-profile-wrapper">
          {profileMenuOpen && !collapsed && (
            <div
              role="menu"
              aria-label="Admin account options"
              className="admin-profile-popover"
            >
              <Link
                href="/admin/account"
                role="menuitem"
                className="admin-popover-item"
                onClick={() => setProfileMenuOpen(false)}
              >
                Account &amp; Security
              </Link>
              <form action={signOutAdmin}>
                <button
                  type="submit"
                  role="menuitem"
                  className="admin-popover-item admin-popover-signout"
                >
                  Sign out
                </button>
              </form>
            </div>
          )}

          <button
            type="button"
            className="admin-profile-btn"
            aria-expanded={profileMenuOpen}
            aria-haspopup="menu"
            aria-label={collapsed ? `Account: ${fullName}` : undefined}
            onClick={() => {
              if (collapsed) {
                setCollapsed(false);
                setProfileMenuOpen(true);
                return;
              }
              setProfileMenuOpen((open) => !open);
            }}
          >
            <span aria-hidden="true" className="admin-avatar">
              {initials}
            </span>
            {!collapsed && (
              <>
                <span className="admin-profile-meta">
                  <strong>{fullName}</strong>
                  <small>{email}</small>
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  width="16"
                  height="16"
                  className="admin-profile-chevron"
                >
                  <path
                    d="m4 6 4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </>
            )}
          </button>
        </div>
      </aside>

      <div className="admin-mobile-header">
        <Logo variant="lockup" size="sm" href="/admin" />
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-expanded={sheetOpen}
          aria-controls="admin-mobile-menu"
        >
          Menu
        </button>
      </div>

      {sheetOpen && (
        <div className="admin-sheet-backdrop" role="presentation">
          <aside
            id="admin-mobile-menu"
            className="admin-sheet"
            aria-label="Admin menu"
          >
            <div className="admin-sheet-top">
              <Logo variant="lockup" size="sm" href="/admin" />
              <button type="button" onClick={() => setSheetOpen(false)}>
                Close
              </button>
            </div>
            {nav}
            <div className="admin-sheet-footer">
              <div className="admin-profile-meta">
                <strong>{fullName}</strong>
                <small>{email}</small>
              </div>
              <form action={signOutAdmin}>
                <button type="submit" className="admin-popover-signout admin-btn-secondary">
                  Sign out
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}

      <main className="admin-main">{children}</main>
    </div>
  );
}
