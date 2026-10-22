import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge, Breadcrumbs } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedTeaching } from "@/lib/services/teaching.service";
import { formatDate, excerpt } from "@/lib/utils";
import { BookOpen, ChevronLeft, UserRound } from "lucide-react";

interface TeachingPageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: TeachingPageProps): Promise<Metadata> {
  const { slug } = await params;
  const teaching = await getPublishedTeaching(slug);
  if (!teaching) return { title: "Teaching not found" };
  return {
    title: teaching.seoTitle ?? teaching.title,
    description: teaching.seoDescription ?? excerpt(teaching.summary ?? teaching.body, 160),
    alternates: { canonical: `/teachings/${teaching.slug}` },
  };
}

export default async function TeachingDetailPage({ params }: TeachingPageProps) {
  const { slug } = await params;
  const teaching = await getPublishedTeaching(slug);
  if (!teaching) notFound();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: teaching.title,
          description: teaching.summary ?? undefined,
          url: `/teachings/${teaching.slug}`,
          datePublished: teaching.publishedAt?.toISOString(),
          author: teaching.guru ? { "@type": "Person", name: teaching.guru.name } : undefined,
        }}
      />

      <PageHeader
        eyebrow="Teaching"
        title={teaching.title}
        intro={teaching.summary ?? undefined}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Teachings", href: "/teachings" },
          { label: teaching.title },
        ]}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gold">{teaching.language.toUpperCase()}</Badge>
          {teaching.publishedAt && <Badge tone="muted">{formatDate(teaching.publishedAt)}</Badge>}
          {teaching.guru && (
            <Link
              href={`/gurus/${teaching.guru.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 px-3 py-1 text-xs font-medium text-brown transition-colors hover:bg-white"
            >
              <UserRound className="size-3.5 text-gold" aria-hidden />
              {teaching.guru.name}
            </Link>
          )}
        </div>
      </PageHeader>

      <Section aria-label="Teaching content">
        <Container className="mx-auto max-w-3xl">
          <ScrollReveal y={26}>
            <article>
              <Prose html={teaching.body} lang={teaching.language === "hi" ? "hi" : "en"} />
              {teaching.sourceNote && (
                <p className="mt-8 flex items-start gap-2 rounded-2xl border border-gold/35 bg-cream/60 p-4 text-sm text-taupe">
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                  <span>Source: {teaching.sourceNote}</span>
                </p>
              )}
            </article>
          </ScrollReveal>

          {teaching.related.length > 0 && (
            <ScrollReveal y={24}>
              <section className="mt-12 border-t border-gold/30 pt-8" aria-label="Related teachings">
                <h2 className="font-display text-xl text-brown">Related teachings</h2>
                <ul className="mt-4 space-y-3">
                  {teaching.related.map((r) => (
                    <li key={r.slug}>
                      <Link
                        href={`/teachings/${r.slug}`}
                        className="group block rounded-2xl border border-gold/30 bg-cream/50 px-5 py-4 transition-all hover:border-gold/70 hover:shadow-heritage"
                      >
                        <span className="font-medium text-brown transition-colors group-hover:text-terracotta">
                          {r.title}
                        </span>
                        {r.summary && <span className="mt-1 block line-clamp-2 text-sm text-taupe">{r.summary}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </ScrollReveal>
          )}

          <div className="mt-10">
            <Link
              href="/teachings"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-taupe hover:text-brown"
            >
              <ChevronLeft className="size-4" aria-hidden /> All teachings
            </Link>
          </div>
        </Container>
      </Section>
    </>
  );
}
