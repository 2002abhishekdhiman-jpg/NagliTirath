import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/auth/context";
import { listMedia } from "@/lib/services/media.service";
import { parseListParams, flatSearchParams } from "@/lib/admin-params";
import { MediaManager } from "@/components/admin/media-manager";
import { cn } from "@/lib/utils";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Media Manager" };

const KINDS = ["ALL", "IMAGE", "AUDIO", "VIDEO", "DOCUMENT"] as const;

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermission("media.manage");
  const sp = flatSearchParams(await searchParams);
  const query = parseListParams({ ...sp, status: undefined });
  const kind = (sp.kind as string) ?? "ALL";
  const { items, meta } = await listMedia({
    ...query,
    kind: KINDS.includes(kind as (typeof KINDS)[number]) ? kind : "ALL",
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-brown">Media Manager</h1>
          <p className="mt-1 text-sm text-taupe">
            {meta.total} file{meta.total === 1 ? "" : "s"} in the library.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by kind">
          {KINDS.map((k) => {
            const params = new URLSearchParams();
            if (k !== "ALL") params.set("kind", k);
            if (sp.q) params.set("q", sp.q);
            const qs = params.toString();
            return (
              <Link
                key={k}
                href={`/admin/media${qs ? `?${qs}` : ""}`}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold tracking-wide uppercase transition-colors",
                  kind === k
                    ? "border-brown bg-brown text-ivory"
                    : "border-gold/45 text-brown-700 hover:bg-white"
                )}
              >
                {k}
              </Link>
            );
          })}
        </div>
      </div>

      <form method="get" action="/admin/media" className="flex max-w-md gap-2">
        {kind !== "ALL" && <input type="hidden" name="kind" value={kind} />}
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search filenames…"
          aria-label="Search media"
          className="w-full rounded-full border border-gold/40 bg-white px-4 py-2 text-sm focus:border-saffron focus:outline-none"
        />
        <button type="submit" className="rounded-full border border-gold/60 px-4 py-2 text-sm text-brown hover:bg-cream">
          Search
        </button>
      </form>

      <MediaManager
        initialItems={items as unknown as Array<{
          id: string;
          key: string;
          filename: string;
          mimeType: string;
          sizeBytes: number;
          kind: string;
          alt: string | null;
          caption: string | null;
          isPublic: boolean;
          createdAt: string;
        }>}
        page={meta.page}
        totalPages={meta.totalPages}
        kind={kind}
        q={sp.q ?? ""}
      />
    </div>
  );
}
