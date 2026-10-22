import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge, Breadcrumbs } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal, MaskReveal } from "@/components/animations/gsap";
import { buttonClass } from "@/components/ui/button";
import { getPublishedGuru, listPublishedGurus } from "@/lib/services/guru.service";
import { excerpt } from "@/lib/utils";
import { ChevronLeft, ChevronRight, BookOpen } from "lucide-react";

interface GuruPageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: GuruPageProps): Promise<Metadata> {
  const { slug } = await params;
  const guru = await getPublishedGuru(slug);
  if (!guru) return { title: "Guru not found" };
  return {
    title: guru.seoTitle ?? `${guru.name} — Biography`,
    description:
      guru.seoDescription ??
      guru.shortBio ??
      excerpt(guru.biography ?? "", 160) ??
      `Biography of ${guru.name} — Nangli Tirath.`,
    alternates: { canonical: `/gurus/${guru.slug}` },
    openGraph: { title: guru.name, images: guru.seoImage ? [guru.seoImage] : undefined },
  };
}

export default async function GuruDetailPage({ params }: GuruPageProps) {
  const { slug } = await params;
  const guru = await getPublishedGuru(slug);
  if (!guru) notFound();

  const all = await listPublishedGurus();
  const index = all.findIndex((g) => g.slug === guru.slug);
  const prev = index > 0 ? all[index - 1] : null;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : null;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: guru.name,
          description: guru.shortBio ?? undefined,
          url: `/gurus/${guru.slug}`,
          image: guru.portraitUrl ?? undefined,
        }}
      />

      <PageHeader
        eyebrow="Biography"
        title={guru.name}
        intro={guru.title ?? undefined}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Gurus", href: "/gurus" }, { label: guru.name }]}
      >
        <div className="flex flex-wrap gap-2">
          {guru.periodLabel && <Badge tone="gold">{guru.periodLabel}</Badge>}
          {guru.isFeatured && <Badge tone="saffron">Featured</Badge>}
        </div>
      </PageHeader>

      <Section aria-label="Biography">
        <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <ScrollReveal y={34}>
            <figure className="sticky top-28 mx-auto max-w-sm">
              <div className="arch-mask overflow-hidden shadow-heritage">
                <MaskReveal direction="up" className="h-full w-full">
                  <MediaImage
                    src={guru.portraitUrl ?? "/images/placeholders/guru-portrait-1.svg"}
                    alt={`${guru.name} — authentic portrait pending; placeholder shown`}
                    className="aspect-4/5 w-full"
                    sizes="(max-width: 1024px) 80vw, 35vw"
                  />
                </MaskReveal>
              </div>
              {!guru.portraitUrl && (
                <figcaption className="mt-3 text-center text-xs text-taupe">
                  Placeholder portrait — upload the authentic photograph in Admin → Media
                </figcaption>
              )}
            </figure>
          </ScrollReveal>

          <ScrollReveal y={30} delay={0.08}>
            <article>
              {guru.shortBio && (
                <p className="mb-6 border-l-[3px] border-gold pl-5 font-display text-lg leading-relaxed text-brown italic">
                  {guru.shortBio}
                </p>
              )}
              <Prose html={guru.biography} />

              {!guru.biography && (
                <p className="rounded-2xl border border-gold/40 bg-cream/70 p-5 text-sm text-taupe">
                  The full biography is being migrated from the original website and will appear
                  here once reviewed.
                </p>
              )}

              {guru.teachings.length > 0 && (
                <section className="mt-10" aria-label={`Teachings related to ${guru.name}`}>
                  <h2 className="flex items-center gap-2 font-display text-xl text-brown">
                    <BookOpen className="size-5 text-gold" aria-hidden />
                    Teachings
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {guru.teachings.map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/teachings/${t.slug}`}
                          className="group block rounded-2xl border border-gold/30 bg-cream/50 px-5 py-4 transition-all hover:border-gold/70 hover:shadow-heritage"
                        >
                          <span className="font-medium text-brown transition-colors group-hover:text-terracotta">
                            {t.title}
                          </span>
                          {t.summary && (
                            <span className="mt-1 block line-clamp-2 text-sm text-taupe">{t.summary}</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Prev / next biography */}
              <nav aria-label="Guru navigation" className="mt-12 flex items-center justify-between gap-4 border-t border-gold/30 pt-6">
                {prev ? (
                  <Link href={`/gurus/${prev.slug}`} className="group flex items-center gap-2 text-sm text-brown hover:text-terracotta">
                    <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-1" aria-hidden />
                    <span className="max-w-36 truncate sm:max-w-none">{prev.name}</span>
                  </Link>
                ) : (
                  <span />
                )}
                <Link href="/gurus" className={buttonClass("ghost", "sm")}>
                  All gurus
                </Link>
                {next ? (
                  <Link href={`/gurus/${next.slug}`} className="group flex items-center gap-2 text-sm text-brown hover:text-terracotta">
                    <span className="max-w-36 truncate sm:max-w-none">{next.name}</span>
                    <ChevronRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            </article>
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
