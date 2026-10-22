import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Eyebrow } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { MediaImage } from "@/components/media/media-image";
import { getPublishedPage } from "@/lib/services/page.service";
import { getPublicSettings } from "@/lib/services/site.service";
import { ArrowRight, Landmark, BookMarked, MapPin, Users } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("about");
  const settings = await getPublicSettings();
  const fallback =
    "About Nangli Tirath (Nangli Dham) — its spiritual identity, the trust and this website's mission to preserve verified heritage content.";
  return {
    title: page?.seoTitle ?? page?.title ?? "About Nangli Tirath",
    description: page?.seoDescription ?? page?.description ?? String(settings["site.description"] ?? fallback),
    alternates: { canonical: "/about" },
  };
}

const PILLARS = [
  {
    icon: Landmark,
    title: "Heritage & history",
    href: "/history",
    text: "The recorded history of Nangli Tirath with dated milestones and their sources.",
  },
  {
    icon: Users,
    title: "Gurus & saints",
    href: "/gurus",
    text: "Biographies of the saints associated with Nangli Dham, presented with historical context.",
  },
  {
    icon: BookMarked,
    title: "Teachings & library",
    href: "/library",
    text: "Spiritual teachings and publications — readable online where rights permit.",
  },
  {
    icon: MapPin,
    title: "Visit Nangli Tirath",
    href: "/visit",
    text: "Address, directions, visiting information and guidelines for your journey.",
  },
];

export default async function AboutPage() {
  const [page, settings] = await Promise.all([
    getPublishedPage("about"),
    getPublicSettings(),
  ]);
  const siteName = String(settings["site.name"] ?? "Nangli Tirath");
  const description = String(
    settings["site.description"] ??
      "Official website of Nangli Tirath (Nangli Dham)."
  );

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          name: "About Nangli Tirath",
          description,
          url: "/about",
          isPartOf: { "@type": "WebSite", name: siteName },
        }}
      />

      <PageHeader
        eyebrow="About"
        title={
          <>
            About <span className="text-saffron italic">Nangli Tirath</span>
          </>
        }
        intro={description}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
      />

      <Section aria-label="About content">
        <Container className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <ScrollReveal y={30}>
            {page ? (
              <Prose html={page.body} />
            ) : (
              <div className="space-y-5 text-[1.02rem] leading-relaxed text-brown-700">
                <p>
                  Nangli Tirath — also known as <strong>Nangli Dham</strong> — is associated with
                  the Shri Nangli Sahib Darbar Trust and is revered by devotees as the dham of
                  Shri Nangli Niwasi Bhagwan Ji. This website is its official online presence.
                </p>
                <p>
                  The purpose of this site is to preserve and organise the original website&apos;s
                  spiritual information: the history of Nangli Tirath, biographies of the gurus and
                  saints connected with it, ashram details, spiritual teachings, religious
                  literature, devotional audio and video, photographs and visitor information —
                  in a form that is easy to explore on any device.
                </p>
                <p className="rounded-2xl border border-gold/40 bg-cream/70 p-5 text-sm text-taupe">
                  An official “About” page written by the trust can be published from
                  <strong> Admin → Pages → about</strong>; when published, it replaces this
                  introduction automatically.
                </p>
              </div>
            )}
          </ScrollReveal>

          <ScrollReveal y={36} delay={0.08}>
            <figure className="relative">
              <div className="overflow-hidden rounded-[2.5rem_2.5rem_1rem_2.5rem] shadow-heritage">
                <MediaImage
                  src="/images/placeholders/intro-wide.svg"
                  alt="Nangli Tirath heritage photograph — placeholder pending"
                  className="aspect-3/2 w-full"
                  sizes="(max-width: 1024px) 90vw, 40vw"
                />
              </div>
              <figcaption className="mt-3 text-center text-xs text-taupe">
                Placeholder — authentic Nangli Tirath photograph pending (managed in Admin → Media)
              </figcaption>
            </figure>
          </ScrollReveal>
        </Container>
      </Section>

      <Section tone="cream" aria-label="Explore more">
        <Container>
          <ScrollReveal y={26}>
            <Eyebrow>Explore further</Eyebrow>
          </ScrollReveal>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((pillar, i) => (
              <ScrollReveal key={pillar.href} y={30} delay={i * 0.06}>
                <Link
                  href={pillar.href}
                  className="group flex h-full flex-col rounded-3xl border border-gold/30 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage"
                >
                  <pillar.icon className="size-6 text-saffron" aria-hidden />
                  <h2 className="mt-4 font-display text-lg text-brown transition-colors group-hover:text-terracotta">
                    {pillar.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-taupe">{pillar.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-terracotta">
                    Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
