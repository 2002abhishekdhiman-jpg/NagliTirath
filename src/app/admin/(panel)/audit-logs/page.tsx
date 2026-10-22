import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/context";
import { listAuditLogs } from "@/lib/audit";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/section";
import { EmptyState } from "@/components/ui/states";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Audit Logs" };

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("audit.read");
  const sp = await searchParams;
  const flat = Object.fromEntries(
    Object.entries(sp).flatMap(([k, v]) =>
      typeof v === "string" ? [[k, v]] : Array.isArray(v) && typeof v[0] === "string" ? [[k, v[0]]] : []
    )
  ) as Record<string, string>;

  const page = Math.max(1, Number(flat.page ?? 1) || 1);
  const { items, meta } = await listAuditLogs({
    page,
    pageSize: 25,
    actor: flat.actor || undefined,
    action: flat.action || undefined,
    resourceType: flat.resourceType || undefined,
  });

  const filterLink = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { ...flat, ...patch };
    for (const [k, v] of Object.entries(merged)) {
      if (v && k !== "page") params.set(k, v);
    }
    const qs = params.toString();
    return `/admin/audit-logs${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-brown">Audit Logs</h1>
        <p className="mt-1 text-sm text-taupe">
          Every administrative action is recorded with actor, resource and timestamp.
        </p>
      </div>

      <form method="get" action="/admin/audit-logs" className="grid gap-3 sm:grid-cols-4">
        <input
          type="search"
          name="actor"
          defaultValue={flat.actor ?? ""}
          placeholder="Actor email"
          aria-label="Filter by actor"
          className="rounded-full border border-gold/40 bg-white px-4 py-2 text-sm focus:border-saffron focus:outline-none"
        />
        <input
          type="search"
          name="action"
          defaultValue={flat.action ?? ""}
          placeholder="Action (e.g. page.update)"
          aria-label="Filter by action"
          className="rounded-full border border-gold/40 bg-white px-4 py-2 text-sm focus:border-saffron focus:outline-none"
        />
        <input
          type="search"
          name="resourceType"
          defaultValue={flat.resourceType ?? ""}
          placeholder="Resource type (e.g. page)"
          aria-label="Filter by resource type"
          className="rounded-full border border-gold/40 bg-white px-4 py-2 text-sm focus:border-saffron focus:outline-none"
        />
        <button type="submit" className="rounded-full border border-gold/60 px-4 py-2 text-sm text-brown hover:bg-cream">
          Filter
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState title="No audit entries" description="Actions performed in the admin will appear here." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-heritage">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead>
              <tr className="border-b border-gold/25 bg-cream/60 text-xs tracking-wide text-taupe uppercase">
                <th scope="col" className="px-4 py-3 font-semibold">When</th>
                <th scope="col" className="px-4 py-3 font-semibold">Actor</th>
                <th scope="col" className="px-4 py-3 font-semibold">Action</th>
                <th scope="col" className="px-4 py-3 font-semibold">Resource</th>
                <th scope="col" className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {items.map((log) => (
                <tr key={log.id} className="hover:bg-cream/40">
                  <td className="px-4 py-3 text-xs whitespace-nowrap text-taupe">{formatDateTime(log.createdAt)}</td>
                  <td className="px-4 py-3 text-brown-700">{log.actorEmail ?? "system"}</td>
                  <td className="px-4 py-3">
                    <Link href={filterLink({ action: log.action })} className="font-mono text-xs text-terracotta hover:underline">
                      {log.action}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={filterLink({ resourceType: log.resourceType })} className="hover:underline">
                      <Badge tone="gold">{log.resourceType}</Badge>
                    </Link>
                  </td>
                  <td className="max-w-72 truncate px-4 py-3 font-mono text-xs text-taupe">
                    {log.metadata ? JSON.stringify(log.metadata) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav aria-label="Pagination" className="flex items-center justify-center gap-3 text-sm">
        {meta.page > 1 ? (
          <Link href={filterLink({ page: String(meta.page - 1) })} className="rounded-full border border-gold/60 px-4 py-2 text-brown hover:bg-cream">
            ← Previous
          </Link>
        ) : null}
        <span className="text-taupe">
          Page {meta.page} of {Math.max(1, meta.totalPages)} · {meta.total} entries
        </span>
        {meta.page < meta.totalPages ? (
          <Link href={filterLink({ page: String(meta.page + 1) })} className="rounded-full border border-gold/60 px-4 py-2 text-brown hover:bg-cream">
            Next →
          </Link>
        ) : null}
      </nav>
    </div>
  );
}
