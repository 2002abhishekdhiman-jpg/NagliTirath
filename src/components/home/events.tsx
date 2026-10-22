import Link from "next/link";
import { CalendarDays, MapPin, ArrowRight, History } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { buttonClass } from "@/components/ui/button";
import { formatDateTime, formatDate } from "@/lib/utils";

export interface EventCardData {
  slug: string;
  title: string;
  shortDescription: string | null;
  startsAt: Date;
  endsAt: Date;
  timeZone: string;
  location: string | null;
  coverUrl: string | null;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  cancelledNote: string | null;
}

function DateBlock({ date, timeZone }: { date: Date; timeZone: string }) {
  let day = "";
  let month = "";
  try {
    const d = new Date(date);
    day = new Intl.DateTimeFormat("en-IN", { day: "2-digit", timeZone }).format(d);
    month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone }).format(d);
  } catch {
    day = String(date.getDate()).padStart(2, "0");
    month = date.toLocaleString("en", { month: "short" });
  }
  return (
    <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-gold/40 bg-ivory">
      <span className="font-display text-xl leading-none font-semibold text-terracotta">{day}</span>
      <span className="mt-0.5 text-[0.65rem] font-semibold tracking-widest text-taupe uppercase">{month}</span>
    </div>
  );
}

/**
 * Section I — Events & programs.
 * Upcoming events come from the database with their configured dates; the
 * past archive is derived automatically from the same end dates.
 */
export function EventsSection({
  upcoming,
  pastCount,
}: {
  upcoming: EventCardData[];
  pastCount: number;
}) {
  return (
    <Section aria-labelledby="events-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>Events &amp; programs</Eyebrow>
              <SectionHeading
                id="events-heading"
                title={
                  <>
                    Upcoming gatherings and <span className="text-saffron italic">programs</span>
                  </>
                }
                intro="Schedules published by the trust, with details, locations and calendar export."
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/events" className={buttonClass("secondary", "md")}>
                All events
              </Link>
              {pastCount > 0 && (
                <Link href="/events?view=past" className={buttonClass("ghost", "md")}>
                  <History className="size-4" aria-hidden /> Past events
                </Link>
              )}
            </div>
          </div>
        </ScrollReveal>

        {upcoming.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="No upcoming programs announced"
              description="When the trust publishes new programs they will appear here automatically."
            />
          </div>
        ) : (
          <ul className="mt-10 space-y-5">
            {upcoming.map((event, i) => (
              <ScrollReveal key={event.slug} y={26} delay={i * 0.05}>
                <li>
                  <Link
                    href={`/events/${event.slug}`}
                    className="group grid gap-5 overflow-hidden rounded-3xl border border-gold/35 bg-cream/50 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-heritage sm:grid-cols-[auto_1fr_auto] sm:items-center"
                  >
                    <div className="flex items-center gap-4 sm:block">
                      <DateBlock date={event.startsAt} timeZone={event.timeZone} />
                      <span className="text-xs text-taupe sm:mt-2 sm:block">
                        {formatDate(event.startsAt)}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {event.status === "CANCELLED" ? (
                          <Badge tone="muted">Cancelled</Badge>
                        ) : (
                          <Badge tone="green">Upcoming</Badge>
                        )}
                        <span className="text-xs text-taupe">
                          {formatDateTime(event.startsAt, event.timeZone)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 truncate font-display text-xl text-brown transition-colors group-hover:text-terracotta">
                        {event.title}
                      </h3>
                      {event.shortDescription && (
                        <p className="mt-1 line-clamp-2 text-sm text-brown-700">{event.shortDescription}</p>
                      )}
                      {event.location && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-taupe">
                          <MapPin className="size-3.5 text-gold" aria-hidden />
                          {event.location}
                        </p>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-terracotta sm:self-center">
                      Details <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                  </Link>
                </li>
              </ScrollReveal>
            ))}
          </ul>
        )}

        <ScrollReveal y={20}>
          <p className="mt-8 flex items-center gap-2 text-sm text-taupe">
            <CalendarDays className="size-4 text-gold" aria-hidden />
            Events move to the past archive automatically once their end date passes.
          </p>
        </ScrollReveal>
      </Container>
    </Section>
  );
}
