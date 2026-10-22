import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { HeritageIntro } from "@/components/home/heritage-intro";
import { WisdomSection } from "@/components/home/wisdom";
import { GurusSection } from "@/components/home/gurus";
import { TimelineSection } from "@/components/home/timeline";
import { AshramsSection } from "@/components/home/ashrams";
import { EventsSection } from "@/components/home/events";
import { LibrarySection } from "@/components/home/library-section";
import { MediaShowcase } from "@/components/home/media-showcase";
import {
  GallerySection,
  type GalleryAlbumData,
  type GalleryImageData,
} from "@/components/home/gallery-section";
import { VisitSection } from "@/components/home/visit-section";

import { getPublicSettings, getHomeSections, getVisitInfo } from "@/lib/services/site.service";
import { listPublishedGurus } from "@/lib/services/guru.service";
import { listPublishedTimeline } from "@/lib/services/timeline.service";
import { listPublishedAshrams } from "@/lib/services/ashram.service";
import { listUpcomingEvents, listPastEvents } from "@/lib/services/event.service";
import { listPublishedBooks } from "@/lib/services/book.service";
import { listFeaturedTeachings } from "@/lib/services/teaching.service";
import {
  listFeaturedAudio,
  listFeaturedVideos,
  listPublishedAlbums,
} from "@/lib/services/media-content.service";
import { mediaFileUrl, excerpt } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Nangli Tirath — Nangli Dham, spiritual heritage" },
  description:
    "Explore the history, gurus, teachings, digital library, devotional media and visitor information of Nangli Tirath (Nangli Dham).",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Nangli Tirath — Nangli Dham, spiritual heritage",
    url: "/",
  },
};

const DEFAULT_DESCRIPTION =
  "Official website of Nangli Tirath (Nangli Dham) — history, gurus, teachings, digital library, media and visitor information.";

export default async function HomePage() {
  const [
    settings,
    sections,
    visit,
    gurus,
    timeline,
    ashrams,
    upcoming,
    past,
    booksPage,
    teachings,
    audio,
    videos,
    albums,
  ] = await Promise.all([
    getPublicSettings(),
    getHomeSections(),
    getVisitInfo(),
    listPublishedGurus(),
    listPublishedTimeline(),
    listPublishedAshrams(),
    listUpcomingEvents(4),
    listPastEvents({ page: 1, pageSize: 1 }),
    listPublishedBooks({ page: 1, pageSize: 4, sort: "relevance" }),
    listFeaturedTeachings(1),
    listFeaturedAudio(5),
    listFeaturedVideos(4),
    listPublishedAlbums(),
  ]);

  const description = String(settings["site.description"] ?? DEFAULT_DESCRIPTION);
  const contact = (settings["site.contact"] ?? {}) as Record<string, string>;
  const contactEmail = typeof contact.email === "string" ? contact.email.trim() : undefined;

  const sortedGurus = [...gurus]
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .slice(0, 3)
    .map((g) => ({
      slug: g.slug,
      name: g.name,
      title: g.title,
      portraitUrl: g.portraitUrl,
      shortBio: g.shortBio ?? (g.biography ? excerpt(g.biography, 380) : null),
      periodLabel: g.periodLabel,
    }));

  const galleryAlbums: GalleryAlbumData[] = albums.map((album) => ({
    slug: album.slug,
    title: album.title,
    description: album.description,
    imageCount: album._count.images,
    coverUrl: album.coverMedia ? mediaFileUrl(album.coverMedia.key) : null,
    images: album.images
      .filter((img) => img.mediaAsset)
      .map((img) => ({
        id: img.id,
        url: mediaFileUrl(img.mediaAsset.key),
        caption: img.caption ?? img.mediaAsset.caption,
        alt: img.alt || img.mediaAsset.alt || img.mediaAsset.caption || "Nangli Tirath photograph",
      })) as GalleryImageData[],
  }));

  return (
    <>
      <Hero description={description} />

      {sections.intro !== false && <HeritageIntro description={description} />}

      {sections.wisdom !== false && (
        <WisdomSection
          teaching={
            teachings[0]
              ? {
                  slug: teachings[0].slug,
                  title: teachings[0].title,
                  summary: teachings[0].summary,
                  guru: teachings[0].guru,
                }
              : null
          }
          book={
            booksPage.items[0]
              ? {
                  slug: booksPage.items[0].slug,
                  title: booksPage.items[0].title,
                  authorAttributed: booksPage.items[0].authorAttributed,
                  language: booksPage.items[0].language,
                  coverUrl: booksPage.items[0].coverUrl,
                }
              : null
          }
        />
      )}

      {sections.gurus !== false && <GurusSection gurus={sortedGurus} />}

      {sections.timeline !== false && (
        <TimelineSection
          entries={timeline.map((t) => ({
            id: t.id,
            dateLabel: t.dateLabel,
            title: t.title,
            description: t.description,
            source: t.source,
            relatedGuru: t.relatedGuru,
          }))}
        />
      )}

      {sections.ashrams !== false && (
        <AshramsSection
          ashrams={ashrams.slice(0, 3).map((a) => ({
            slug: a.slug,
            name: a.name,
            location: a.location,
            address: a.address,
            description: a.description,
            coverUrl: a.coverUrl,
            mapUrl: a.mapUrl,
          }))}
        />
      )}

      {sections.events !== false && (
        <EventsSection
          upcoming={upcoming.map((e) => ({
            slug: e.slug,
            title: e.title,
            shortDescription: e.shortDescription,
            startsAt: e.startsAt,
            endsAt: e.endsAt,
            timeZone: e.timeZone,
            location: e.location,
            coverUrl: e.coverUrl,
            status: e.status,
            cancelledNote: e.cancelledNote,
          }))}
          pastCount={past.meta.total}
        />
      )}

      {sections.library !== false && (
        <LibrarySection
          total={booksPage.meta.total}
          books={booksPage.items.map((b) => ({
            slug: b.slug,
            title: b.title,
            authorAttributed: b.authorAttributed,
            language: b.language,
            description: b.description,
            coverUrl: b.coverUrl,
            downloadAllowed: b.downloadAllowed,
            readOnline: b.readOnline,
            category: b.category ? { slug: b.category.slug, name: b.category.name } : null,
          }))}
        />
      )}

      {sections.media !== false && (
        <MediaShowcase
          tracks={audio.map((t) => ({
            slug: t.slug,
            title: t.title,
            description: t.description,
            category: t.category,
            durationSeconds: t.durationSeconds,
            fileUrl: mediaFileUrl(t.mediaAsset.key),
            thumbnailUrl: t.thumbnailUrl,
          }))}
          videos={videos.map((v) => ({
            slug: v.slug,
            title: v.title,
            description: v.description,
            provider: v.provider,
            url: v.url ?? (v.mediaAsset ? mediaFileUrl(v.mediaAsset.key) : null),
            thumbnailUrl: v.thumbnailUrl,
          }))}
        />
      )}

      {sections.gallery !== false && <GallerySection albums={galleryAlbums} />}

      {sections.visit !== false && <VisitSection info={visit} contactEmail={contactEmail} />}
    </>
  );
}
