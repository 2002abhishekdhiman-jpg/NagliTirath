import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { listPublishedGurus } from "@/lib/services/guru.service";
import { excerpt } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Gurus & Saints",
  description:
    "Directory of the gurus and saints associated with Nangli Tirath (Nangli Dham), with verified biographies and historical context.",
  alternates: { canonical: "/gurus" },
};

export default async function GurusPage() {
  const gurus = await listPublishedGurus();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Gurus & Saints of Nangli Tirath",
          itemListElement: gurus.map((g, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: g.name,
            url: `/gurus/${g.slug}`,
          })),
        }}
      />

      <PageHeader
        eyebrow="Gurus & saints"
        title={
          <>
            The saints of <span className="text-saffron italic">Nangli Dham</span>
          </>
        }
        intro="A directory of verified biographies — every entry is migrated from authorised sources, with period labels only where confirmed."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Gurus" }]}
      />

      <Section aria-label="Guru directory">
        <Container>
          {gurus.length === 0 ? (
            <EmptyState
              title="No published biographies yet"
              description="Biographies migrated from the original website will appear here once reviewed and published by an administrator."
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gurus.map((guru, i) => (
                <ScrollReveal key={guru.slug} y={34} delay={Math.min(i * 0.05, 0.3)}>
                  <Link
                    href={`/gurus/${guru.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1.5 hover:shadow-heritage-lg"
                  >
                    <div className="relative aspect-4/5 overflow-hidden">
                      <MediaImage
                        src={guru.portraitUrl ?? `/images/placeholders/guru-portrait-${(i % 3) + 1}.svg`}
                        alt={`${guru.name} — authentic portrait pending; placeholder shown`}
                        fill
                        sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                        className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-brown/60 via-transparent to-transparent" />
                      <div className="absolute top-3 left-3">
                        <Badge tone="gold">Biography</Badge>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="font-display text-xl text-brown transition-colors group-hover:text-terracotta">
                        {guru.name}
                      </h2>
                      {guru.title && <p className="mt-1 text-xs text-taupe">{guru.title}</p>}
                      {guru.shortBio && (
                        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-brown-700">
                          {excerpt(guru.shortBio, 200)}
                        </p>
                      )}
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-terracotta">
                        Read biography →
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
