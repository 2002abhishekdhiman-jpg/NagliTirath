import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth/context";
import { listUsers } from "@/lib/services/user.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { Badge } from "@/components/ui/section";
import { DeleteButton } from "@/components/admin/delete-button";
import { formatDate, cn } from "@/lib/utils";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Users" };

const STATUSES = ["ALL", "ACTIVE", "SUSPENDED"] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePermission("users.manage");
  const sp = flatSearchParams(await searchParams);
  const query = parseListParams({ ...sp, status: undefined });
  const status = (sp.status as string) ?? "ALL";
  const { items, meta } = await listUsers({ ...query, status });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-brown">Users</h1>
          <p className="mt-1 text-sm text-taupe">{meta.total} account{meta.total === 1 ? "" : "s"}.</p>
        </div>
        <Link
          href="/admin/users/new"
          className="inline-flex items-center gap-2 rounded-full bg-saffron px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-terracotta"
        >
          <Plus className="size-4" aria-hidden />
          New user
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {STATUSES.map((s) => {
          const params = new URLSearchParams();
          if (s !== "ALL") params.set("status", s);
          const qs = params.toString();
          return (
            <Link
              key={s}
              href={`/admin/users${qs ? `?${qs}` : ""}`}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold tracking-wide uppercase transition-colors",
                status === s ? "border-brown bg-brown text-ivory" : "border-gold/45 text-brown-700 hover:bg-white"
              )}
            >
              {s}
            </Link>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-heritage">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead>
            <tr className="border-b border-gold/25 bg-cream/60 text-xs tracking-wide text-taupe uppercase">
              <th scope="col" className="px-4 py-3 font-semibold">User</th>
              <th scope="col" className="px-4 py-3 font-semibold">Roles</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold">Last login</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold/15">
            {items.map((user) => {
              const isSelf = user.id === ctx.user.id;
              return (
                <tr key={user.id} className="hover:bg-cream/40">
                  <td className="px-4 py-3">
                    <span className="block font-medium text-brown">
                      {user.name}
                      {isSelf && <span className="ml-2 text-xs text-taupe">(you)</span>}
                    </span>
                    <span className="block text-xs text-taupe">{user.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1">
                      {user.roles.map((r) => (
                        <Badge key={r.role.key} tone="gold">
                          {r.role.name}
                        </Badge>
                      ))}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={user.status === "ACTIVE" ? "green" : "muted"}>{user.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-taupe">
                    {user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/users/${user.id}`}
                        className="rounded-full border border-gold/50 px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
                      >
                        Edit
                      </Link>
                      {!isSelf && (
                        <DeleteButton
                          apiPath={`/api/v1/admin/users/${user.id}`}
                          label="Delete"
                          confirmMessage={`Delete ${user.email}? Their sessions are revoked immediately.`}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
