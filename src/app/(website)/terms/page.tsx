import type { Metadata } from "next";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { Container, Section } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedPage } from "@/lib/services/page.service";
import { notFound } from "next/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("terms");
  return {
    title: page?.seoTitle ?? "Terms of Use",
    description: page?.seoDescription ?? page?.description ?? "Terms governing the use of this website.",
    alternates: { canonical: "/terms" },
  };
}

export default async function TermsPage() {
  const page = await getPublishedPage("terms");
  if (!page) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title={page.title}
        intro={page.description ?? undefined}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Terms of Use" }]}
      />
      <Section aria-label="Terms of use content">
        <Container className="mx-auto max-w-3xl">
          <ScrollReveal y={24}>
            <Prose html={page.body} />
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
