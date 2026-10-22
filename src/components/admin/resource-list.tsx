import * as React from "react";
import Link from "next/link";
import { Plus, Pencil, ExternalLink } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/section";
import { EmptyState } from "@/components/ui/states";
import { DeleteButton } from "@/components/admin/delete-button";
import type { ResourceConfig } from "@/components/admin/types";

/**
 * Generic admin list: server-rendered table over any resource config.
 * Search + status filtering use plain GET forms (progressive, linkable);
 * destructive actions are the only client-side pieces.
 */

export interface ListMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Resolve a possibly dotted column key (e.g. "_count.images") on a row. */
function cellValue(row: Record<string, unknown>, key: string): unknown {
  let value: unknown = row;
  for (const part of key.split(".")) {
    if (value === null || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function statusTone(status: string): "green" | "saffron" | "muted" | "gold" {
  if (status === "PUBLISHED") return "green";
  if (status === "DRAFT") return "saffron";
  if (status === "CANCELLED") return "muted";
  return "gold";
}

export function ResourceList({
  config,
  rows,
  meta,
  searchParams,
  canCreate,
  canDelete,
  newHref,
}: {
  config: ResourceConfig;
  rows: Array<Record<string, unknown>>;
  meta: ListMeta;
  searchParams: Record<string, string | undefined>;
  canCreate: boolean;
  canDelete: boolean;
  newHref?: string;
}) {
  const q = searchParams.q ?? "";
  const status = searchParams.status ?? "ALL";
  const statusTabs = config.statuses ?? [];

  const pageLink = (next: { q?: string; status?: string; page?: number }) => {
    const params = new URLSearchParams();
    const qq = next.q ?? q;
    const ss = next.status ?? status;
    const pp = next.page ?? 1;
    if (qq) params.set("q", qq);
    if (ss && ss !== "ALL") params.set("status", ss);
    if (pp > 1) params.set("page", String(pp));
    const qs = params.toString();
    return `${config.basePath}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-brown">{config.title}</h1>
          <p className="mt-1 text-sm text-taupe">
            {meta.total} total · page {meta.page} of {Math.max(1, meta.totalPages)}
          </p>
        </div>
        {canCreate && (
          <Link
            href={newHref ?? `${config.basePath}/new`}
            className="inline-flex items-center gap-2 rounded-full bg-saffron px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-terracotta"
          >
            <Plus className="size-4" aria-hidden />
            New {config.singular}
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form method="get" action={config.basePath} className="flex flex-1 min-w-64 gap-2">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={`Search ${config.title.toLowerCase()}…`}
            aria-label={`Search ${config.title}`}
            className="w-full rounded-full border border-gold/40 bg-white px-4 py-2 text-sm text-brown placeholder:text-taupe/70 focus:border-saffron focus:outline-none"
          />
          {status !== "ALL" && <input type="hidden" name="status" value={status} />}
          <button
            type="submit"
            className="rounded-full border border-gold/60 px-4 py-2 text-sm font-medium text-brown transition-colors hover:bg-cream"
          >
            Search
          </button>
        </form>
        {statusTabs.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
            {["ALL", ...statusTabs].map((s) => (
              <Link
                key={s}
                href={pageLink({ status: s, page: 1 })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold tracking-wide uppercase transition-colors",
                  status === s
                    ? "border-brown bg-brown text-ivory"
                    : "border-gold/45 text-brown-700 hover:bg-white"
                )}
              >
                {s}
              </Link>
            ))}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={q || status !== "ALL" ? "No results match these filters" : `No ${config.title.toLowerCase()} yet`}
          description={
            q || status !== "ALL"
              ? "Try clearing the search or choosing a different status."
              : `Create the first ${config.singular} to get started.`
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gold/30 bg-white shadow-heritage">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-gold/25 bg-cream/60 text-xs tracking-wide text-taupe uppercase">
                {config.columns.map((col) => (
                  <th key={col.key} scope="col" className="px-4 py-3 font-semibold">
                    {col.label}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {rows.map((row) => {
                const id = String(row.id ?? "");
                const viewHref = config.viewHref?.(row) ?? null;
                return (
                  <tr key={id} className="transition-colors hover:bg-cream/40">
                    {config.columns.map((col) => (
                      <td key={col.key} className="max-w-72 truncate px-4 py-3 text-brown-700">
                        {typeof cellValue(row, col.key) === "boolean" ? (
                          <Badge tone={cellValue(row, col.key) ? "green" : "muted"}>{cellValue(row, col.key) ? "Yes" : "No"}</Badge>
                        ) : col.key === "status" ? (
                          <Badge tone={statusTone(String(row.status ?? ""))}>{String(row.status ?? "—")}</Badge>
                        ) : col.key.toLowerCase().includes("updated") ||
                          col.key.toLowerCase().includes("created") ||
                          col.key.toLowerCase().includes("deleted") ? (
                          <span className="text-xs text-taupe">{formatDate(cellValue(row, col.key) as string)}</span>
                        ) : (
                          (cellValue(row, col.key) as React.ReactNode) ?? <span className="text-taupe">—</span>
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {viewHref && (
                          <Link
                            href={viewHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-gold/50 px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
                          >
                            <ExternalLink className="size-3.5" aria-hidden />
                            View
                          </Link>
                        )}
                        <Link
                          href={`${config.basePath}/${encodeURIComponent(id)}`}
                          className="inline-flex items-center gap-1 rounded-full border border-gold/50 px-3 py-1.5 text-xs font-medium text-brown transition-colors hover:bg-cream"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Edit
                        </Link>
                        {canDelete && !row.deletedAt && (
                          <DeleteButton
                            apiPath={`${config.apiBase}/${encodeURIComponent(id)}`}
                            confirmMessage={`Delete this ${config.singular}? You will be able to restore it from the trash.`}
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
      )}

      {meta.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-3">
          {meta.page > 1 ? (
            <Link
              href={pageLink({ page: meta.page - 1 })}
              className="rounded-full border border-gold/60 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream"
            >
              ← Previous
            </Link>
          ) : (
            <span className="rounded-full border border-gold/20 px-4 py-2 text-sm text-taupe/60">← Previous</span>
          )}
          <span className="text-sm text-taupe">
            Page {meta.page} of {Math.max(1, meta.totalPages)}
          </span>
          {meta.page < meta.totalPages ? (
            <Link
              href={pageLink({ page: meta.page + 1 })}
              className="rounded-full border border-gold/60 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream"
            >
              Next →
            </Link>
          ) : (
            <span className="rounded-full border border-gold/20 px-4 py-2 text-sm text-taupe/60">Next →</span>
          )}
        </nav>
      )}
    </div>
  );
}
