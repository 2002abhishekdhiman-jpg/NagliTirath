import type { Metadata } from "next";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section } from "@/components/ui/section";
import { VisitSection } from "@/components/home/visit-section";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedPage } from "@/lib/services/page.service";
import { getVisitInfo, getPublicSettings } from "@/lib/services/site.service";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("visit");
  return {
    title: page?.seoTitle ?? "Plan Your Visit",
    description:
      page?.seoDescription ??
      page?.description ??
      "Visitor information for Nangli Tirath — address, directions, confirmed timings and guidelines.",
    alternates: { canonical: "/visit" },
  };
}

export default async function VisitPage() {
  const [page, info, settings] = await Promise.all([
    getPublishedPage("visit"),
    getVisitInfo(),
    getPublicSettings(),
  ]);
  const contact = (settings["site.contact"] ?? {}) as Record<string, string>;
  const contactEmail = typeof contact.email === "string" ? contact.email.trim() : undefined;

  const hasAddress = Boolean(info.address.trim());

  return (
    <>
      <JsonLd
        data={
          hasAddress
            ? {
                "@context": "https://schema.org",
                "@type": "Place",
                name: "Nangli Tirath",
                address: info.address,
                url: "/visit",
              }
            : {
                "@context": "https://schema.org",
                "@type": "WebPage",
                name: "Plan Your Visit — Nangli Tirath",
                url: "/visit",
              }
        }
      />

      <PageHeader
        eyebrow="Visit us"
        title={
          <>
            Plan your <span className="text-saffron italic">visit</span>
          </>
        }
        intro="Address, directions, confirmed visiting information and guidelines for pilgrims and guests travelling to Nangli Tirath."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Visit" }]}
      />

      <VisitSection info={info} contactEmail={contactEmail} />

      {page && (
        <Section tone="cream" aria-label="Additional visitor guidance">
          <Container className="mx-auto max-w-3xl">
            <ScrollReveal y={26}>
              <Prose html={page.body} />
            </ScrollReveal>
          </Container>
        </Section>
      )}
    </>
  );
}
