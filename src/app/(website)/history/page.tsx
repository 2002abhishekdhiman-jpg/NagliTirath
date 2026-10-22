import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { TimelineSection } from "@/components/home/timeline";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { buttonClass } from "@/components/ui/button";
import { getPublishedPage } from "@/lib/services/page.service";
import { listPublishedTimeline } from "@/lib/services/timeline.service";
import { listPublishedGurus } from "@/lib/services/guru.service";
import { MediaImage } from "@/components/media/media-image";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("history");
  return {
    title: page?.seoTitle ?? page?.title ?? "History of Nangli Tirath",
    description:
      page?.seoDescription ??
      page?.description ??
      "The historical background of Nangli Tirath (Nangli Dham) — verified milestones with their sources, and the saints connected with it.",
    alternates: { canonical: "/history" },
  };
}

export default async function HistoryPage() {
  const [page, timeline, gurus] = await Promise.all([
    getPublishedPage("history"),
    listPublishedTimeline(),
    listPublishedGurus(),
  ]);
  const featuredGurus = gurus.slice(0, 4);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "History of Nangli Tirath",
          description: "Historical background of Nangli Tirath with sourced milestones.",
          url: "/history",
        }}
      />

      <PageHeader
        eyebrow="Our history"
        title={
          <>
            The history of <span className="text-saffron italic">Nangli Tirath</span>
          </>
        }
        intro="Historical milestones are presented exactly as recorded in their cited sources. Entries without a verified date are described in prose rather than placed on a fabricated timeline."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "History" }]}
      />

      <Section aria-label="Historical narrative">
        <Container className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <ScrollReveal y={30}>
            {page ? (
              <Prose html={page.body} />
            ) : (
              <div className="space-y-5 text-[1.02rem] leading-relaxed text-brown-700">
                <p>
                  The full narrative history of Nangli Tirath is being migrated from the original
                  website. It will be published here once reviewed for accuracy, with attribution
                  to its original sources.
                </p>
                <p>
                  Meanwhile, the timeline below lists the milestones that have been verified, each
                  carrying its own source. Biographies of the associated saints provide further
                  historical context.
                </p>
                <p className="rounded-2xl border border-gold/40 bg-cream/70 p-5 text-sm text-taupe">
                  Trustees can publish the complete history from{" "}
                  <strong>Admin → Pages → history</strong>. Undated material will remain in prose
                  form — dates are never invented to fill gaps.
                </p>
              </div>
            )}
          </ScrollReveal>

          <ScrollReveal y={36} delay={0.08}>
            <aside className="rounded-3xl border border-gold/35 bg-cream/60 p-6">
              <h2 className="font-display text-xl text-brown">Saints in this history</h2>
              {featuredGurus.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Biographies under migration"
                    description="Saint biographies from the original website will be linked here."
                  />
                </div>
              ) : (
                <ul className="mt-4 space-y-4">
                  {featuredGurus.map((guru) => (
                    <li key={guru.slug} className="flex items-center gap-3">
                      <div className="size-14 shrink-0 overflow-hidden rounded-full border border-gold/40">
                        <MediaImage
                          src={guru.portraitUrl ?? "/images/placeholders/guru-portrait-1.svg"}
                          alt={`${guru.name} portrait placeholder`}
                          className="size-full"
                          sizes="60px"
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/gurus/${guru.slug}`}
                          className="block truncate font-medium text-brown hover:text-terracotta"
                        >
                          {guru.name}
                        </Link>
                        {guru.periodLabel && <Badge tone="muted">{guru.periodLabel}</Badge>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/gurus" className={`${buttonClass("secondary", "sm")} mt-5`}>
                All biographies
              </Link>
            </aside>
          </ScrollReveal>
        </Container>
      </Section>

      <TimelineSection
        entries={timeline.map((t) => ({
          id: t.id,
          dateLabel: t.dateLabel,
          title: t.title,
          description: t.description,
          source: t.source,
          relatedGuru: t.relatedGuru,
        }))}
      />
    </>
  );
}
