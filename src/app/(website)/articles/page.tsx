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
import { listPublishedArticles, listArticleCategories } from "@/lib/services/article.service";
import { excerpt, formatDate, cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Articles & Writings",
  description:
    "Spiritual articles, historical writings and blog content from Nangli Tirath — migrated from the original website and organised by category.",
  alternates: { canonical: "/articles" },
};

interface ArticlesPageProps {
  searchParams: Promise<{ q?: string; page?: string; category?: string; tag?: string }>;
}

// URL data (searchParams) is read inside a Suspense-wrapped child so the
// instant static shell stays URL-independent (Cache Components pattern).
export default function ArticlesPage({ searchParams }: ArticlesPageProps) {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <ArticlesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ArticlesContent({ searchParams }: ArticlesPageProps) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const q = sp.q?.trim();
  const category = sp.category?.trim();

  const [{ items, meta }, categories] = await Promise.all([
    listPublishedArticles({ page, pageSize: 9, q: q || undefined, category: category || undefined }),
    listArticleCategories(),
  ]);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Articles — Nangli Tirath",
          url: "/articles",
        }}
      />

      <PageHeader
        eyebrow="Articles"
        title={
          <>
            Articles &amp; <span className="text-saffron italic">writings</span>
          </>
        }
        intro="Historical and spiritual articles preserved from the original website, organised by category."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Articles" }]}
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          <Link
            href="/articles"
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
              !category ? "border-brown bg-brown text-ivory" : "border-gold/45 text-brown-700 hover:bg-white"
            )}
          >
            All
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/articles?category=${encodeURIComponent(cat.slug)}`}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
                category === cat.slug
                  ? "border-brown bg-brown text-ivory"
                  : "border-gold/45 text-brown-700 hover:bg-white"
              )}
            >
              {cat.name} ({cat._count.articles})
            </Link>
          ))}
        </div>
      </PageHeader>

      <Section aria-label="Articles list">
        <Container>
          {items.length === 0 ? (
            <EmptyState
              title={q || category ? "No articles match these filters" : "No published articles yet"}
              description={
                q || category
                  ? "Try clearing the filters to browse everything."
                  : "Articles migrated from the original website will appear here once published."
              }
              action={
                q || category ? (
                  <Link href="/articles" className="text-sm font-medium text-terracotta hover:underline">
                    Clear filters
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {items.map((article, i) => (
                  <ScrollReveal key={article.slug} y={32} delay={Math.min(i * 0.05, 0.25)}>
                    <Link
                      href={`/articles/${article.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage-lg"
                    >
                      <div className="relative aspect-16/10 overflow-hidden">
                        <MediaImage
                          src={article.coverUrl ?? "/images/placeholders/gallery-2.svg"}
                          alt={`${article.title} — cover placeholder`}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          {article.category && <Badge tone="gold">{article.category.name}</Badge>}
                          {article.publishedAt && (
                            <span className="text-xs text-taupe">{formatDate(article.publishedAt)}</span>
                          )}
                        </div>
                        <h2 className="mt-2.5 font-display text-xl leading-snug text-brown transition-colors group-hover:text-terracotta">
                          {article.title}
                        </h2>
                        {article.excerpt && (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brown-700">
                            {article.excerpt}
                          </p>
                        )}
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-terracotta">
                          Read article →
                        </span>
                      </div>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>
              <Pagination
                basePath="/articles"
                page={meta.page}
                totalPages={meta.totalPages}
                searchParams={{ q, category }}
              />
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
