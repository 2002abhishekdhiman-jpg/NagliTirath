import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/context";
import { listContactSubmissions } from "@/lib/services/contact.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { Badge } from "@/components/ui/section";
import { EmptyState } from "@/components/ui/states";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Contact submissions" };

const STATUSES = ["ALL", "NEW", "READ", "REPLIED", "SPAM"] as const;

function statusTone(status: string) {
  if (status === "NEW") return "saffron";
  if (status === "REPLIED") return "green";
  if (status === "SPAM") return "muted";
  return "gold";
}

export default async function AdminContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("contact.manage");
  const sp = flatSearchParams(await searchParams);
  const query = parseListParams({ ...sp, status: undefined });
  const status = (sp.status as string) ?? "ALL";
  const { items, meta } = await listContactSubmissions({ ...query, status });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-brown">Contact submissions</h1>
        <p className="mt-1 text-sm text-taupe">{meta.total} message{meta.total === 1 ? "" : "s"} in the inbox.</p>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
        {STATUSES.map((s) => {
          const params = new URLSearchParams();
          if (s !== "ALL") params.set("status", s);
          if (sp.q) params.set("q", sp.q);
          const qs = params.toString();
          return (
            <Link
              key={s}
              href={`/admin/contact-submissions${qs ? `?${qs}` : ""}`}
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

      {items.length === 0 ? (
        <EmptyState title="No submissions" description="Messages sent through the contact form will appear here." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-heritage">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-gold/25 bg-cream/60 text-xs tracking-wide text-taupe uppercase">
                <th scope="col" className="px-4 py-3 font-semibold">From</th>
                <th scope="col" className="px-4 py-3 font-semibold">Subject</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Received</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-cream/40">
                  <td className="px-4 py-3">
                    <span className="block font-medium text-brown">{row.name}</span>
                    <span className="block text-xs text-taupe">{row.email}</span>
                  </td>
                  <td className="max-w-72 truncate px-4 py-3 text-brown-700">{row.subject}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-taupe">{formatDate(row.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/contact-submissions/${row.id}`}
                      className="rounded-full border border-gold/50 px-4 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-3 text-sm">
          {meta.page > 1 ? (
            <Link href={`/admin/contact-submissions?page=${meta.page - 1}${status !== "ALL" ? `&status=${status}` : ""}`} className="rounded-full border border-gold/60 px-4 py-2 text-brown hover:bg-cream">
              ← Previous
            </Link>
          ) : null}
          <span className="text-taupe">Page {meta.page} of {Math.max(1, meta.totalPages)}</span>
          {meta.page < meta.totalPages ? (
            <Link href={`/admin/contact-submissions?page=${meta.page + 1}${status !== "ALL" ? `&status=${status}` : ""}`} className="rounded-full border border-gold/60 px-4 py-2 text-brown hover:bg-cream">
              Next →
            </Link>
          ) : null}
        </nav>
      )}
    </div>
  );
}
