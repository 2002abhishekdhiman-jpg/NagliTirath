import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonClass } from "@/components/ui/button";

export function Container({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>
  );
}

export function Section({
  children,
  className,
  id,
  tone = "ivory",
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
  tone?: "ivory" | "cream" | "dark" | "saffron";
  as?: "section" | "div" | "article" | "aside";
}) {
  const tones = {
    ivory: "bg-ivory text-brown",
    cream: "bg-cream text-brown",
    dark: "bg-brown text-ivory on-dark",
    saffron: "bg-terracotta text-white on-dark",
  } as const;
  return (
    <Tag id={id} className={cn("relative py-16 sm:py-20 lg:py-24", tones[tone], className)}>
      {children}
    </Tag>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  tone = "light",
  className,
  id,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
  id?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-3xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2
        id={id}
        className={cn(
          "text-3xl leading-[1.12] sm:text-4xl lg:text-[2.9rem]",
          tone === "dark" ? "text-ivory" : "text-brown"
        )}
      >
        {title}
      </h2>
      {intro && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed sm:text-lg",
            tone === "dark" ? "text-cream/80" : "text-taupe"
          )}
        >
          {intro}
        </p>
      )}
    </div>
  );
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("eyebrow mb-3", className)}>{children}</p>;
}

type BadgeTone = "default" | "saffron" | "green" | "gold" | "muted";

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    default: "bg-cream text-brown border-gold/40",
    saffron: "bg-saffron/10 text-terracotta border-saffron/30",
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    gold: "bg-gold/15 text-[#7a5a24] border-gold/40",
    muted: "bg-sand/60 text-taupe border-taupe/25",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide uppercase",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Editorial "call to action" row with primary + secondary actions. */
export function CtaRow({
  primary,
  secondary,
  className,
}: {
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-4", className)}>
      <Link href={primary.href} className={buttonClass("primary", "md")}>
        {primary.label}
      </Link>
      {secondary && (
        <Link href={secondary.href} className={buttonClass("secondary", "md")}>
          {secondary.label}
        </Link>
      )}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-taupe">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden className="text-gold">
                /
              </span>
            )}
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-terracotta">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-brown">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
