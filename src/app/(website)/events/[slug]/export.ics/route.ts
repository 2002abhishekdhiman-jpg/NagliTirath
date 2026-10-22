import { getPublishedEvent, eventToIcs } from "@/lib/services/event.service";
import { notFound } from "next/navigation";

interface IcsExportProps {
  params: Promise<{ slug: string }>;
}

/** Calendar export: GET /events/<slug>/export.ics */
export async function GET(_request: Request, { params }: IcsExportProps) {
  const { slug } = await params;
  const event = await getPublishedEvent(slug);
  if (!event) notFound();

  const ics = eventToIcs({
    title: event.title,
    description: event.shortDescription,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    location: event.location,
    slug: event.slug,
  });

  return new Response(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
