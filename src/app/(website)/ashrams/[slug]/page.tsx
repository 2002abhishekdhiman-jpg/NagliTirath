import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge, Breadcrumbs } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedAshram, listPublishedAshrams } from "@/lib/services/ashram.service";
import { MapPin, Navigation, Clock, ExternalLink, ChevronLeft } from "lucide-react";

interface AshramPageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: AshramPageProps): Promise<Metadata> {
  const { slug } = await params;
  const ashram = await getPublishedAshram(slug);
  if (!ashram) return { title: "Ashram not found" };
  return {
    title: ashram.seoTitle ?? `${ashram.name} — Ashram`,
    description: ashram.seoDescription ?? ashram.location ?? `Visitor information for ${ashram.name}.`,
    alternates: { canonical: `/ashrams/${ashram.slug}` },
  };
}

export default async function AshramDetailPage({ params }: AshramPageProps) {
  const { slug } = await params;
  const ashram = await getPublishedAshram(slug);
  if (!ashram) notFound();

  const others = (await listPublishedAshrams()).filter((a) => a.slug !== ashram.slug).slice(0, 3);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Place",
          name: ashram.name,
          description: ashram.description ?? undefined,
          address: ashram.address ?? undefined,
          url: `/ashrams/${ashram.slug}`,
        }}
      />

      <PageHeader
        eyebrow="Ashram"
        title={ashram.name}
        intro={ashram.location ?? undefined}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Ashrams", href: "/ashrams" },
          { label: ashram.name },
        ]}
      >
        <div className="flex flex-wrap gap-2">
          <Badge tone="gold">Sacred location</Badge>
          {ashram.address && <Badge tone="muted">Address available</Badge>}
        </div>
      </PageHeader>

      <Section aria-label="Ashram details">
        <Container className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <ScrollReveal y={30}>
            <Prose html={ashram.description} />
            {!ashram.description && (
              <p className="rounded-2xl border border-gold/40 bg-cream/70 p-5 text-sm text-taupe">
                A description of this ashram will appear here once published by the trust.
              </p>
            )}

            {ashram.visitingInfo && (
              <section className="mt-10" aria-label="Visiting information">
                <h2 className="font-display text-xl text-brown">Visiting information</h2>
                <div className="mt-3">
                  <Prose html={ashram.visitingInfo} />
                </div>
              </section>
            )}
          </ScrollReveal>

          <ScrollReveal y={36} delay={0.08}>
            <div className="space-y-6">
              <figure className="overflow-hidden rounded-[2rem] shadow-heritage">
                <MediaImage
                  src={ashram.coverUrl ?? "/images/placeholders/ashram-1.svg"}
                  alt={`${ashram.name} — photograph pending; placeholder shown`}
                  className="aspect-4/3 w-full"
                  sizes="(max-width: 1024px) 90vw, 40vw"
                />
              </figure>

              <div className="rounded-3xl border border-gold/35 bg-cream/60 p-6">
                <h2 className="font-display text-lg text-brown">Location &amp; directions</h2>
                {ashram.address && (
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-brown-700">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <span className="whitespace-pre-line">{ashram.address}</span>
                  </p>
                )}
                {ashram.directionsText && (
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-brown-700">
                    <Navigation className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <span>{ashram.directionsText}</span>
                  </p>
                )}
                {ashram.mapUrl && (
                  <a
                    href={ashram.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-saffron px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-terracotta"
                  >
                    Open in maps <ExternalLink className="size-4" aria-hidden />
                  </a>
                )}
                {!ashram.mapUrl && (
                  <p className="mt-4 flex items-center gap-2 text-xs text-taupe">
                    <Clock className="size-3.5 text-gold" aria-hidden />
                    A verified map link will be added once confirmed.
                  </p>
                )}
              </div>

              {others.length > 0 && (
                <div className="rounded-3xl border border-gold/30 bg-white p-6">
                  <h2 className="font-display text-lg text-brown">Other locations</h2>
                  <ul className="mt-3 space-y-2">
                    {others.map((a) => (
                      <li key={a.slug}>
                        <Link href={`/ashrams/${a.slug}`} className="text-sm text-brown-700 hover:text-terracotta">
                          {a.name} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Link
                href="/ashrams"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-taupe hover:text-brown"
              >
                <ChevronLeft className="size-4" aria-hidden /> All ashrams
              </Link>
            </div>
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
