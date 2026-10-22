import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState, PageContentSkeleton } from "@/components/ui/states";
import { Pagination } from "@/components/content/pagination";
import { listPublishedTeachings } from "@/lib/services/teaching.service";
import { excerpt } from "@/lib/utils";
import { Search } from "lucide-react";

export const metadata: Metadata = {
  title: "Spiritual Teachings",
  description:
    "Spiritual teachings from Nangli Tirath — discourses and written teachings attributed to the saints of Nangli Dham.",
  alternates: { canonical: "/teachings" },
};

interface TeachingsPageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

// URL data (searchParams) is read inside a Suspense-wrapped child so the
// instant static shell stays URL-independent (Cache Components pattern).
export default function TeachingsPage({ searchParams }: TeachingsPageProps) {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <TeachingsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TeachingsContent({ searchParams }: TeachingsPageProps) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const q = sp.q?.trim();

  const { items, meta } = await listPublishedTeachings({
    page,
    pageSize: 9,
    q: q || undefined,
  });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Spiritual Teachings — Nangli Tirath",
          url: "/teachings",
        }}
      />

      <PageHeader
        eyebrow="Teachings"
        title={
          <>
            Spiritual <span className="text-saffron italic">teachings</span>
          </>
        }
        intro="Discourses and written teachings, each attributed to its source. Use search to find a theme or a saint."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Teachings" }]}
      >
        <form method="GET" action="/teachings" className="flex max-w-lg gap-2" role="search">
          <label htmlFor="teaching-q" className="sr-only">
            Search teachings
          </label>
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-taupe" aria-hidden />
            <input
              id="teaching-q"
              type="search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search teachings…"
              className="w-full rounded-full border border-gold/45 bg-white py-2.5 pr-4 pl-10 text-sm text-brown placeholder:text-taupe/70 focus:border-saffron focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-brown px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta"
          >
            Search
          </button>
        </form>
      </PageHeader>

      <Section aria-label="Teachings list">
        <Container>
          {items.length === 0 ? (
            <EmptyState
              title={q ? `No teachings match “${q}”` : "No published teachings yet"}
              description={
                q
                  ? "Try a different word, or clear the search to browse everything."
                  : "Teachings migrated from the original website will appear here once published."
              }
              action={
                q ? (
                  <Link href="/teachings" className="text-sm font-medium text-terracotta hover:underline">
                    Clear search
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {items.map((teaching, i) => (
                  <ScrollReveal key={teaching.slug} y={32} delay={Math.min(i * 0.05, 0.25)}>
                    <Link
                      href={`/teachings/${teaching.slug}`}
                      className="group flex h-full flex-col rounded-3xl border border-gold/30 bg-white p-6 shadow-heritage transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage-lg"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="gold">{teaching.language.toUpperCase()}</Badge>
                        {teaching.isFeatured && <Badge tone="saffron">Featured</Badge>}
                      </div>
                      <h2 className="mt-3 font-display text-xl leading-snug text-brown transition-colors group-hover:text-terracotta">
                        {teaching.title}
                      </h2>
                      {teaching.guru && (
                        <p className="mt-1 text-xs text-taupe">
                          {teaching.guru.title ? `${teaching.guru.title} · ` : ""}
                          {teaching.guru.name}
                        </p>
                      )}
                      {teaching.summary && (
                        <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-brown-700">
                          {excerpt(teaching.summary, 200)}
                        </p>
                      )}
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-terracotta">
                        Read teaching →
                      </span>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>
              <Pagination
                basePath="/teachings"
                page={meta.page}
                totalPages={meta.totalPages}
                searchParams={{ q }}
              />
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
