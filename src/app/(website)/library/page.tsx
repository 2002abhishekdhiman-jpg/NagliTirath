import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState, PageContentSkeleton } from "@/components/ui/states";
import { Pagination } from "@/components/content/pagination";
import {
  listPublishedBooks,
  listBookCategories,
  listBookLanguages,
} from "@/lib/services/book.service";
import { excerpt } from "@/lib/utils";
import { Search, BookOpen, Download, Languages } from "lucide-react";

export const metadata: Metadata = {
  title: "Digital Library",
  description:
    "Digital library of Nangli Tirath — scriptures, books and spiritual publications searchable by title, language, category and author.",
  alternates: { canonical: "/library" },
};

interface LibraryPageProps {
  searchParams: Promise<{
    q?: string;
    page?: string;
    language?: string;
    category?: string;
    author?: string;
    sort?: string;
  }>;
}

// URL data (searchParams) is read inside a Suspense-wrapped child so the
// instant static shell stays URL-independent (Cache Components pattern).
export default function LibraryPage({ searchParams }: LibraryPageProps) {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <LibraryContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LibraryContent({ searchParams }: LibraryPageProps) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const q = sp.q?.trim();
  const language = sp.language?.trim();
  const category = sp.category?.trim();
  const author = sp.author?.trim();
  const sort = sp.sort === "title" || sp.sort === "publishedAt" ? sp.sort : "relevance";

  const [{ items, meta }, categories, languages] = await Promise.all([
    listPublishedBooks({
      page,
      pageSize: 12,
      q: q || undefined,
      language: language || undefined,
      category: category || undefined,
      author: author || undefined,
      sort,
    }),
    listBookCategories(),
    listBookLanguages(),
  ]);

  const hasFilters = Boolean(q || language || category || author);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Digital Library — Nangli Tirath",
          url: "/library",
        }}
      />

      <PageHeader
        eyebrow="Digital library"
        title={
          <>
            Scriptures &amp; <span className="text-saffron italic">publications</span>
          </>
        }
        intro="Search the catalogue by title, author, language or category. Reading and downloads are offered only where the rights holder permits."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Library" }]}
      >
        {/* Search + filters (progressive GET form — works without JS) */}
        <form method="GET" action="/library" className="max-w-3xl space-y-4" role="search">
          <div className="flex gap-2">
            <label htmlFor="library-q" className="sr-only">
              Search the library
            </label>
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-taupe" aria-hidden />
              <input
                id="library-q"
                type="search"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Search by title, author or subject…"
                className="w-full rounded-full border border-gold/45 bg-white py-3 pr-4 pl-10 text-sm text-brown placeholder:text-taupe/70 focus:border-saffron focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-brown px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-terracotta"
            >
              Search
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="sr-only" htmlFor="library-language">
              Language
            </label>
            <select
              id="library-language"
              name="language"
              defaultValue={language ?? ""}
              className="rounded-xl border border-gold/40 bg-white px-3 py-2.5 text-sm text-brown focus:border-saffron focus:outline-none"
            >
              <option value="">All languages</option>
              {languages.map((l) => (
                <option key={l} value={l}>
                  {l.toUpperCase()}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="library-category">
              Category
            </label>
            <select
              id="library-category"
              name="category"
              defaultValue={category ?? ""}
              className="rounded-xl border border-gold/40 bg-white px-3 py-2.5 text-sm text-brown focus:border-saffron focus:outline-none"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="library-sort">
              Sort by
            </label>
            <select
              id="library-sort"
              name="sort"
              defaultValue={sort}
              className="rounded-xl border border-gold/40 bg-white px-3 py-2.5 text-sm text-brown focus:border-saffron focus:outline-none"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="title">Sort: Title (A–Z)</option>
              <option value="publishedAt">Sort: Publication date</option>
            </select>
          </div>
        </form>
      </PageHeader>

      <Section aria-label="Library results">
        <Container>
          {items.length === 0 ? (
            <EmptyState
              title={hasFilters ? "No publications match your filters" : "The catalogue is being prepared"}
              description={
                hasFilters
                  ? "Try different keywords or clear the filters to browse everything."
                  : "Books and scriptures migrated from the original website will be catalogued here."
              }
              action={
                hasFilters ? (
                  <Link href="/library" className="text-sm font-medium text-terracotta hover:underline">
                    Clear filters
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-6 text-sm text-taupe">
                {meta.total} publication{meta.total === 1 ? "" : "s"}
                {hasFilters ? " matching your filters" : " in the catalogue"}
              </p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((book, i) => (
                  <ScrollReveal key={book.slug} y={32} delay={Math.min(i * 0.04, 0.24)}>
                    <Link
                      href={`/library/books/${book.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1.5 hover:shadow-heritage-lg"
                    >
                      <div className="relative aspect-2/3 overflow-hidden bg-cream">
                        <MediaImage
                          src={book.coverUrl ?? `/images/placeholders/book-cover-${(i % 4) + 1}.svg`}
                          alt={`Cover of ${book.title} — placeholder pending`}
                          fill
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 22vw"
                          className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                        />
                        {book.downloadAllowed && (
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-brown/85 px-2.5 py-1 text-[0.6rem] font-semibold tracking-wide text-ivory uppercase">
                            <Download className="size-3" aria-hidden /> PDF
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex flex-wrap gap-1.5">
                          {book.category && <Badge tone="gold">{book.category.name}</Badge>}
                          <Badge tone="muted">
                            <Languages className="size-3" aria-hidden /> {book.language.toUpperCase()}
                          </Badge>
                        </div>
                        <h2 className="mt-2 line-clamp-2 font-display text-lg leading-snug text-brown transition-colors group-hover:text-terracotta">
                          {book.title}
                        </h2>
                        {book.authorAttributed && (
                          <p className="mt-1 line-clamp-1 text-xs text-taupe">{book.authorAttributed}</p>
                        )}
                        {book.description && (
                          <p className="mt-2 line-clamp-2 text-sm text-brown-700">{excerpt(book.description, 130)}</p>
                        )}
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-medium text-terracotta">
                          <BookOpen className="size-4" aria-hidden />
                          {book.readOnline ? "Read online" : "View details"}
                        </span>
                      </div>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>
              <Pagination
                basePath="/library"
                page={meta.page}
                totalPages={meta.totalPages}
                searchParams={{ q, language, category, author, sort }}
              />
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
