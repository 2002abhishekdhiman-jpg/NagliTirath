import type { Metadata } from "next";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section } from "@/components/ui/section";
import { ContactForm } from "@/components/forms/contact-form";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublicSettings, getVisitInfo } from "@/lib/services/site.service";
import { Mail, MapPin, Clock, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the Nangli Tirath trust — your message is stored securely and only visible to authorised administrators.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [settings, visit] = await Promise.all([getPublicSettings(), getVisitInfo()]);
  const contact = (settings["site.contact"] ?? {}) as Record<string, string>;
  const email = typeof contact.email === "string" ? contact.email.trim() : "";
  const phone = typeof contact.phone === "string" ? contact.phone.trim() : "";

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact Nangli Tirath",
          url: "/contact",
        }}
      />

      <PageHeader
        eyebrow="Contact"
        title={
          <>
            Get in <span className="text-saffron italic">touch</span>
          </>
        }
        intro="Write to the trust using the form below. Submissions are stored securely and only authorised administrators can read them — they are never published."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      />

      <Section aria-label="Contact form and details">
        <Container className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <ScrollReveal y={30}>
            <ContactForm />
          </ScrollReveal>

          <ScrollReveal y={36} delay={0.08}>
            <aside className="space-y-6">
              <div className="rounded-3xl border border-gold/35 bg-cream/60 p-6">
                <h2 className="font-display text-lg text-brown">Direct details</h2>
                <ul className="mt-4 space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <Mail className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <div>
                      <p className="font-medium text-brown">Email</p>
                      {email ? (
                        <a href={`mailto:${email}`} className="text-terracotta hover:underline">
                          {email}
                        </a>
                      ) : (
                        <p className="text-taupe">
                          Published once confirmed by the trust — otherwise please use the form.
                        </p>
                      )}
                    </div>
                  </li>
                  {phone && (
                    <li className="flex items-start gap-3">
                      <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                      <div>
                        <p className="font-medium text-brown">Phone</p>
                        <p className="text-brown-700">{phone}</p>
                      </div>
                    </li>
                  )}
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <div>
                      <p className="font-medium text-brown">Address</p>
                      {visit.address ? (
                        <p className="whitespace-pre-line text-brown-700">{visit.address}</p>
                      ) : (
                        <p className="text-taupe">See the visit page for the latest address information.</p>
                      )}
                    </div>
                  </li>
                </ul>
              </div>

              <div className="rounded-3xl border border-gold/30 bg-white p-6">
                <h2 className="flex items-center gap-2 font-display text-lg text-brown">
                  <ShieldCheck className="size-5 text-saffron" aria-hidden />
                  Your privacy
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-taupe">
                  Messages are protected by rate limiting and spam checks, stored in a secured
                  database, and shown only in the protected admin inbox. See our{" "}
                  <a href="/privacy-policy" className="text-terracotta hover:underline">
                    privacy policy
                  </a>
                  .
                </p>
              </div>
            </aside>
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
