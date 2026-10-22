import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedArticle } from "@/lib/services/article.service";
import { formatDate, absoluteUrl, excerpt } from "@/lib/utils";
import { ChevronLeft, UserRound, Clock } from "lucide-react";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) return { title: "Article not found" };
  return {
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt ?? excerpt(article.body, 160),
    alternates: { canonical: `/articles/${article.slug}` },
    openGraph: {
      type: "article",
      title: article.title,
      publishedTime: article.publishedAt?.toISOString(),
      authors: article.authorName ? [article.authorName] : undefined,
      images: article.coverUrl ? [absoluteUrl(article.coverUrl)] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.excerpt ?? undefined,
          url: `/articles/${article.slug}`,
          datePublished: article.publishedAt?.toISOString(),
          dateModified: article.updatedAt.toISOString(),
          author: article.authorName ? { "@type": "Person", name: article.authorName } : undefined,
          publisher: { "@type": "Organization", name: "Nangli Tirath" },
          image: article.coverUrl ? [absoluteUrl(article.coverUrl)] : undefined,
        }}
      />

      <PageHeader
        eyebrow="Article"
        title={article.title}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Articles", href: "/articles" },
          { label: article.title },
        ]}
      >
        <div className="flex flex-wrap items-center gap-3 text-sm text-taupe">
          {article.category && (
            <Link href={`/articles?category=${article.category.slug}`}>
              <Badge tone="gold">{article.category.name}</Badge>
            </Link>
          )}
          {article.publishedAt && (
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-gold" aria-hidden />
              {formatDate(article.publishedAt)}
            </span>
          )}
          {article.authorName && (
            <span className="flex items-center gap-1.5">
              <UserRound className="size-3.5 text-gold" aria-hidden />
              {article.authorName}
            </span>
          )}
          {article.readingMinutes && <span>{article.readingMinutes} min read</span>}
        </div>
      </PageHeader>

      <Section aria-label="Article content">
        <Container className="mx-auto max-w-3xl">
          {article.coverUrl && (
            <ScrollReveal y={30}>
              <figure className="mb-10 overflow-hidden rounded-[2rem] shadow-heritage">
                <MediaImage
                  src={article.coverUrl}
                  alt={article.excerpt ?? article.title}
                  className="aspect-16/9 w-full"
                  sizes="(max-width: 768px) 100vw, 720px"
                />
              </figure>
            </ScrollReveal>
          )}

          <ScrollReveal y={26}>
            <article>
              <Prose html={article.body} lang={article.language === "hi" ? "hi" : "en"} />
            </article>
          </ScrollReveal>

          {article.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              {article.tags.map((tag) => (
                <Link
                  key={tag.slug}
                  href={`/articles?q=${encodeURIComponent(tag.name)}`}
                  className="rounded-full border border-gold/40 px-3 py-1 text-xs font-medium text-brown-700 transition-colors hover:bg-cream"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          {article.related.length > 0 && (
            <ScrollReveal y={24}>
              <section className="mt-12 border-t border-gold/30 pt-8" aria-label="Related articles">
                <h2 className="font-display text-xl text-brown">Related articles</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {article.related.map((r) => (
                    <Link
                      key={r.slug}
                      href={`/articles/${r.slug}`}
                      className="group rounded-2xl border border-gold/30 bg-cream/50 p-4 transition-all hover:border-gold/70 hover:shadow-heritage"
                    >
                      <span className="line-clamp-2 font-medium text-brown transition-colors group-hover:text-terracotta">
                        {r.title}
                      </span>
                      {r.publishedAt && (
                        <span className="mt-1 block text-xs text-taupe">{formatDate(r.publishedAt)}</span>
                      )}
                    </Link>
                  ))}
                </div>
              </section>
            </ScrollReveal>
          )}

          <div className="mt-10">
            <Link
              href="/articles"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-taupe hover:text-brown"
            >
              <ChevronLeft className="size-4" aria-hidden /> All articles
            </Link>
          </div>
        </Container>
      </Section>
    </>
  );
}
