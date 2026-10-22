import type { Metadata } from "next";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { Container, Section } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedPage } from "@/lib/services/page.service";
import { notFound } from "next/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("privacy-policy");
  return {
    title: page?.seoTitle ?? "Privacy Policy",
    description: page?.seoDescription ?? page?.description ?? "How this website handles your data.",
    alternates: { canonical: "/privacy-policy" },
  };
}

export default async function PrivacyPolicyPage() {
  const page = await getPublishedPage("privacy-policy");
  if (!page) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title={page.title}
        intro={page.description ?? undefined}
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]}
      />
      <Section aria-label="Privacy policy content">
        <Container className="mx-auto max-w-3xl">
          <ScrollReveal y={24}>
            <Prose html={page.body} />
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
