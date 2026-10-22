import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { getPublishedBook } from "@/lib/services/book.service";
import { BookOpen, Download, ChevronLeft, Languages, UserRound, Calendar } from "lucide-react";

interface BookPageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const { slug } = await params;
  const book = await getPublishedBook(slug);
  if (!book) return { title: "Publication not found" };
  return {
    title: book.seoTitle ?? `${book.title} — Digital Library`,
    description: book.seoDescription ?? undefined,
    alternates: { canonical: `/library/books/${book.slug}` },
  };
}

export default async function BookDetailPage({ params }: BookPageProps) {
  const { slug } = await params;
  const book = await getPublishedBook(slug);
  if (!book) notFound();

  const isPdf = book.fileUrl?.toLowerCase().endsWith(".pdf");

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Book",
          name: book.title,
          author: book.authorAttributed ? { "@type": "Person", name: book.authorAttributed } : undefined,
          inLanguage: book.language,
          numberOfPages: book.pageCount ?? undefined,
          datePublished: book.publishedYear ? String(book.publishedYear) : undefined,
          url: `/library/books/${book.slug}`,
        }}
      />

      <PageHeader
        eyebrow="Digital library"
        title={book.title}
        intro={book.authorAttributed ?? undefined}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Library", href: "/library" },
          { label: book.title },
        ]}
      >
        <div className="flex flex-wrap items-center gap-2">
          {book.category && <Badge tone="gold">{book.category.name}</Badge>}
          <Badge tone="muted">
            <Languages className="size-3" aria-hidden /> {book.language.toUpperCase()}
          </Badge>
          {book.publishedYear && (
            <Badge tone="muted">
              <Calendar className="size-3" aria-hidden /> {book.publishedYear}
            </Badge>
          )}
        </div>
      </PageHeader>

      <Section aria-label="Publication details">
        <Container className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <ScrollReveal y={32}>
            <div className="sticky top-28 mx-auto max-w-xs">
              <div className="overflow-hidden rounded-2xl shadow-heritage-lg">
                <MediaImage
                  src={book.coverUrl ?? "/images/placeholders/book-cover-1.svg"}
                  alt={`Cover of ${book.title} — placeholder pending`}
                  className="aspect-2/3 w-full"
                  sizes="320px"
                />
              </div>

              <div className="mt-5 space-y-3">
                {book.fileUrl && book.readOnline && (
                  <a
                    href={book.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-saffron px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-terracotta"
                  >
                    <BookOpen className="size-4" aria-hidden />
                    {isPdf ? "Read online" : "Open publication"}
                  </a>
                )}
                {book.fileUrl && book.downloadAllowed && (
                  <a
                    href={book.fileUrl}
                    download
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-gold/60 px-6 py-3 text-sm font-medium text-brown transition-colors hover:bg-cream"
                  >
                    <Download className="size-4" aria-hidden />
                    Download{isPdf ? " PDF" : ""}
                  </a>
                )}
                {!book.fileUrl && (
                  <p className="rounded-2xl border border-gold/40 bg-cream/70 p-4 text-xs text-taupe">
                    The digital file for this publication has not been uploaded yet. It will appear
                    here once added by an administrator.
                  </p>
                )}
                {book.fileUrl && !book.downloadAllowed && (
                  <p className="text-xs text-taupe">
                    Download is disabled for this publication — reading online only, as permitted by
                    the rights holder.
                  </p>
                )}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal y={28} delay={0.06}>
            <article>
              <dl className="mb-8 grid gap-3 rounded-3xl border border-gold/30 bg-cream/60 p-6 text-sm sm:grid-cols-2">
                {book.authorAttributed && (
                  <div>
                    <dt className="flex items-center gap-1.5 text-taupe">
                      <UserRound className="size-3.5 text-gold" aria-hidden /> Author / attributed source
                    </dt>
                    <dd className="mt-1 font-medium text-brown">{book.authorAttributed}</dd>
                  </div>
                )}
                <div>
                  <dt className="flex items-center gap-1.5 text-taupe">
                    <Languages className="size-3.5 text-gold" aria-hidden /> Language
                  </dt>
                  <dd className="mt-1 font-medium text-brown">{book.language.toUpperCase()}</dd>
                </div>
                {book.publishedYear && (
                  <div>
                    <dt className="flex items-center gap-1.5 text-taupe">
                      <Calendar className="size-3.5 text-gold" aria-hidden /> Published
                    </dt>
                    <dd className="mt-1 font-medium text-brown">{book.publishedYear}</dd>
                  </div>
                )}
                {book.pageCount && (
                  <div>
                    <dt className="text-taupe">Pages</dt>
                    <dd className="mt-1 font-medium text-brown">{book.pageCount}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-taupe">Availability</dt>
                  <dd className="mt-1 font-medium text-brown">
                    {book.readOnline ? "Read online" : "Catalogue entry"}
                    {book.downloadAllowed ? " · Download allowed" : ""}
                  </dd>
                </div>
              </dl>

              <h2 className="font-display text-xl text-brown">About this publication</h2>
              <div className="mt-3">
                <Prose html={book.description} />
                {!book.description && (
                  <p className="text-sm text-taupe">
                    A description will appear here once published by the trust.
                  </p>
                )}
              </div>

              {book.filePagesNote && (
                <p className="mt-6 rounded-2xl border border-gold/35 bg-white p-4 text-sm text-brown-700">
                  {book.filePagesNote}
                </p>
              )}
            </article>
          </ScrollReveal>
        </Container>
      </Section>

      {book.related.length > 0 && (
        <Section tone="cream" aria-label="Related publications">
          <Container>
            <ScrollReveal y={26}>
              <h2 className="font-display text-2xl text-brown">Related publications</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {book.related.map((r, i) => (
                  <Link
                    key={r.slug}
                    href={`/library/books/${r.slug}`}
                    className="group flex gap-4 rounded-2xl border border-gold/30 bg-white p-4 transition-all hover:border-gold/70 hover:shadow-heritage"
                  >
                    <div className="w-16 shrink-0 overflow-hidden rounded-lg">
                      <MediaImage
                        src={r.coverUrl ?? `/images/placeholders/book-cover-${(i % 4) + 1}.svg`}
                        alt={`Cover of ${r.title}`}
                        className="aspect-2/3 w-full"
                        sizes="70px"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-medium text-brown transition-colors group-hover:text-terracotta">
                        {r.title}
                      </p>
                      <p className="mt-1 text-xs text-taupe">{r.language.toUpperCase()}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </ScrollReveal>
            <div className="mt-8">
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-taupe hover:text-brown"
              >
                <ChevronLeft className="size-4" aria-hidden /> Back to library
              </Link>
            </div>
          </Container>
        </Section>
      )}
    </>
  );
}
