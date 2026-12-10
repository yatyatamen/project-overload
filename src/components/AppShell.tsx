"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { href: "/", label: "Overview", code: "01" },
  { href: "/#secure-access", label: "Secure access", code: "02" },
];

const guardianNavigation = [
  { href: "/", label: "Public board", code: "01" },
  { href: "/admin", label: "Guardian controls", code: "G" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const guardianLogin = pathname === "/login";
  const guardianAdmin = pathname === "/admin";
  const currentNavigation = guardianAdmin ? guardianNavigation : navigation;

  if (guardianLogin) return <div className="guardian-workspace">{children}</div>;
  if (pathname === "/projector") return <div className="projector-shell-host">{children}</div>;
  if (pathname === "/final-success") return <div className="success-shell-host">{children}</div>;

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <Link className="brand-lockup" href="/">
          <span className="brand-mark">E</span>
          <span>
            <strong>HTW</strong>
            <small>PROJECT EVERGREEN</small>
          </span>
        </Link>
        <button
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? "CLOSE" : "MENU"}
        </button>
      </header>

      <aside className="sidebar">
        <Link className="brand-lockup" href="/">
          <span className="brand-mark">E</span>
          <span>
            <strong>HTW</strong>
            <small>PROJECT EVERGREEN</small>
          </span>
        </Link>
        <div className="sidebar-context">
          <span className="eyebrow">INTERNAL SYSTEM</span>
          <span className="context-state"><i /> {guardianAdmin ? "GUARDIAN CONTROL" : "PUBLIC INVESTIGATION"}</span>
        </div>
        <nav aria-label="Main navigation" className="side-nav">
          {currentNavigation.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`side-nav-link${active ? " is-active" : ""}`}
                href={item.href}
                key={item.href}
              >
                <span className="nav-code">{item.code}</span>
                <span>{item.label}</span>
                {item.href === "/#secure-access" && <span className="nav-lock" aria-label="Restricted">LOCK</span>}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          {guardianAdmin ? (
            <>
              <span className="eyebrow">ACCESS LEVEL</span>
              <strong>GUARDIAN</strong>
            </>
          ) : (
            <>
              <span className="eyebrow">COMMAND CENTRE</span>
              <strong>ROOM 215</strong>
            </>
          )}
        </div>
      </aside>

      {menuOpen && (
        <nav aria-label="Mobile navigation" className="mobile-nav" id="mobile-navigation">
          {currentNavigation.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={active ? "mobile-nav-link is-active" : "mobile-nav-link"}
                href={item.href}
                key={item.href}
                onClick={() => setMenuOpen(false)}
              >
                <span>{item.code}</span>{item.label}
              </Link>
            );
          })}
        </nav>
      )}

      <main className={`app-workspace${guardianAdmin ? " guardian-workspace" : ""}`}>{children}</main>
    </div>
  );
}
