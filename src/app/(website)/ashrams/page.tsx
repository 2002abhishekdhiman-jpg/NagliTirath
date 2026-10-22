import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { listPublishedAshrams } from "@/lib/services/ashram.service";
import { excerpt } from "@/lib/utils";
import { MapPin, Navigation, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Ashrams & Sacred Locations",
  description:
    "Directory of ashrams and sacred locations associated with Nangli Tirath — verified addresses, visitor information and directions.",
  alternates: { canonical: "/ashrams" },
};

export default async function AshramsPage() {
  const ashrams = await listPublishedAshrams();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Ashrams of Nangli Tirath",
          itemListElement: ashrams.map((a, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: a.name,
            url: `/ashrams/${a.slug}`,
          })),
        }}
      />

      <PageHeader
        eyebrow="Ashrams"
        title={
          <>
            Ashrams &amp; <span className="text-saffron italic">sacred locations</span>
          </>
        }
        intro="Each location lists its verified address, visiting information and directions where confirmed."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Ashrams" }]}
      />

      <Section aria-label="Ashram directory">
        <Container>
          {ashrams.length === 0 ? (
            <EmptyState
              title="No published ashrams yet"
              description="Ashram records migrated from the original website will appear here once verified."
            />
          ) : (
            <div className="space-y-8">
              {ashrams.map((ashram, i) => (
                <ScrollReveal key={ashram.slug} y={34} delay={Math.min(i * 0.05, 0.25)}>
                  <article className="grid overflow-hidden rounded-[2rem] border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:shadow-heritage-lg md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                    <div className="relative min-h-56 overflow-hidden">
                      <MediaImage
                        src={ashram.coverUrl ?? `/images/placeholders/ashram-${(i % 2) + 1}.svg`}
                        alt={`${ashram.name} — photograph pending; placeholder shown`}
                        fill
                        sizes="(max-width: 768px) 100vw, 40vw"
                        className="h-full w-full"
                      />
                    </div>
                    <div className="p-6 sm:p-8">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="gold">Ashram</Badge>
                        {ashram.location && (
                          <span className="flex items-center gap-1 text-xs text-taupe">
                            <MapPin className="size-3.5 text-gold" aria-hidden />
                            {ashram.location}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-3 font-display text-2xl text-brown">
                        <Link href={`/ashrams/${ashram.slug}`} className="transition-colors hover:text-terracotta">
                          {ashram.name}
                        </Link>
                      </h2>
                      {ashram.address && (
                        <p className="mt-2 text-sm whitespace-pre-line text-brown-700">{ashram.address}</p>
                      )}
                      {ashram.description && (
                        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-taupe">
                          {excerpt(ashram.description, 260)}
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <Link
                          href={`/ashrams/${ashram.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-brown px-5 py-2 text-sm font-medium text-ivory transition-colors hover:bg-terracotta"
                        >
                          Details <ArrowRight className="size-4" aria-hidden />
                        </Link>
                        {ashram.mapUrl && (
                          <a
                            href={ashram.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-4 py-2 text-sm text-brown transition-colors hover:bg-cream"
                          >
                            <Navigation className="size-3.5" aria-hidden /> Directions
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
