"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { Container, CtaRow } from "@/components/ui/section";
import { buttonClass } from "@/components/ui/button";
import { MediaImage } from "@/components/media/media-image";
import { MaskReveal } from "@/components/animations/gsap";
import { cn } from "@/lib/utils";

/**
 * Section C — Immersive hero.
 * Warm-ivory container, terracotta visual panel, overlapping image
 * composition, oversized editorial heading, dual CTAs.
 * Text entrance: Framer Motion. Image reveal: GSAP clip-mask (separate
 * elements — no property conflicts between libraries).
 */
export function Hero({ description }: { description: string }) {
  const reduce = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 26 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease },
        };

  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-ivory">
      {/* soft decorative arches */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-32 size-[28rem] rounded-full border border-gold/25"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 size-[18rem] rounded-full border border-gold/20"
      />

      <Container className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 lg:py-20">
        {/* Copy */}
        <div>
          <motion.p {...rise(0.05)} className="eyebrow">
            Nangli Dham · Spiritual Heritage
          </motion.p>

          <motion.h1
            {...rise(0.12)}
            id="hero-heading"
            className="mt-4 font-display text-[clamp(2.6rem,7vw,4.6rem)] leading-[1.03] font-semibold tracking-tight text-brown"
          >
            Nangli Tirath
            <span className="mt-2 block text-saffron italic">a living heritage</span>
          </motion.h1>

          <motion.p {...rise(0.22)} className="mt-6 max-w-xl text-base leading-relaxed text-taupe sm:text-lg">
            {description}
          </motion.p>

          <motion.div {...rise(0.32)} className="mt-8">
            <CtaRow
              primary={{ href: "/history", label: "Explore Our History" }}
              secondary={{ href: "/visit", label: "Plan Your Visit" }}
            />
          </motion.div>

          <motion.ul
            {...rise(0.42)}
            className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-gold/30 pt-6 text-sm text-brown-700"
          >
            {[
              { label: "History", href: "/history" },
              { label: "Gurus & Saints", href: "/gurus" },
              { label: "Teachings", href: "/teachings" },
              { label: "Library", href: "/library" },
              { label: "Events", href: "/events" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group inline-flex items-center gap-1.5 transition-colors hover:text-terracotta"
                >
                  {item.label}
                  <ArrowRight
                    className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </motion.ul>
        </div>

        {/* Visual: terracotta panel + overlapping photography */}
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <motion.div
            {...(reduce
              ? {}
              : {
                  initial: { opacity: 0, scale: 0.96 },
                  animate: { opacity: 1, scale: 1 },
                  transition: { duration: 0.9, delay: 0.15, ease },
                })}
            className="relative aspect-4/5 overflow-hidden rounded-[3rem_3rem_2rem_2rem] bg-terracotta pattern-arches sm:rounded-[3.5rem]"
          >
            <div className="absolute inset-4 sm:inset-6">
              <MaskReveal className="h-full w-full" duration={1.25}>
                <div className="arch-mask h-full w-full shadow-heritage-lg">
                  <MediaImage
                    src="/images/placeholders/hero-temple.svg"
                    alt="Nangli Tirath temple — authentic photograph pending; placeholder shown"
                    fill
                    sizes="(max-width: 1024px) 90vw, 45vw"
                    className="h-full w-full"
                  />
                </div>
              </MaskReveal>
            </div>
            <span className="absolute top-6 right-6 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.65rem] font-semibold tracking-[0.18em] text-terracotta uppercase">
              Placeholder image
            </span>
          </motion.div>

          {/* Overlapping secondary image */}
          <motion.div
            {...(reduce
              ? {}
              : {
                  initial: { opacity: 0, y: 30 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.8, delay: 0.5, ease },
                })}
            className="absolute -bottom-8 -left-4 hidden w-40 rotate-[-4deg] overflow-hidden rounded-2xl border-4 border-ivory shadow-heritage sm:block lg:w-48"
          >
            <MediaImage
              src="/images/placeholders/hero-secondary.svg"
              alt="Sacred detail — supporting photograph pending; placeholder shown"
              className="aspect-4/5 w-full"
              sizes="200px"
            />
          </motion.div>

          {/* Small verified-context chip (directions link only when settings provide a map) */}
          <div className="absolute -top-4 -left-3 hidden rotate-[-3deg] rounded-xl border border-gold/40 bg-white px-4 py-2 shadow-heritage sm:block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-brown">
              <MapPin className="size-3.5 text-saffron" aria-hidden />
              Visitor information
            </span>
          </div>
        </div>
      </Container>

      {/* Bottom ornament */}
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <hr className={cn("ornament-rule")} />
      </div>
    </section>
  );
}
