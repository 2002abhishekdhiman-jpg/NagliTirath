import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedEvent, isEventPast } from "@/lib/services/event.service";
import { formatDateTime, formatDate, absoluteUrl } from "@/lib/utils";
import { CalendarDays, MapPin, Clock, ExternalLink, ChevronLeft, Download, UserCheck } from "lucide-react";

interface EventPageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublishedEvent(slug);
  if (!event) return { title: "Event not found" };
  return {
    title: event.seoTitle ?? `${event.title} — Events`,
    description: event.seoDescription ?? event.shortDescription ?? undefined,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      type: "article",
      title: event.title,
      description: event.shortDescription ?? undefined,
    },
  };
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { slug } = await params;
  const event = await getPublishedEvent(slug);
  if (!event) notFound();

  const isPast = await isEventPast(event.endsAt);
  const registrationOpen =
    Boolean(event.registrationUrl) && event.status === "PUBLISHED" && !isPast;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: event.title,
          description: event.shortDescription ?? undefined,
          startDate: event.startsAt.toISOString(),
          endDate: event.endsAt.toISOString(),
          eventStatus:
            event.status === "CANCELLED"
              ? "https://schema.org/EventCancelled"
              : "https://schema.org/EventScheduled",
          location: event.location ? { "@type": "Place", name: event.location } : undefined,
          url: absoluteUrl(`/events/${event.slug}`),
        }}
      />

      <PageHeader
        eyebrow={isPast ? "Past event" : "Event"}
        title={event.title}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Events", href: "/events" },
          { label: event.title },
        ]}
      >
        <div className="flex flex-wrap items-center gap-2">
          {event.status === "CANCELLED" ? (
            <Badge tone="muted">Cancelled</Badge>
          ) : isPast ? (
            <Badge tone="muted">Completed</Badge>
          ) : (
            <Badge tone="green">Upcoming</Badge>
          )}
          {event.location && <Badge tone="gold">{event.location}</Badge>}
        </div>
      </PageHeader>

      <Section aria-label="Event details">
        <Container className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <ScrollReveal y={30}>
            <article>
              {event.coverUrl && (
                <figure className="mb-8 overflow-hidden rounded-[2rem] shadow-heritage">
                  <MediaImage
                    src={event.coverUrl}
                    alt={event.title}
                    className="aspect-16/9 w-full"
                    sizes="(max-width: 768px) 100vw, 60vw"
                  />
                </figure>
              )}

              {event.status === "CANCELLED" && event.cancelledNote && (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl border border-terracotta/40 bg-terracotta/5 p-5 text-sm text-brown-700"
                >
                  <strong className="text-terracotta">This event has been cancelled.</strong>{" "}
                  {event.cancelledNote}
                </div>
              )}

              {event.shortDescription && (
                <p className="mb-6 border-l-[3px] border-gold pl-5 font-display text-lg leading-relaxed text-brown italic">
                  {event.shortDescription}
                </p>
              )}

              <Prose html={event.description} />
              {!event.description && (
                <p className="text-sm text-taupe">
                  A full description will appear here once published by the trust.
                </p>
              )}
            </article>
          </ScrollReveal>

          <ScrollReveal y={36} delay={0.08}>
            <aside className="space-y-6">
              <div className="rounded-3xl border border-gold/35 bg-cream/60 p-6">
                <h2 className="font-display text-lg text-brown">When &amp; where</h2>
                <ul className="mt-4 space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <div>
                      <p className="font-medium text-brown">Starts</p>
                      <p className="text-brown-700">{formatDateTime(event.startsAt, event.timeZone)}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Clock className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <div>
                      <p className="font-medium text-brown">Ends</p>
                      <p className="text-brown-700">{formatDateTime(event.endsAt, event.timeZone)}</p>
                    </div>
                  </li>
                  {event.location && (
                    <li className="flex items-start gap-3">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                      <div>
                        <p className="font-medium text-brown">Location</p>
                        <p className="text-brown-700">{event.location}</p>
                      </div>
                    </li>
                  )}
                  <li className="flex items-start gap-3">
                    <ExternalLink className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
                    <div>
                      <p className="font-medium text-brown">Time zone</p>
                      <p className="text-brown-700">{event.timeZone}</p>
                    </div>
                  </li>
                </ul>

                <div className="mt-6 space-y-3">
                  {registrationOpen && (
                    <a
                      href={event.registrationUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-saffron px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-terracotta"
                    >
                      <UserCheck className="size-4" aria-hidden /> Register for this event
                    </a>
                  )}
                  {!registrationOpen && event.registrationUrl && (
                    <p className="text-xs text-taupe">
                      Registration for this event is closed or the event has ended. The original
                      registration link is preserved below for reference.
                    </p>
                  )}
                  {event.calendarExport && (
                    <a
                      href={`/events/${event.slug}/export.ics`}
                      download={`${event.slug}.ics`}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-gold/60 px-6 py-3 text-sm font-medium text-brown transition-colors hover:bg-white"
                    >
                      <Download className="size-4" aria-hidden /> Add to calendar
                    </a>
                  )}
                  {event.registrationUrl && !registrationOpen && (
                    <a
                      href={event.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-xs text-terracotta hover:underline"
                    >
                      {event.registrationUrl}
                    </a>
                  )}
                </div>
              </div>

              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-taupe hover:text-brown"
              >
                <ChevronLeft className="size-4" aria-hidden /> All events
              </Link>
            </aside>
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
