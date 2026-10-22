import { Container, Breadcrumbs } from "@/components/ui/section";
import { ScrollReveal } from "@/components/animations/gsap";

/**
 * Editorial header used by every public content page: breadcrumb trail,
 * eyebrow, large heading and optional intro — inside the warm ivory canvas.
 */
export function PageHeader({
  eyebrow,
  title,
  intro,
  breadcrumbs,
  children,
  tone = "ivory",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  children?: React.ReactNode;
  tone?: "ivory" | "cream" | "dark";
}) {
  const toneClasses =
    tone === "dark"
      ? "bg-brown text-ivory on-dark"
      : tone === "cream"
        ? "bg-cream text-brown"
        : "bg-ivory text-brown";

  return (
    <header className={`relative overflow-hidden ${toneClasses}`}>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-24 size-80 rounded-full border border-gold/25"
      />
      <Container className="py-12 sm:py-16 lg:py-20">
        <ScrollReveal y={24} duration={0.7}>
          {breadcrumbs && (
            <div className="mb-6">
              <Breadcrumbs items={breadcrumbs} />
            </div>
          )}
          {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
          <h1 className="max-w-4xl font-display text-[clamp(2.1rem,5.4vw,3.6rem)] leading-[1.06] font-semibold tracking-tight">
            {title}
          </h1>
          {intro && (
            <p
              className={`mt-5 max-w-3xl text-base leading-relaxed sm:text-lg ${
                tone === "dark" ? "text-cream/80" : "text-taupe"
              }`}
            >
              {intro}
            </p>
          )}
          {children && <div className="mt-8">{children}</div>}
        </ScrollReveal>
      </Container>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="ornament-rule" />
      </div>
    </header>
  );
}
