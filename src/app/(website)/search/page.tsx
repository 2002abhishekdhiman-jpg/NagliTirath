import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { SearchBox } from "@/components/search/search-box";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState, ErrorState, PageContentSkeleton } from "@/components/ui/states";
import { Pagination } from "@/components/content/pagination";
import { globalSearch } from "@/lib/services/search.service";
import { cn } from "@/lib/utils";
import { FileText, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Search",
  description: "Search history, gurus, teachings, articles, books, events and media on Nangli Tirath.",
  alternates: { canonical: "/search" },
  robots: { index: false },
};

const TABS = [
  { key: "all", label: "All" },
  { key: "pages", label: "Pages" },
  { key: "articles", label: "Articles" },
  { key: "gurus", label: "Gurus" },
  { key: "ashrams", label: "Ashrams" },
  { key: "teachings", label: "Teachings" },
  { key: "books", label: "Library" },
  { key: "events", label: "Events" },
  { key: "audio", label: "Audio" },
  { key: "video", label: "Video" },
] as const;

interface SearchPageProps {
  searchParams: Promise<{ q?: string; type?: string; page?: string }>;
}

// URL data (searchParams) is read inside a Suspense-wrapped child so the
// instant static shell stays URL-independent (Cache Components pattern).
export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: SearchPageProps) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const type = TABS.some((t) => t.key === sp.type) ? (sp.type as string) : "all";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  let outcome: Awaited<ReturnType<typeof globalSearch>> | null = null;
  let failed = false;
  if (q) {
    try {
      outcome = await globalSearch({ q, type: type as never, page, pageSize: 10 });
    } catch {
      failed = true;
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Search"
        title={
          <>
            Search <span className="text-saffron italic">Nangli Tirath</span>
          </>
        }
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
      >
        <div className="max-w-2xl">
          <SearchBox initialQuery={q} autoFocus={!q} large />
        </div>
      </PageHeader>

      <Section aria-label="Search results">
        <Container>
          {!q ? (
            <EmptyState
              title="What are you looking for?"
              description="Search across history, guru biographies, teachings, articles, books, events and media."
            />
          ) : failed ? (
            <ErrorState title="Search failed" description="The search service is unavailable right now. Please try again." />
          ) : outcome && outcome.results.length === 0 ? (
            <EmptyState
              title={`No results for “${q}”`}
              description="Check the spelling, try fewer words, or browse a section directly."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link href="/library" className="text-sm font-medium text-terracotta hover:underline">
                    Digital library →
                  </Link>
                  <Link href="/articles" className="text-sm font-medium text-terracotta hover:underline">
                    Articles →
                  </Link>
                </div>
              }
            />
          ) : (
            outcome && (
              <>
                {/* Type tabs */}
                <nav className="mb-8 flex flex-wrap gap-2" aria-label="Filter results by type">
                  {TABS.map((tab) => {
                    const count = tab.key === "all" ? outcome.meta.total : (outcome.counts[tab.key] ?? 0);
                    const active = type === tab.key;
                    return (
                      <Link
                        key={tab.key}
                        href={`/search?q=${encodeURIComponent(q)}${tab.key === "all" ? "" : `&type=${tab.key}`}`}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
                          active ? "border-brown bg-brown text-ivory" : "border-gold/45 text-brown-700 hover:bg-white"
                        )}
                      >
                        {tab.label} ({count})
                      </Link>
                    );
                  })}
                </nav>

                <p className="mb-6 text-sm text-taupe">
                  {outcome.meta.total} result{outcome.meta.total === 1 ? "" : "s"} for “{q}” ·{" "}
                  {outcome.took} ms
                </p>

                <ul className="space-y-4">
                  {outcome.results.map((result, i) => (
                    <ScrollReveal key={`${result.href}-${i}`} y={18} delay={Math.min(i * 0.03, 0.15)}>
                      <li>
                        <Link
                          href={result.href}
                          className="group flex items-start gap-4 rounded-2xl border border-gold/30 bg-white p-5 transition-all hover:border-gold/70 hover:shadow-heritage"
                        >
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cream text-gold">
                            <FileText className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <Badge tone="gold">{result.type}</Badge>
                            </span>
                            <span className="mt-1.5 block font-display text-lg text-brown transition-colors group-hover:text-terracotta">
                              {result.title}
                            </span>
                            <span className="mt-1 block text-sm leading-relaxed text-taupe">
                              {result.excerpt}
                            </span>
                          </span>
                          <ArrowRight
                            className="mt-2 size-4 shrink-0 text-taupe transition-all group-hover:translate-x-1 group-hover:text-terracotta"
                            aria-hidden
                          />
                        </Link>
                      </li>
                    </ScrollReveal>
                  ))}
                </ul>

                <Pagination
                  basePath="/search"
                  page={outcome.meta.page}
                  totalPages={outcome.meta.totalPages}
                  searchParams={{ q, type }}
                />
              </>
            )
          )}
        </Container>
      </Section>
    </>
  );
}
