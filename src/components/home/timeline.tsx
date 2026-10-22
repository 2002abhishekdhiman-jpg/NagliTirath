"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { BookMarked } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/utils";

export interface TimelineEntryData {
  id: string;
  dateLabel: string;
  title: string;
  description: string | null;
  source: string | null;
  relatedGuru: { slug: string; name: string } | null;
}

/**
 * Section G — Historical timeline.
 *
 * Vertical on mobile, horizontal scroll rail on desktop with a progress
 * indicator. Only verified entries render; each entry shows its source.
 * Reveal: Framer Motion (stagger) — no GSAP here to avoid double-animating
 * the same nodes; GSAP drives the section-level reveals elsewhere.
 */
export function TimelineSection({ entries }: { entries: TimelineEntryData[] }) {
  const reduce = useReducedMotion();
  const railRef = React.useRef<HTMLOListElement>(null);
  const progressRef = React.useRef<HTMLDivElement>(null);
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const onScroll = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      const value = max > 0 ? rail.scrollLeft / max : 0;
      setProgress(value);
    };
    onScroll();
    rail.addEventListener("scroll", onScroll, { passive: true });
    return () => rail.removeEventListener("scroll", onScroll);
  }, [entries.length]);

  return (
    <Section id="timeline" aria-labelledby="timeline-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="max-w-3xl">
            <Eyebrow>Historical timeline</Eyebrow>
            <SectionHeading
              id="timeline-heading"
              title={
                <>
                  Milestones across the <span className="text-saffron italic">history of Nangli Tirath</span>
                </>
              }
              intro="Each entry is dated exactly as recorded in its cited source — no dates are estimated to fill gaps."
            />
          </div>
        </ScrollReveal>

        {entries.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="Timeline entries under review"
              description="Verified historical milestones migrated from the original website will appear here with their sources."
            />
          </div>
        ) : (
          <div className="mt-12">
            <ol
              ref={railRef}
              className={cn(
                "relative flex flex-col gap-10 border-l-2 border-gold/40 pl-6 sm:pl-8",
                "lg:flex-row lg:gap-6 lg:overflow-x-auto lg:snap-x lg:snap-mandatory lg:border-l-0 lg:border-t-2 lg:px-1 lg:pb-4 lg:no-scrollbar"
              )}
            >
              {entries.map((entry, i) => (
                <motion.li
                  key={entry.id}
                  initial={reduce ? undefined : { opacity: 0, y: 24 }}
                  whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.6, delay: Math.min(i * 0.08, 0.4), ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "relative lg:min-w-[17rem] lg:max-w-[21rem] lg:snap-start",
                    "after:absolute after:-left-[calc(1.5rem+5px)] after:top-1.5 after:size-2.5 after:rounded-full after:bg-saffron after:ring-4 after:ring-ivory lg:after:-top-[calc(1.25rem+5px)] lg:after:left-6"
                  )}
                >
                  <div className="rounded-2xl border border-gold/35 bg-cream/60 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage">
                    <div className="flex items-center gap-2">
                      <Badge tone="saffron">{entry.dateLabel}</Badge>
                    </div>
                    <h3 className="mt-3 font-display text-lg leading-snug text-brown">{entry.title}</h3>
                    {entry.description && (
                      <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-brown-700">
                        {entry.description}
                      </p>
                    )}
                    {entry.relatedGuru && (
                      <Link
                        href={`/gurus/${entry.relatedGuru.slug}`}
                        className="mt-3 inline-block text-sm font-medium text-terracotta hover:underline"
                      >
                        {entry.relatedGuru.name} →
                      </Link>
                    )}
                    {entry.source && (
                      <p className="mt-3 flex items-start gap-1.5 border-t border-gold/25 pt-3 text-xs text-taupe">
                        <BookMarked className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
                        <span>Source: {entry.source}</span>
                      </p>
                    )}
                  </div>
                </motion.li>
              ))}
            </ol>

            {/* Desktop rail progress */}
            <div className="relative mt-5 hidden h-1 overflow-hidden rounded-full bg-sand lg:block" aria-hidden>
              <div
                ref={progressRef}
                className="h-full rounded-full bg-saffron transition-[width] duration-150"
                style={{ width: `${Math.max(4, progress * 100)}%` }}
              />
            </div>
            <p className="mt-3 hidden text-xs text-taupe lg:block">
              Scroll the timeline horizontally to move through history.
            </p>
          </div>
        )}
      </Container>
    </Section>
  );
}
