"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

interface NavItem {
  label: string;
  href: string;
  badge?: number;
}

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
  const pathname = usePathname();

  const items: NavItem[] = [
    { label: "Dashboard", href: "/admin" },
    { label: "Vacancies", href: "/admin/vacancies" },
    { label: "Reports", href: "/admin/reports" },
    { label: "Users", href: "/admin/users" },
  ];
  if (role === "super_admin") {
    items.push(
      { label: "Admins", href: "/admin/admins" },
      { label: "Settings", href: "/admin/settings" },
    );
  }
  items.push(
    { label: "Audit log", href: "/admin/audit" },
    { label: "Account", href: "/admin/account" },
  );

  const nav = (
    <nav aria-label="Admin navigation" className="admin-nav">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className={`admin-nav-link ${
            pathname === item.href ? "active" : ""
          }`}
        >
          <span aria-hidden="true" className="admin-nav-icon">
            {item.label.slice(0, 1)}
          </span>
          {!collapsed && <span>{item.label}</span>}
          {item.badge !== undefined && !collapsed && (
            <span className="admin-nav-badge">{item.badge}</span>
          )}
        </a>
      ))}
    </nav>
  );

  return (
    <div className="admin-shell">
      <aside
        className={`admin-sidebar ${collapsed ? "is-collapsed" : ""}`}
        aria-label="Admin sidebar"
      >
        <div className="admin-sidebar-top">
          <strong>{collapsed ? "UD" : "UniDesk Admin"}</strong>
          <button
            type="button"
            className="admin-collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? "›" : "‹"}
          </button>
        </div>
        {nav}
        <div className="admin-account">
          {!collapsed && (
            <div>
              <strong>{fullName}</strong>
              <small>{email}</small>
            </div>
          )}
        </div>
      </aside>

      <div className="admin-mobile-header">
        <strong>UniDesk Admin</strong>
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
              <strong>Menu</strong>
              <button type="button" onClick={() => setSheetOpen(false)}>
                Close
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}

      <main className="admin-main">{children}</main>
    </div>
  );
}
