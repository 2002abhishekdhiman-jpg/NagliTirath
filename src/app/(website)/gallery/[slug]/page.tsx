import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { AlbumViewer } from "@/components/media/album-viewer";
import { ScrollReveal } from "@/components/animations/gsap";
import { getPublishedAlbum, listPublishedAlbums } from "@/lib/services/media-content.service";
import { mediaFileUrl } from "@/lib/utils";
import { ChevronLeft, Images } from "lucide-react";

interface AlbumPageProps {
  params: Promise<{ slug: string }>;
}

// Per-URL dynamic detail page: opting out of instant-shell validation keeps
// the correct 404 status for unknown slugs (notFound() behind a streaming
// boundary would degrade to a 200 response).
export const instant = false;

export async function generateMetadata({ params }: AlbumPageProps): Promise<Metadata> {
  const { slug } = await params;
  const album = await getPublishedAlbum(slug);
  if (!album) return { title: "Album not found" };
  return {
    title: `${album.title} — Photo Gallery`,
    description: album.description ?? `Photographs from ${album.title}.`,
    alternates: { canonical: `/gallery/${album.slug}` },
  };
}

export default async function GalleryAlbumPage({ params }: AlbumPageProps) {
  const { slug } = await params;
  const album = await getPublishedAlbum(slug);
  if (!album) notFound();

  const others = (await listPublishedAlbums()).filter((a) => a.slug !== album.slug).slice(0, 4);
  const images = album.images.map((img) => ({
    id: img.id,
    url: mediaFileUrl(img.mediaAsset.key),
    caption: img.caption ?? img.mediaAsset.caption,
    alt: img.alt || img.mediaAsset.alt || img.mediaAsset.caption || `${album.title} photograph`,
  }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          name: album.title,
          description: album.description ?? undefined,
          url: `/gallery/${album.slug}`,
          numberOfItems: images.length,
        }}
      />

      <PageHeader
        eyebrow="Gallery album"
        title={album.title}
        intro={album.description ?? undefined}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Gallery", href: "/gallery" },
          { label: album.title },
        ]}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gold">
            <Images className="size-3" aria-hidden /> {images.length} photograph{images.length === 1 ? "" : "s"}
          </Badge>
          {album.isFeatured && <Badge tone="saffron">Featured album</Badge>}
        </div>
      </PageHeader>

      <Section aria-label="Album photographs">
        <Container>
          <ScrollReveal y={30}>
            {images.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-gold/50 bg-cream/50 px-6 py-12 text-center text-sm text-taupe">
                This album has no published photographs yet.
              </p>
            ) : (
              <AlbumViewer images={images} albumTitle={album.title} />
            )}
          </ScrollReveal>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-gold/30 pt-6">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-taupe hover:text-brown"
            >
              <ChevronLeft className="size-4" aria-hidden /> All albums
            </Link>
            {others.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {others.map((a) => (
                  <Link
                    key={a.slug}
                    href={`/gallery/${a.slug}`}
                    className="rounded-full border border-gold/40 px-4 py-1.5 text-xs font-medium text-brown-700 transition-colors hover:bg-cream"
                  >
                    {a.title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Container>
      </Section>
    </>
  );
}
