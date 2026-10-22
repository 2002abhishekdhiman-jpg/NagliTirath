import Link from "next/link";
import { ArrowRight, Download, BookOpen, Search } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { buttonClass } from "@/components/ui/button";
import { excerpt } from "@/lib/utils";

export interface BookCardData {
  slug: string;
  title: string;
  authorAttributed: string | null;
  language: string;
  description: string | null;
  coverUrl: string | null;
  downloadAllowed: boolean;
  readOnline: boolean;
  category: { slug: string; name: string } | null;
}

/**
 * Section J — Digital library showcase.
 * Reading/downloading actions render only when the publication actually
 * permits them (rights are configured per book in the admin).
 */
export function LibrarySection({ books, total }: { books: BookCardData[]; total: number }) {
  return (
    <Section tone="cream" aria-labelledby="library-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>Digital library</Eyebrow>
              <SectionHeading
                id="library-heading"
                title={
                  <>
                    Scriptures and publications, <span className="text-saffron italic">carefully catalogued</span>
                  </>
                }
                intro="Browse books and spiritual publications by language, category and author — reading and downloads are offered where permitted."
              />
            </div>
            <Link href="/library" className={buttonClass("secondary", "md")}>
              Browse the library
            </Link>
          </div>
        </ScrollReveal>

        {books.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="No publications published yet"
              description="Books and scriptures migrated from the original website will be catalogued here."
              action={
                <Link href="/library" className="text-sm font-medium text-terracotta hover:underline">
                  Open the library →
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {books.map((book, i) => (
              <ScrollReveal key={book.slug} y={34} delay={i * 0.06}>
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1.5 hover:shadow-heritage-lg">
                  <Link href={`/library/books/${book.slug}`} className="relative block overflow-hidden">
                    <MediaImage
                      src={book.coverUrl ?? `/images/placeholders/book-cover-${(i % 4) + 1}.svg`}
                      alt={`Cover of ${book.title} — placeholder pending`}
                      className="aspect-2/3 w-full transition-transform duration-700 group-hover:scale-105"
                      sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 22vw"
                    />
                    {book.downloadAllowed && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-brown/85 px-2.5 py-1 text-[0.62rem] font-semibold tracking-wide text-ivory uppercase">
                        <Download className="size-3" aria-hidden /> Download
                      </span>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {book.category && <Badge tone="gold">{book.category.name}</Badge>}
                      <Badge tone="muted">{book.language.toUpperCase()}</Badge>
                    </div>
                    <h3 className="mt-2.5 font-display text-lg leading-snug text-brown">
                      <Link href={`/library/books/${book.slug}`} className="transition-colors hover:text-terracotta">
                        {book.title}
                      </Link>
                    </h3>
                    {book.authorAttributed && (
                      <p className="mt-1 text-xs text-taupe">{book.authorAttributed}</p>
                    )}
                    {book.description && (
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-brown-700">
                        {excerpt(book.description, 140)}
                      </p>
                    )}
                    <div className="mt-auto flex items-center gap-3 pt-3 text-sm">
                      <Link
                        href={`/library/books/${book.slug}`}
                        className="inline-flex items-center gap-1.5 font-medium text-terracotta hover:underline"
                      >
                        <BookOpen className="size-4" aria-hidden /> {book.readOnline ? "Read online" : "Details"}
                      </Link>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        )}

        <ScrollReveal y={20}>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/35 bg-ivory px-6 py-5">
            <p className="flex items-center gap-2 text-sm text-brown-700">
              <Search className="size-4 text-gold" aria-hidden />
              {total > 0
                ? `${total} publication${total === 1 ? "" : "s"} available — search by title, author or language.`
                : "Search the full catalogue by title, author or language."}
            </p>
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
            >
              Explore all <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </ScrollReveal>
      </Container>
    </Section>
  );
}
