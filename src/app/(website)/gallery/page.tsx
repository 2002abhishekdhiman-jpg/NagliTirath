import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { listPublishedAlbums } from "@/lib/services/media-content.service";
import { mediaFileUrl, excerpt } from "@/lib/utils";
import { Images, ArrowRight, Star } from "lucide-react";

export const metadata: Metadata = {
  title: "Photo Gallery",
  description:
    "Photo albums of Nangli Tirath — captions, descriptions and an accessible full-screen lightbox with keyboard navigation.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const albums = await listPublishedAlbums();

  const coverOf = (album: (typeof albums)[number]) =>
    album.coverMedia ? mediaFileUrl(album.coverMedia.key) : album.images[0]?.mediaAsset
      ? mediaFileUrl(album.images[0].mediaAsset.key)
      : null;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Photo Gallery — Nangli Tirath",
          url: "/gallery",
        }}
      />

      <PageHeader
        eyebrow="Gallery"
        title={
          <>
            Photographs in <span className="text-saffron italic">albums</span>
          </>
        }
        intro="Every album opens into an accessible lightbox with captions, descriptions and keyboard navigation."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Gallery" }]}
      />

      <Section aria-label="Gallery albums">
        <Container>
          {albums.length === 0 ? (
            <EmptyState
              title="No photo albums published yet"
              description="Albums migrated from the original website will appear here once photographs are reviewed and published."
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {albums.map((album, i) => (
                <ScrollReveal key={album.slug} y={34} delay={Math.min(i * 0.05, 0.25)}>
                  <Link
                    href={`/gallery/${album.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all duration-300 hover:-translate-y-1.5 hover:shadow-heritage-lg"
                  >
                    <div className="relative aspect-4/3 overflow-hidden">
                      {coverOf(album) ? (
                        <MediaImage
                          src={coverOf(album)}
                          alt={`${album.title} — album cover`}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-cream pattern-arches">
                          <Images className="size-10 text-gold" aria-hidden />
                        </div>
                      )}
                      <div className="absolute top-3 left-3 flex gap-2">
                        {album.isFeatured && <Badge tone="gold"><Star className="size-3" aria-hidden /> Featured</Badge>}
                        <Badge tone="muted">{album._count.images} photos</Badge>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="font-display text-xl text-brown transition-colors group-hover:text-terracotta">
                        {album.title}
                      </h2>
                      {album.description && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-taupe">
                          {excerpt(album.description, 160)}
                        </p>
                      )}
                      <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-terracotta">
                        View album <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
