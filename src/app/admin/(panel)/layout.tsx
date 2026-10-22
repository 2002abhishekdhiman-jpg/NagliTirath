import * as React from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/context";
import { can, ADMIN_NAV } from "@/lib/permissions";
import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/states";

/**
 * Protected admin shell.
 *
 * With Cache Components enabled, reading `cookies()` must sit behind a
 * `<Suspense>` boundary. The layout itself stays static (the fallback
 * skeleton), while `AdminGate` verifies the real session, role and
 * permissions server-side before the shell — and the page content passed
 * through as `children` — streams in behind the boundary.
 *
 * The optimistic cookie gate lives in proxy.ts; it is never the
 * authorization boundary.
 */
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminPanelSkeleton />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

// The whole admin area is per-session and per-URL dynamic (session cookie +
// params/searchParams on every screen) — there is no URL-independent shell
// worth instantiating. Opts these routes out of instant-navigation
// validation (Next.js 16); authorization is unaffected.
export const instant = false;

async function AdminGate({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/admin/login");

  const nav = ADMIN_NAV.filter((item) => can(ctx.permissions, ctx.roleKeys, item.permission)).map(
    ({ href, label }) => ({ href, label })
  );

  return (
    <AdminShell user={ctx.user} nav={nav}>
      {children}
    </AdminShell>
  );
}

function AdminPanelSkeleton() {
  return (
    <div className="min-h-screen bg-ivory" aria-label="Loading admin">
      <div className="lg:pl-64">
        <div className="flex items-center justify-between border-b border-gold/25 px-8 py-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
        <main className="mx-auto flex max-w-6xl flex-col gap-6 px-8 py-8">
          <Skeleton className="h-9 w-56" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </main>
      </div>
    </div>
  );
}
