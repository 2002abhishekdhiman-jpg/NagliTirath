"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Images } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { cn } from "@/lib/utils";

export interface AlbumImage {
  id: string;
  url: string;
  caption: string | null;
  alt: string;
}

/**
 * Album photo grid + full-screen lightbox.
 * Keyboard: ←/→ navigate, Escape closes. Focus returns to the trigger.
 */
export function AlbumViewer({ images, albumTitle }: { images: AlbumImage[]; albumTitle: string }) {
  const [open, setOpen] = React.useState<number | null>(null);
  const reduce = useReducedMotion();
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const lastFocus = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (open === null) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      lastFocus.current?.focus?.();
    };
  }, [open, images.length]);

  const current = open !== null ? images[open] : null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5">
        {images.map((image, i) => (
          <li
            key={image.id}
            className={cn("aspect-4/5 overflow-hidden", i % 5 === 0 && "col-span-2 aspect-3/2")}
          >
            <button
              type="button"
              onClick={() => {
                lastFocus.current = document.activeElement as HTMLElement | null;
                setOpen(i);
              }}
              aria-label={`Open image ${i + 1} of ${images.length}: ${image.caption ?? image.alt}`}
              className="group relative block h-full w-full overflow-hidden rounded-2xl border border-gold/25"
            >
              <MediaImage
                src={image.url}
                alt={image.alt || image.caption || `${albumTitle} photograph`}
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                className="h-full w-full transition-transform duration-700 group-hover:scale-105"
              />
              {image.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brown/80 to-transparent p-3 text-left text-xs text-ivory opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {image.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.caption ?? current.alt ?? `${albumTitle} image`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-brown/95 p-4 on-dark"
            onClick={() => setOpen(null)}
          >
            <button
              type="button"
              ref={closeRef}
              aria-label="Close lightbox"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(null);
              }}
              className="absolute top-4 right-4 rounded-full border border-gold/50 p-2.5 text-ivory transition-colors hover:bg-white/10"
            >
              <X className="size-5" aria-hidden />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length));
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
                    setOpen((i) => (i === null ? i : (i + 1) % images.length));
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
                alt={current.alt || current.caption || `${albumTitle} photograph`}
                className="max-h-[72vh] w-auto rounded-xl object-contain"
                sizes="90vw"
                priority
              />
              <figcaption className="mt-4 text-center text-sm text-cream/85">
                {current.caption ?? current.alt}
                <span className="mt-1 block text-xs text-gold">
                  {open! + 1} / {images.length}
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
    </>
  );
}
