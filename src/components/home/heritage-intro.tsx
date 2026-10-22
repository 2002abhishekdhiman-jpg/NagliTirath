import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow } from "@/components/ui/section";
import { buttonClass } from "@/components/ui/button";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal, Parallax } from "@/components/animations/gsap";

/**
 * Section D — Spiritual heritage introduction.
 * Split layout with overlapping photography and a link to the full history.
 */
export function HeritageIntro({ description }: { description: string }) {
  return (
    <Section tone="cream" aria-labelledby="intro-heading">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        {/* Overlapping image composition */}
        <ScrollReveal className="relative order-2 lg:order-1" y={50}>
          <div className="relative mx-auto max-w-lg">
            <Parallax className="overflow-hidden rounded-[2.5rem_2.5rem_1.5rem_3rem] shadow-heritage">
              <MediaImage
                src="/images/placeholders/intro-wide.svg"
                alt="Nangli Tirath heritage photograph — placeholder pending"
                className="aspect-3/2 w-full"
                sizes="(max-width: 1024px) 90vw, 45vw"
              />
            </Parallax>
            <div className="absolute -bottom-10 -right-4 w-44 rotate-3 overflow-hidden rounded-2xl border-4 border-cream shadow-heritage lg:w-52">
              <MediaImage
                src="/images/placeholders/intro-small.svg"
                alt="Ashram supporting photograph — placeholder pending"
                className="aspect-4/5 w-full"
                sizes="220px"
              />
            </div>
            <div
              aria-hidden
              className="absolute -top-6 -left-6 -z-10 size-32 rounded-full border-2 border-gold/40"
            />
          </div>
        </ScrollReveal>

        {/* Copy */}
        <ScrollReveal className="order-1 lg:order-2" y={32}>
          <Eyebrow>About Nangli Tirath</Eyebrow>
          <SectionHeading
            id="intro-heading"
            title={
              <>
                A sacred heritage, preserved for{" "}
                <span className="text-saffron italic">every generation</span>
              </>
            }
            intro={description}
          />
          <div className="mt-6 space-y-4 text-[0.97rem] leading-relaxed text-brown-700">
            <p>
              This website brings together the verified history of Nangli Tirath, biographies of
              the saints associated with it, spiritual teachings, publications, devotional media
              and practical information for visitors — organised so that seekers can explore it
              with ease.
            </p>
            <p className="text-taupe">
              Historical information is presented with its sources wherever available. Content is
              managed through the site&apos;s own admin panel and updated as verified material
              becomes available.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/history" className={buttonClass("primary", "md")}>
              The complete history <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/about" className={buttonClass("secondary", "md")}>
              About the Trust
            </Link>
          </div>
        </ScrollReveal>
      </Container>
    </Section>
  );
}
