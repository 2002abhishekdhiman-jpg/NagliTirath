"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut, ExternalLink, KeyRound, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminApi } from "@/components/admin/api";

export interface AdminNavItem {
  href: string;
  label: string;
}

/**
 * Admin chrome: fixed sidebar (permission-filtered by the server layout),
 * topbar with account actions and a mobile drawer. Content renders in
 * the `children` slot with consistent page padding.
 */
export function AdminShell({
  user,
  nav,
  children,
}: {
  user: { name: string; email: string; mustChangePassword: boolean };
  nav: AdminNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  // Close the mobile drawer on navigation (render-time state adjustment —
  // no effect, no cascading render).
  const [lastPath, setLastPath] = React.useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (drawerOpen) setDrawerOpen(false);
  }

  const logout = async () => {
    setLoggingOut(true);
    try {
      await adminApi("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // Session may already be gone — proceed to the login page either way.
    }
    window.location.href = "/admin/login";
  };

  const navList = (
    <nav aria-label="Admin sections" className="flex flex-col gap-0.5 px-3">
      {nav.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative rounded-lg px-3 py-2 text-sm transition-colors",
              active
                ? "bg-terracotta/20 font-medium text-ivory"
                : "text-cream/70 hover:bg-ivory/10 hover:text-ivory"
            )}
            aria-current={active ? "page" : undefined}
          >
            {active && (
              <span aria-hidden className="absolute top-1/2 left-0 -translate-y-1/2 rounded-full bg-saffron py-3 w-1" />
            )}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-ivory text-brown">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-y-auto bg-brown py-6 lg:flex">
        <Link href="/admin/dashboard" className="mb-6 flex items-center gap-2.5 px-6">
          <span className="flex size-9 items-center justify-center rounded-full bg-saffron/90 text-ivory">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <span>
            <span className="block font-display text-lg leading-tight text-ivory">Nangli Tirath</span>
            <span className="block text-[0.68rem] tracking-widest text-cream/60 uppercase">Admin</span>
          </span>
        </Link>
        {navList}
        <div className="mt-auto px-6 pt-8">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs text-cream/60 transition-colors hover:text-ivory"
          >
            <ExternalLink className="size-3.5" aria-hidden />
            View website
          </Link>
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-brown/60"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col overflow-y-auto bg-brown py-6">
            <div className="mb-4 flex items-center justify-between px-6">
              <span className="font-display text-lg text-ivory">Admin</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="rounded-full p-2 text-cream/70 hover:bg-ivory/10"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {navList}
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gold/25 bg-ivory/95 px-4 py-3 backdrop-blur sm:px-8">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="rounded-full border border-gold/40 p-2 text-brown lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            {user.mustChangePassword && (
              <Link
                href="/admin/change-password"
                className="inline-flex items-center gap-1.5 rounded-full bg-terracotta/10 px-3 py-1 text-xs font-medium text-terracotta"
              >
                <KeyRound className="size-3.5" aria-hidden />
                Password change required
              </Link>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-medium text-brown">{user.name}</span>
              <span className="block text-[0.7rem] text-taupe">{user.email}</span>
            </span>
            <Link
              href="/admin/change-password"
              title="Change password"
              className="rounded-full border border-gold/40 p-2 text-brown transition-colors hover:bg-cream"
            >
              <KeyRound className="size-4" aria-hidden />
              <span className="sr-only">Change password</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream disabled:opacity-55"
            >
              <LogOut className="size-4" aria-hidden />
              {loggingOut ? "Signing out…" : "Logout"}
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
