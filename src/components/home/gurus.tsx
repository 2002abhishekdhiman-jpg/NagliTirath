import Link from "next/link";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { buttonClass } from "@/components/ui/button";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";

export interface GuruCardData {
  slug: string;
  name: string;
  title: string | null;
  portraitUrl: string | null;
  shortBio: string | null;
  periodLabel: string | null;
}

/**
 * Section F — Guru & saint profiles (editorial, alternating composition).
 * Only verified, published biographies render here; nothing is generated.
 */
export function GurusSection({ gurus }: { gurus: GuruCardData[] }) {
  const featured = gurus.slice(0, 3);

  return (
    <Section tone="cream" aria-labelledby="gurus-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>Gurus &amp; saints</Eyebrow>
              <SectionHeading
                id="gurus-heading"
                title={
                  <>
                    Lives of devotion, <span className="text-saffron italic">preserved with care</span>
                  </>
                }
                intro="Biographies of the saints associated with Nangli Tirath, compiled from verified sources with historical context."
              />
            </div>
            <Link href="/gurus" className={buttonClass("secondary", "md")}>
              View all Gurus
            </Link>
          </div>
        </ScrollReveal>

        {featured.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="No published biographies yet"
              description="Guru biographies migrated from the original website will appear here once reviewed and published."
            />
          </div>
        ) : (
          <div className="mt-12 space-y-14">
            {featured.map((guru, index) => {
              const portrait = guru.portraitUrl ?? `/images/placeholders/guru-portrait-${(index % 3) + 1}.svg`;
              const flip = index % 2 === 1;
              return (
                <ScrollReveal key={guru.slug} y={44}>
                  <article
                    className={`grid items-center gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 ${
                      flip ? "md:[&>figure]:order-2" : ""
                    }`}
                  >
                    <figure className="relative mx-auto w-full max-w-sm">
                      <div className="arch-mask overflow-hidden shadow-heritage">
                        <MediaImage
                          src={portrait}
                          alt={`${guru.name} — authentic portrait pending; placeholder shown`}
                          className="aspect-4/5 w-full"
                          sizes="(max-width: 768px) 80vw, 35vw"
                        />
                      </div>
                      <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-gold/40 bg-ivory px-4 py-1 text-[0.65rem] font-semibold tracking-[0.16em] text-terracotta uppercase">
                        Placeholder portrait
                      </span>
                    </figure>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="gold">Biography</Badge>
                        {guru.periodLabel && <Badge tone="muted">{guru.periodLabel}</Badge>}
                      </div>
                      <h3 className="mt-4 font-display text-2xl text-brown sm:text-3xl">
                        <Link href={`/gurus/${guru.slug}`} className="transition-colors hover:text-terracotta">
                          {guru.name}
                        </Link>
                      </h3>
                      {guru.title && <p className="mt-1 text-sm text-taupe">{guru.title}</p>}
                      {guru.shortBio && (
                        <p className="mt-4 line-clamp-4 text-[0.97rem] leading-relaxed text-brown-700">
                          {guru.shortBio}
                        </p>
                      )}
                      <div className="mt-6 flex items-center gap-5">
                        <Link
                          href={`/gurus/${guru.slug}`}
                          className="inline-flex items-center gap-2 rounded-full bg-brown px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta"
                        >
                          Read biography <ArrowRight className="size-4" aria-hidden />
                        </Link>
                        {index > 0 && (
                          <a
                            href={`#gurus-heading`}
                            className="hidden items-center gap-1.5 text-sm text-taupe transition-colors hover:text-brown sm:inline-flex"
                            aria-label="Back to gurus section top"
                          >
                            <ArrowLeft className="size-3.5" aria-hidden /> Related above
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </Container>
    </Section>
  );
}
