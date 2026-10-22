import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pagination controls. `basePath` is the route; existing query params are
 * preserved and `page` replaced.
 */
export function Pagination({
  basePath,
  page,
  totalPages,
  searchParams,
  className,
}: {
  basePath: string;
  page: number;
  totalPages: number;
  searchParams?: Record<string, string | string[] | undefined>;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (searchParams) {
      for (const [key, value] of Object.entries(searchParams)) {
        if (key === "page") continue;
        if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
        else if (value) params.set(key, value);
      }
    }
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const pages = buildPageList(page, totalPages);

  return (
    <nav aria-label="Pagination" className={cn("mt-10 flex items-center justify-center gap-2", className)}>
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          rel="prev"
          className="inline-flex items-center gap-1 rounded-full border border-gold/45 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream"
        >
          <ChevronLeft className="size-4" aria-hidden /> Previous
        </Link>
      ) : (
        <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-full border border-gold/25 px-4 py-2 text-sm text-taupe/60">
          <ChevronLeft className="size-4" aria-hidden /> Previous
        </span>
      )}

      <ul className="hidden items-center gap-1.5 sm:flex">
        {pages.map((p, i) =>
          p === "…" ? (
            <li key={`gap-${i}`} className="px-1 text-sm text-taupe">
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={href(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-full text-sm transition-colors",
                  p === page
                    ? "bg-brown text-ivory"
                    : "border border-gold/40 text-brown hover:bg-cream"
                )}
              >
                {p}
              </Link>
            </li>
          )
        )}
      </ul>

      <span className="text-sm text-taupe sm:hidden">
        Page {page} of {totalPages}
      </span>

      {page < totalPages ? (
        <Link
          href={href(page + 1)}
          rel="next"
          className="inline-flex items-center gap-1 rounded-full border border-gold/45 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream"
        >
          Next <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-full border border-gold/25 px-4 py-2 text-sm text-taupe/60">
          Next <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}

function buildPageList(page: number, totalPages: number): Array<number | "…"> {
  const out: Array<number | "…"> = [];
  const push = (n: number) => {
    if (!out.includes(n)) out.push(n);
  };
  push(1);
  if (page > 3) out.push("…");
  for (let p = Math.max(2, page - 1); p <= Math.min(totalPages - 1, page + 1); p += 1) push(p);
  if (page < totalPages - 2) out.push("…");
  if (totalPages > 1) push(totalPages);
  return out.sort((a, b) => (a === "…" ? 1 : b === "…" ? -1 : (a as number) - (b as number)));
}
