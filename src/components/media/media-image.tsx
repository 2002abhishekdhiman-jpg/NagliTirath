import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Image slot used across the site.
 *
 * - Local SVG placeholders are rendered unoptimized (Next's optimizer rejects
 *   SVG) while keeping width/height/lazy behaviour.
 * - Raster photos (uploads from Admin → Media) go through next/image
 *   optimization with responsive `sizes`.
 */
export function MediaImage({
  src,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
  fill = false,
  objectPosition,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
  objectPosition?: string;
}) {
  const isSvg = Boolean(src && src.toLowerCase().endsWith(".svg"));
  const isRemote = Boolean(src && /^https?:\/\//.test(src));

  if (!src) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-xl bg-cream text-center text-xs tracking-wide text-taupe uppercase",
          className
        )}
        role="img"
        aria-label={`${alt} (photograph pending)`}
      >
        Photograph pending
      </div>
    );
  }

  if (isSvg || isRemote) {
    // Placeholders + external thumbnails: render directly (lazy by default).
    if (fill) {
      return (
        <span className={cn("absolute inset-0 block", className)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src!}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            className={cn("h-full w-full object-cover", imgClassName)}
            style={objectPosition ? { objectPosition } : undefined}
          />
        </span>
      );
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        className={cn("object-cover", className, imgClassName)}
        style={objectPosition ? { objectPosition } : undefined}
      />
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", imgClassName)}
        style={objectPosition ? { objectPosition } : undefined}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={1200}
      height={800}
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className, imgClassName)}
      style={objectPosition ? { objectPosition } : undefined}
    />
  );
}
