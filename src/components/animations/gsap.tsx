"use client";

import * as React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

/**
 * GSAP + ScrollTrigger helpers.
 *
 * - Plugin registered once, only in the browser.
 * - Animations run inside gsap.context (scoped) and gsap.matchMedia (reduced
 *   motion aware); matchMedia.revert() tears down every tween + ScrollTrigger
 *   on unmount or preference change, so React Strict Mode double-mounts never
 *   duplicate triggers.
 * - No animation runs when the user prefers reduced motion.
 */

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

/** Scroll-triggered fade/rise for editorial sections. */
export function ScrollReveal({
  children,
  className,
  y = 40,
  duration = 1,
  delay = 0,
  stagger = 0,
  start = "top 82%",
}: {
  children: React.ReactNode;
  className?: string;
  y?: number;
  duration?: number;
  delay?: number;
  stagger?: number;
  start?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const targets = stagger > 0 ? Array.from(root.children) : [root];
        gsap.from(targets, {
          y,
          opacity: 0,
          duration,
          delay,
          stagger,
          ease: "power3.out",
          scrollTrigger: { trigger: root, start, once: true },
        });
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, [y, duration, delay, stagger, start]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Subtle scroll-linked parallax for imagery (image inside an overflow-hidden
 * frame). Scoped + reverted like ScrollReveal.
 */
export function Parallax({
  children,
  className,
  amplitude = 4,
}: {
  children: React.ReactNode;
  className?: string;
  /** Percentage of frame height the image may drift. */
  amplitude?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const inner = root.firstElementChild as HTMLElement | null;
    if (!inner) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          inner,
          { yPercent: -amplitude },
          {
            yPercent: amplitude,
            ease: "none",
            scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, [amplitude]);

  return (
    <div ref={ref} className={cn("overflow-hidden", className)}>
      {children}
    </div>
  );
}

/** Horizontal image-mask reveal used for hero/editorial photography. */
export function MaskReveal({
  children,
  className,
  duration = 1.2,
  direction = "left",
}: {
  children: React.ReactNode;
  className?: string;
  duration?: number;
  direction?: "left" | "right" | "up";
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const from =
          direction === "right"
            ? { clipPath: "inset(0 0 0 100%)" }
            : direction === "up"
              ? { clipPath: "inset(100% 0 0 0)" }
              : { clipPath: "inset(0 100% 0 0)" };
        gsap.from(root, {
          ...from,
          clipPath: "inset(0 0 0 0)",
          duration,
          ease: "power3.inOut",
          scrollTrigger: { trigger: root, start: "top 85%", once: true },
        });
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, [duration, direction]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
