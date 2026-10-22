"use client";

import * as React from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Framer Motion reveal wrapper.
 *
 * Animates opacity + transform only, honours prefers-reduced-motion and never
 * blocks content visibility when JS/animation is unavailable (starts visible
 * until in view via whileInView).
 */

const DEFAULT_EASE = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  /** Stagger children instead of the whole block. */
  stagger?: boolean;
  as?: typeof motion.div | typeof motion.span | typeof motion.section;
}

export function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.7,
  y = 28,
  stagger = false,
  as = motion.div,
}: RevealProps) {
  const reduce = useReducedMotion();
  const MotionTag = as;

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  const container: Variants = {
    hidden: { opacity: 0, y },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration, delay, ease: DEFAULT_EASE, staggerChildren: stagger ? 0.09 : 0 },
    },
  };
  const item: Variants = {
    hidden: { opacity: 0, y: y / 2 },
    show: { opacity: 1, y: 0, transition: { duration: duration * 0.8, ease: DEFAULT_EASE } },
  };

  return (
    <MotionTag
      className={cn(className)}
      variants={stagger ? container : undefined}
      initial={stagger ? "hidden" : { opacity: 0, y }}
      whileInView={stagger ? "show" : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={
        stagger
          ? undefined
          : { duration, delay, ease: DEFAULT_EASE }
      }
    >
      {stagger ? children : <StaggerContext.Provider value={item}>{children}</StaggerContext.Provider>}
    </MotionTag>
  );
}

/** Optional child wrapper when using stagger mode manually. */
const StaggerContext = React.createContext<Variants | null>(null);

export function RevealItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const variants = React.useContext(StaggerContext);
  const reduce = useReducedMotion();
  if (!variants || reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div variants={variants} className={className}>
      {children}
    </motion.div>
  );
}
