import Link from "next/link";
import { BookOpen, ArrowRight } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { buttonClass } from "@/components/ui/button";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal, MaskReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";

interface FeaturedTeaching {
  slug: string;
  title: string;
  summary: string | null;
  guru: { slug: string; name: string; title: string | null } | null;
}

interface FeaturedBook {
  slug: string;
  title: string;
  authorAttributed: string | null;
  language: string;
  coverUrl: string | null;
}

/**
 * Section E — "Discover Serenity and Wisdom".
 * Editorial split layout with a featured teaching, a featured publication and
 * a large image with an overlapping secondary image.
 * CTA: Explore Teachings. (No statistics are shown — none are verifiable.)
 */
export function WisdomSection({
  teaching,
  book,
}: {
  teaching: FeaturedTeaching | null;
  book: FeaturedBook | null;
}) {
  return (
    <Section aria-labelledby="wisdom-heading">
      <Container className="grid gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        {/* Image composition (left) */}
        <ScrollReveal className="relative order-2 lg:order-1" y={48}>
          <div className="relative mx-auto max-w-md lg:max-w-none">
            <MaskReveal direction="right" className="overflow-hidden rounded-[3rem_0.5rem_3rem_0.5rem] shadow-heritage">
              <MediaImage
                src="/images/placeholders/wisdom-main.svg"
                alt="Spiritual teachings editorial photograph — placeholder pending"
                className="aspect-4/5 w-full"
                sizes="(max-width: 1024px) 90vw, 45vw"
              />
            </MaskReveal>
            <div className="absolute -bottom-8 -right-4 w-40 rotate-2 overflow-hidden rounded-xl border-4 border-ivory shadow-heritage sm:w-48">
              <MediaImage
                src="/images/placeholders/wisdom-overlay.svg"
                alt="Publication photograph — placeholder pending"
                className="aspect-4/5 w-full"
                sizes="200px"
              />
            </div>
          </div>
        </ScrollReveal>

        {/* Copy + featured content (right) */}
        <div className="order-1 lg:order-2">
          <ScrollReveal y={30}>
            <Eyebrow>Discover serenity and wisdom</Eyebrow>
            <SectionHeading
              id="wisdom-heading"
              title={
                <>
                  Teachings and texts that{" "}
                  <span className="text-saffron italic">illuminate the path</span>
                </>
              }
              intro="Read spiritual teachings attributed to the saints of Nangli Tirath, and explore scriptures and publications held in the digital library."
            />
          </ScrollReveal>

          <div className="mt-8 space-y-4">
            {teaching ? (
              <ScrollReveal y={24}>
                <Link
                  href={`/teachings/${teaching.slug}`}
                  className="group block rounded-3xl border border-gold/35 bg-cream/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Badge tone="gold">Featured teaching</Badge>
                    <BookOpen className="size-4 text-gold" aria-hidden />
                  </div>
                  <h3 className="mt-3 font-display text-xl text-brown transition-colors group-hover:text-terracotta">
                    {teaching.title}
                  </h3>
                  {teaching.guru && (
                    <p className="mt-1 text-sm text-taupe">
                      {teaching.guru.title ? `${teaching.guru.title} · ` : ""}
                      {teaching.guru.name}
                    </p>
                  )}
                  {teaching.summary && (
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-brown-700">
                      {teaching.summary}
                    </p>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-terracotta">
                    Read teaching <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              </ScrollReveal>
            ) : (
              <EmptyState
                title="Teachings are being organised"
                description="Spiritual teachings will appear here once published from the admin panel."
              />
            )}

            {book && (
              <ScrollReveal y={24}>
                <Link
                  href={`/library/books/${book.slug}`}
                  className="group flex items-center gap-5 rounded-3xl border border-gold/35 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage"
                >
                  <div className="w-20 shrink-0 overflow-hidden rounded-lg shadow-heritage sm:w-24">
                    <MediaImage
                      src={book.coverUrl ?? "/images/placeholders/book-cover-1.svg"}
                      alt={`Cover of ${book.title} — placeholder pending`}
                      className="aspect-2/3 w-full"
                      sizes="100px"
                    />
                  </div>
                  <div className="min-w-0">
                    <Badge tone="saffron">From the library</Badge>
                    <h3 className="mt-2 truncate font-display text-lg text-brown transition-colors group-hover:text-terracotta">
                      {book.title}
                    </h3>
                    <p className="mt-1 truncate text-sm text-taupe">
                      {[book.authorAttributed, book.language.toUpperCase()].filter(Boolean).join(" · ")}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-terracotta">
                      Open in library <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            )}
          </div>

          <ScrollReveal y={20}>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/teachings" className={buttonClass("primary", "md")}>
                Explore Teachings
              </Link>
              <Link href="/library" className={buttonClass("secondary", "md")}>
                Digital Library
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </Container>
    </Section>
  );
}
