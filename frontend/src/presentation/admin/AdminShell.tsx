"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import type { AdminUser } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { clearEditorHint } from "@/shared/cookies";
import { AdminApiError } from "@/infrastructure/api/api-admin-repository";
import { Icon, Mark } from "./icons";
import { ToastProvider } from "./Toast";

/**
 * The dashboard shows Join and parent-group requests and the directory; everything else is changed in "Edit the website".
 * (The older Pages, Care directory, Menu and Site texts screens are kept in the code but not
 * linked: src/proxy.ts sends their addresses here.)
 */
const NAV = [
  { href: "/admin", label: "Overview", short: "Home", icon: Icon.home, tab: true },
  { href: "/admin/registry", label: "Join requests", short: "Joins", icon: Icon.phone, tab: true },
  { href: "/admin/parent-groups", label: "Parent groups", short: "Groups", icon: Icon.groups, tab: true },
  { href: "/admin/directory", label: "Doctors & services", short: "Doctors", icon: Icon.directory, tab: true },
];
const EDIT_SITE = "/ar/edit";

const UserContext = createContext<AdminUser | null>(null);
export const useAdminUser = () => useContext(UserContext);

function Brand() {
  return (
    <a className="ad-brand" href="/admin" style={{ textDecoration: "none" }}>
      <Mark />
      <span>
        <strong>LADEE</strong>
        <span>Dashboard</span>
      </span>
    </a>
  );
}

/** Sidebar on wide screens; on phones a bottom tab bar plus a "More" sheet. Sends anyone not signed in to sign in. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    admin
      .me()
      .then(setUser)
      .catch((e) => {
        if (e instanceof AdminApiError && e.status === 401) clearEditorHint();
        if (e instanceof AdminApiError && e.status === 401) router.replace(`/admin/login?next=${encodeURIComponent(path)}`);
      });
  }, [router, path]);

  useEffect(() => setOpen(false), [path]);

  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const moreActive = NAV.some((n) => !n.tab && active(n.href));
  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    router.push(href);
  };
  const signOut = async () => {
    await admin.logout().catch(() => {});
    clearEditorHint();
    router.replace("/admin/login");
  };

  return (
    <ToastProvider>
      <UserContext.Provider value={user}>
        <div className="ad-shell">
          <aside className={open ? "ad-side open" : "ad-side"} aria-label="Dashboard">
            <div className="ad-sheet-head">
              <Brand />
              <button type="button" className="ad-sheet-close" aria-label="Close" onClick={() => setOpen(false)}>
                <Icon.close />
              </button>
            </div>
            <nav className="ad-nav">
              {NAV.map(({ href, label, icon: I, tab }) => (
                <a key={href} href={href} className={tab ? "ad-nav-tab" : undefined} aria-current={active(href) ? "page" : undefined} onClick={go(href)}>
                  <I />
                  {label}
                </a>
              ))}
            </nav>
            <a className="ad-edit-site" href={EDIT_SITE}>✎ Edit the website</a>
            <div className="ad-side-foot">
              <a href="/ar" target="_blank" rel="noreferrer">
                View the site ↗
              </a>
              {user && <span>{user.email}</span>}
              <button type="button" onClick={signOut}>
                Sign out
              </button>
            </div>
          </aside>
          <div className={open ? "ad-scrim open" : "ad-scrim"} onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="ad-main">
            <header className="ad-topbar">
              <a className="ad-topbar-brand" href="/admin" onClick={go("/admin")}>
                <Mark />
                <span>
                  <strong>LADEE</strong>
                  <small>Dashboard</small>
                </span>
              </a>
              <a className="ad-btn ad-icon-btn ghost" href="/ar" target="_blank" rel="noreferrer" aria-label="View the site">
                <Icon.external />
              </a>
            </header>
            <main className="ad-content">{user ? children : <div className="ad-card"><div className="ad-skel" /><div className="ad-skel" /><div className="ad-skel" /></div>}</main>
            <nav className="ad-tabbar" aria-label="Dashboard">
              {NAV.filter((n) => n.tab).map(({ href, short, icon: I }) => (
                <a key={href} href={href} aria-current={active(href) ? "page" : undefined} onClick={go(href)}>
                  <I />
                  <span>{short}</span>
                </a>
              ))}
              <a href={EDIT_SITE}>
                <Icon.pages />
                <span>Edit site</span>
              </a>
              <button type="button" aria-expanded={open} aria-current={moreActive ? "page" : undefined} onClick={() => setOpen(true)}>
                <Icon.burger />
                <span>More</span>
              </button>
            </nav>
          </div>
        </div>
      </UserContext.Provider>
    </ToastProvider>
  );
}
