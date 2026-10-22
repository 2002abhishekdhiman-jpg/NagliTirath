import Link from "next/link";
import { MapPin, Navigation, ArrowRight } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal, Parallax } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { buttonClass } from "@/components/ui/button";
import { excerpt } from "@/lib/utils";

export interface AshramCardData {
  slug: string;
  name: string;
  location: string | null;
  address: string | null;
  description: string | null;
  coverUrl: string | null;
  mapUrl: string | null;
}

/**
 * Section H — Ashrams & heritage locations (photography-led, asymmetric grid).
 */
export function AshramsSection({ ashrams }: { ashrams: AshramCardData[] }) {
  const featured = ashrams.slice(0, 3);
  const spanPattern = ["md:col-span-4", "md:col-span-2", "md:col-span-6"] as const;

  return (
    <Section tone="cream" aria-labelledby="ashrams-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>Ashrams &amp; sacred locations</Eyebrow>
              <SectionHeading
                id="ashrams-heading"
                title={
                  <>
                    Places of pilgrimage and <span className="text-saffron italic">daily practice</span>
                  </>
                }
                intro="Ashram directories with verified locations, visitor guidance and directions."
              />
            </div>
            <Link href="/ashrams" className={buttonClass("secondary", "md")}>
              All locations
            </Link>
          </div>
        </ScrollReveal>

        {featured.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="No published ashrams yet"
              description="Ashram records migrated from the original website will appear here once verified."
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-6 md:grid-cols-6">
            {featured.map((ashram, i) => (
              <ScrollReveal
                key={ashram.slug}
                y={40}
                delay={i * 0.05}
                className={spanPattern[i] ?? "md:col-span-3"}
              >
                <article className="group relative h-full overflow-hidden rounded-[1.75rem] border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1 hover:shadow-heritage-lg">
                  <div className={`relative overflow-hidden ${i === 2 ? "aspect-16/9" : "aspect-4/3"}`}>
                    <Parallax className="h-full w-full">
                      <MediaImage
                        src={ashram.coverUrl ?? `/images/placeholders/ashram-${(i % 2) + 1}.svg`}
                        alt={`${ashram.name} — photograph pending; placeholder shown`}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                      />
                    </Parallax>
                    <div className="absolute inset-0 bg-gradient-to-t from-brown/70 via-brown/10 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <h3 className="font-display text-xl text-white drop-shadow">{ashram.name}</h3>
                      {ashram.location && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-cream/90">
                          <MapPin className="size-3.5 text-gold" aria-hidden />
                          {ashram.location}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="p-5">
                    {ashram.description && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-brown-700">
                        {excerpt(ashram.description, 240)}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/ashrams/${ashram.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
                      >
                        Details <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                      {ashram.mapUrl && (
                        <a
                          href={ashram.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-3 py-1 text-xs font-medium text-brown transition-colors hover:bg-cream"
                        >
                          <Navigation className="size-3.5" aria-hidden /> Directions
                        </a>
                      )}
                      {ashram.address && <Badge tone="muted">Address on page</Badge>}
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        )}
      </Container>
    </Section>
  );
}
