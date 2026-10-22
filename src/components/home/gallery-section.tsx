"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Images, Expand } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface GalleryImageData {
  id: string;
  url: string;
  caption: string | null;
  alt: string;
}

export interface GalleryAlbumData {
  slug: string;
  title: string;
  description: string | null;
  imageCount: number;
  coverUrl: string | null;
  images: GalleryImageData[];
}

const ASPECTS = [
  "aspect-4/5",
  "aspect-3/2",
  "aspect-square",
  "aspect-3/4",
  "aspect-16/10",
  "aspect-4/5",
];

/**
 * Section L — Gallery: asymmetric photo grid, album filters, accessible
 * full-screen lightbox with keyboard navigation (←/→/Escape) and captions.
 */
export function GallerySection({ albums }: { albums: GalleryAlbumData[] }) {
  const allImages = React.useMemo(
    () =>
      albums.flatMap((album) =>
        album.images.map((img) => ({ ...img, albumSlug: album.slug, albumTitle: album.title }))
      ),
    [albums]
  );
  const [filter, setFilter] = React.useState<string>("all");
  const [lightbox, setLightbox] = React.useState<number | null>(null);
  const reduce = useReducedMotion();
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const lastFocus = React.useRef<HTMLElement | null>(null);

  const visible = React.useMemo(
    () => (filter === "all" ? allImages : allImages.filter((img) => img.albumSlug === filter)),
    [allImages, filter]
  );

  const open = React.useCallback(
    (index: number) => {
      lastFocus.current = document.activeElement as HTMLElement | null;
      setLightbox(index);
    },
    []
  );

  const close = React.useCallback(() => {
    setLightbox(null);
    lastFocus.current?.focus?.();
  }, []);

  React.useEffect(() => {
    if (lightbox === null) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setLightbox((i) => (i === null ? i : (i + 1) % visible.length));
      if (e.key === "ArrowLeft") setLightbox((i) => (i === null ? i : (i - 1 + visible.length) % visible.length));
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [lightbox, visible.length, close]);

  const current = lightbox !== null ? visible[lightbox] : null;

  return (
    <Section tone="cream" aria-labelledby="gallery-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <Eyebrow>Photo gallery</Eyebrow>
              <SectionHeading
                id="gallery-heading"
                title={
                  <>
                    Moments from Nangli Tirath, <span className="text-saffron italic">album by album</span>
                  </>
                }
                intro="Responsive, lazy-loaded photographs organised into albums — open any image full-screen with keyboard navigation."
              />
            </div>
            <Link href="/gallery" className={buttonClass("secondary", "md")}>
              All albums
            </Link>
          </div>
        </ScrollReveal>

        {allImages.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="No photographs published yet"
              description="Photo albums migrated from the original website will appear here once reviewed."
            />
          </div>
        ) : (
          <>
            {/* Album filters */}
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter gallery by album">
              <button
                type="button"
                onClick={() => setFilter("all")}
                aria-pressed={filter === "all"}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
                  filter === "all"
                    ? "border-brown bg-brown text-ivory"
                    : "border-gold/45 text-brown-700 hover:bg-white"
                )}
              >
                All ({allImages.length})
              </button>
              {albums.map((album) => (
                <button
                  key={album.slug}
                  type="button"
                  onClick={() => setFilter(album.slug)}
                  aria-pressed={filter === album.slug}
                  className={cn(
                    "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
                    filter === album.slug
                      ? "border-brown bg-brown text-ivory"
                      : "border-gold/45 text-brown-700 hover:bg-white"
                  )}
                >
                  {album.title} ({album.images.length})
                </button>
              ))}
            </div>

            {/* Asymmetric grid */}
            <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
              {visible.map((image, i) => (
                <li
                  key={image.id}
                  className={cn(
                    ASPECTS[i % ASPECTS.length],
                    i % 5 === 0 && "col-span-2 md:col-span-2",
                    i % 7 === 3 && "md:row-span-1"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => open(i)}
                    className="group relative block h-full w-full overflow-hidden rounded-2xl border border-gold/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
                    aria-label={`Open image: ${image.caption ?? image.alt}`}
                  >
                    <MediaImage
                      src={image.url}
                      alt={image.alt || image.caption || "Gallery photograph"}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="h-full w-full transition-transform duration-700 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-end bg-gradient-to-t from-brown/75 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      <span className="flex w-full items-center justify-between gap-2 p-3 text-left text-xs text-ivory">
                        <span className="line-clamp-2">{image.caption ?? image.alt}</span>
                        <Expand className="size-4 shrink-0" aria-hidden />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>

      {/* Lightbox */}
      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.caption ?? current.alt ?? "Gallery image"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-brown/95 p-4 on-dark"
            onClick={close}
          >
            <div className="absolute top-4 right-4 flex gap-2">
              <button
                type="button"
                ref={closeRef}
                onClick={(e) => {
                  e.stopPropagation();
                  close();
                }}
                aria-label="Close lightbox"
                className="rounded-full border border-gold/50 p-2.5 text-ivory transition-colors hover:bg-white/10"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            {visible.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((i) => (i === null ? i : (i - 1 + visible.length) % visible.length));
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-gold/50 p-3 text-ivory transition-colors hover:bg-white/10 sm:left-6"
                >
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightbox((i) => (i === null ? i : (i + 1) % visible.length));
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-gold/50 p-3 text-ivory transition-colors hover:bg-white/10 sm:right-6"
                >
                  <ChevronRight className="size-6" aria-hidden />
                </button>
              </>
            )}

            <motion.figure
              key={current.id}
              initial={reduce ? undefined : { opacity: 0, scale: 0.97 }}
              animate={reduce ? undefined : { opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="max-h-[82vh] max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <MediaImage
                src={current.url}
                alt={current.alt || current.caption || "Gallery photograph"}
                className="max-h-[72vh] w-auto rounded-xl object-contain"
                sizes="90vw"
                priority
              />
              <figcaption className="mt-4 text-center text-sm text-cream/85">
                {current.caption ?? current.alt}
                <span className="mt-1 block text-xs text-gold">
                  {(current as { albumTitle?: string }).albumTitle} · {lightbox! + 1} / {visible.length}
                </span>
              </figcaption>
            </motion.figure>

            <p className="mt-4 flex items-center gap-2 text-xs text-cream/60">
              <Images className="size-3.5" aria-hidden />
              Use ← → to navigate, Escape to close
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Section>
  );
}
