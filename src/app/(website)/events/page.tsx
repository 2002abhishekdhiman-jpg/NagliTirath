import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState, PageContentSkeleton } from "@/components/ui/states";
import { Pagination } from "@/components/content/pagination";
import { listUpcomingEvents, listPastEvents } from "@/lib/services/event.service";
import { formatDateTime, formatDate, cn } from "@/lib/utils";
import { MapPin, CalendarDays, ArrowRight, History } from "lucide-react";

export const metadata: Metadata = {
  title: "Events & Programs",
  description:
    "Upcoming and past events and programs at Nangli Tirath — schedules, locations, details and calendar export.",
  alternates: { canonical: "/events" },
};

interface EventsPageProps {
  searchParams: Promise<{ view?: string; page?: string; q?: string }>;
}

// URL data (searchParams) is read inside a Suspense-wrapped child so the
// instant static shell stays URL-independent (Cache Components pattern).
export default function EventsPage({ searchParams }: EventsPageProps) {
  return (
    <Suspense fallback={<PageContentSkeleton />}>
      <EventsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function EventsContent({ searchParams }: EventsPageProps) {
  const sp = await searchParams;
  const view = sp.view === "past" ? "past" : "upcoming";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const q = sp.q?.trim();

  const [upcoming, past] = await Promise.all([
    listUpcomingEvents(50),
    listPastEvents({ page, pageSize: 12, q: q || undefined }),
  ]);

  const isPast = view === "past";

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Events & Programs — Nangli Tirath",
          url: "/events",
          mainEntity: {
            "@type": "EventList",
            event: upcoming.slice(0, 10).map((e) => ({
              "@type": "Event",
              name: e.title,
              startDate: e.startsAt.toISOString(),
              endDate: e.endsAt.toISOString(),
              location: e.location
                ? { "@type": "Place", name: e.location, address: e.location }
                : undefined,
              eventStatus: e.status === "CANCELLED" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
            })),
          },
        }}
      />

      <PageHeader
        eyebrow="Events"
        title={
          <>
            Events &amp; <span className="text-saffron italic">programs</span>
          </>
        }
        intro="Programs published by the trust. Past events remain archived automatically once their scheduled end date passes."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Events" }]}
      >
        {/* View switch */}
        <div className="inline-flex rounded-full border border-gold/45 p-1" role="tablist" aria-label="Event views">
          <Link
            href="/events"
            role="tab"
            aria-selected={!isPast}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors",
              !isPast ? "bg-brown text-ivory" : "text-brown-700 hover:text-brown"
            )}
          >
            <CalendarDays className="size-4" aria-hidden /> Upcoming
          </Link>
          <Link
            href="/events?view=past"
            role="tab"
            aria-selected={isPast}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-colors",
              isPast ? "bg-brown text-ivory" : "text-brown-700 hover:text-brown"
            )}
          >
            <History className="size-4" aria-hidden /> Past archive
          </Link>
        </div>
      </PageHeader>

      <Section aria-label={isPast ? "Past events" : "Upcoming events"}>
        <Container>
          {!isPast ? (
            upcoming.length === 0 ? (
              <EmptyState
                title="No upcoming programs announced"
                description="When the trust publishes new programs, they will appear here automatically. Browse the past archive for earlier events."
                action={
                  <Link href="/events?view=past" className="text-sm font-medium text-terracotta hover:underline">
                    View past events →
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {upcoming.map((event, i) => (
                  <ScrollReveal key={event.slug} y={32} delay={Math.min(i * 0.05, 0.25)}>
                    <Link
                      href={`/events/${event.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-heritage-lg"
                    >
                      <div className="relative aspect-16/9 overflow-hidden">
                        {event.coverUrl ? (
                          <MediaImage
                            src={event.coverUrl}
                            alt=""
                            fill
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-cream pattern-arches">
                            <CalendarDays className="size-10 text-gold" aria-hidden />
                          </div>
                        )}
                        <div className="absolute top-3 left-3">
                          {event.status === "CANCELLED" ? (
                            <Badge tone="muted">Cancelled</Badge>
                          ) : (
                            <Badge tone="green">Upcoming</Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <p className="text-xs font-medium tracking-wide text-saffron uppercase">
                          {formatDateTime(event.startsAt, event.timeZone)}
                        </p>
                        <h2 className="mt-1.5 font-display text-xl leading-snug text-brown transition-colors group-hover:text-terracotta">
                          {event.title}
                        </h2>
                        {event.shortDescription && (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brown-700">
                            {event.shortDescription}
                          </p>
                        )}
                        {event.location && (
                          <p className="mt-3 flex items-center gap-1.5 text-xs text-taupe">
                            <MapPin className="size-3.5 text-gold" aria-hidden />
                            {event.location}
                          </p>
                        )}
                        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-terracotta">
                          Event details <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                        </span>
                      </div>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>
            )
          ) : past.items.length === 0 ? (
            <EmptyState
              title={q ? `No past events match “${q}”` : "No past events archived yet"}
              description="Past programs will collect here automatically as their end dates pass."
            />
          ) : (
            <>
              <form method="GET" action="/events" className="mb-6 flex max-w-md gap-2" role="search">
                <input type="hidden" name="view" value="past" />
                <label htmlFor="past-q" className="sr-only">
                  Search past events
                </label>
                <input
                  id="past-q"
                  type="search"
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Search past events…"
                  className="flex-1 rounded-full border border-gold/45 bg-white px-4 py-2.5 text-sm text-brown placeholder:text-taupe/70 focus:border-saffron focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-brown px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta"
                >
                  Search
                </button>
              </form>

              <ol className="space-y-4">
                {past.items.map((event) => (
                  <li key={event.slug}>
                    <Link
                      href={`/events/${event.slug}`}
                      className="group flex items-start gap-5 rounded-2xl border border-gold/30 bg-cream/50 p-5 transition-all hover:border-gold/70 hover:shadow-heritage"
                    >
                      <div className="hidden w-24 shrink-0 text-right sm:block">
                        <span className="block text-sm font-semibold text-terracotta">
                          {formatDate(event.startsAt)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-lg text-brown transition-colors group-hover:text-terracotta">
                          {event.title}
                        </h2>
                        {event.location && (
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-taupe">
                            <MapPin className="size-3.5 text-gold" aria-hidden />
                            {event.location}
                          </p>
                        )}
                        {event.shortDescription && (
                          <p className="mt-1.5 line-clamp-2 text-sm text-brown-700">{event.shortDescription}</p>
                        )}
                      </div>
                      <ArrowRight
                        className="ml-auto size-4 shrink-0 text-taupe transition-all group-hover:translate-x-1 group-hover:text-terracotta"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ol>
              <Pagination
                basePath="/events"
                page={past.meta.page}
                totalPages={past.meta.totalPages}
                searchParams={{ view: "past", q }}
              />
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
