import { MapPin, Clock, Compass, Info, Mail, ExternalLink, ArrowRight } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { buttonClass } from "@/components/ui/button";
import Link from "next/link";

export interface VisitInfoData {
  address: string;
  mapUrl: string;
  directions: string;
  timings: string;
  guidelines: string;
  note?: string;
}

/**
 * Section M — Visitor information.
 * Only verified settings render (address, map link, confirmed timings,
 * guidelines). Missing data is stated honestly instead of being invented.
 */
export function VisitSection({ info, contactEmail }: { info: VisitInfoData; contactEmail?: string }) {
  const hasAddress = Boolean(info.address.trim());
  const hasTimings = Boolean(info.timings.trim());

  return (
    <Section aria-labelledby="visit-heading">
      <Container className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <ScrollReveal y={32}>
          <Eyebrow>Plan your visit</Eyebrow>
          <SectionHeading
            id="visit-heading"
            title={
              <>
                Visit Nangli Tirath in <span className="text-saffron italic">peace and preparation</span>
              </>
            }
            intro="Everything you need before travelling: address, directions, visiting information and guidelines."
          />

          <ul className="mt-8 space-y-5">
            <li className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-cream text-gold">
                <MapPin className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-brown">Address</h3>
                {hasAddress ? (
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-brown-700">{info.address}</p>
                ) : (
                  <p className="mt-1 text-sm text-taupe">
                    Verified address pending — it will appear here once confirmed by the trust.
                  </p>
                )}
              </div>
            </li>

            <li className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-cream text-gold">
                <Compass className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-brown">Directions</h3>
                {info.directions.trim() ? (
                  <p className="mt-1 text-sm leading-relaxed text-brown-700">{info.directions}</p>
                ) : (
                  <p className="mt-1 text-sm text-taupe">Directions will be published once verified.</p>
                )}
                {info.mapUrl && (
                  <a
                    href={info.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
                  >
                    Open in maps <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                )}
              </div>
            </li>

            <li className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-cream text-gold">
                <Clock className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-brown">Visiting &amp; prayer timings</h3>
                {hasTimings ? (
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-brown-700">{info.timings}</p>
                ) : (
                  <p className="mt-1 text-sm text-taupe">
                    Confirmed timings will be listed here — they are never published unverified.
                  </p>
                )}
              </div>
            </li>

            <li className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-cream text-gold">
                <Info className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-brown">Visitor guidelines</h3>
                {info.guidelines.trim() ? (
                  <div className="mt-1 text-sm leading-relaxed text-brown-700">{info.guidelines}</div>
                ) : (
                  <p className="mt-1 text-sm text-taupe">Guidelines will be added once confirmed.</p>
                )}
              </div>
            </li>

            <li className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-cream text-gold">
                <Mail className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-brown">Contact</h3>
                <p className="mt-1 text-sm text-brown-700">
                  {contactEmail ? contactEmail : "Use the contact form and the trust will respond."}
                </p>
              </div>
            </li>
          </ul>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/visit" className={buttonClass("primary", "md")}>
              Visitor information <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/contact" className={buttonClass("secondary", "md")}>
              Contact the trust
            </Link>
          </div>

          {info.note && <p className="mt-4 text-xs text-taupe">{info.note}</p>}
        </ScrollReveal>

        <ScrollReveal y={40} delay={0.1}>
          <div className="relative">
            <div className="overflow-hidden rounded-[2.5rem_2.5rem_1rem_2.5rem] shadow-heritage">
              <MediaImage
                src="/images/placeholders/visit-1.svg"
                alt="Nangli Tirath visitor photograph — placeholder pending"
                className="aspect-3/2 w-full lg:aspect-4/5"
                sizes="(max-width: 1024px) 90vw, 45vw"
              />
            </div>
            <div className="absolute -bottom-6 left-6 right-6 rounded-2xl border border-gold/35 bg-white/95 p-4 shadow-heritage backdrop-blur">
              <div className="flex items-center gap-3">
                <Badge tone="gold">Nangli Dham</Badge>
                <span className="text-xs text-taupe">Photograph pending — managed in Admin</span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-brown-700">
                {hasAddress ? info.address : "Address will be confirmed by the trust and published here."}
              </p>
            </div>
          </div>
        </ScrollReveal>
      </Container>
    </Section>
  );
}
