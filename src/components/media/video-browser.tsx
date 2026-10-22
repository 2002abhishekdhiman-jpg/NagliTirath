"use client";

import * as React from "react";
import { Play, ExternalLink, Search } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { EmptyState } from "@/components/ui/states";
import { formatDuration, cn } from "@/lib/utils";

export interface VideoBrowserItem {
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  provider: "YOUTUBE" | "VIMEO" | "UPLOAD" | "EXTERNAL";
  url: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,20})/i);
  return m?.[1] ?? null;
}

/**
 * Video browser: search + category filters; the player mounts only after the
 * user presses play (no third-party scripts load on initial page view).
 */
export function VideoBrowser({ videos }: { videos: VideoBrowserItem[] }) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [open, setOpen] = React.useState<string | null>(null);

  const categories = React.useMemo(
    () => Array.from(new Set(videos.map((v) => v.category).filter(Boolean))) as string[],
    [videos]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return videos.filter((v) => {
      const matchQ = !q || v.title.toLowerCase().includes(q) || (v.description ?? "").toLowerCase().includes(q);
      const matchC = category === "all" || v.category === category;
      return matchQ && matchC;
    });
  }, [videos, query, category]);

  if (videos.length === 0) {
    return (
      <EmptyState
        title="No videos published yet"
        description="Discourses, aarti recordings and other video content will appear here once published."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-taupe" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos…"
            aria-label="Search videos"
            className="w-full rounded-full border border-gold/45 bg-white py-2.5 pr-4 pl-10 text-sm text-brown placeholder:text-taupe/70 focus:border-saffron focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
              category === "all" ? "border-brown bg-brown text-ivory" : "border-gold/45 text-brown-700 hover:bg-white"
            )}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-colors",
                category === c ? "border-brown bg-brown text-ivory" : "border-gold/45 text-brown-700 hover:bg-white"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No videos match your search" description="Try a different keyword or clear the category filter." />
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {filtered.map((video) => {
            const ytId = video.url ? youtubeId(video.url) : null;
            const thumb =
              video.thumbnailUrl ??
              (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : "/images/placeholders/video-thumb.svg");
            const isOpen = open === video.slug;
            return (
              <li key={video.slug} className="overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-heritage transition-all hover:shadow-heritage-lg">
                <div className="relative aspect-video bg-brown">
                  {isOpen ? (
                    video.provider === "YOUTUBE" && ytId ? (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1`}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full"
                      />
                    ) : video.provider === "UPLOAD" && video.url ? (
                      <video src={video.url} controls autoPlay className="absolute inset-0 h-full w-full" />
                    ) : video.url ? (
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 flex items-center justify-center gap-2 text-ivory hover:text-gold"
                      >
                        Open video <ExternalLink className="size-4" aria-hidden />
                      </a>
                    ) : null
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOpen(video.slug)}
                      aria-label={`Play video: ${video.title}`}
                      className="group absolute inset-0"
                    >
                      <MediaImage
                        src={thumb}
                        alt=""
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="h-full w-full opacity-85 transition-opacity group-hover:opacity-100"
                      />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex size-16 items-center justify-center rounded-full bg-saffron/90 text-white shadow-lg transition-transform group-hover:scale-110">
                          <Play className="ml-1 size-7" aria-hidden />
                        </span>
                      </span>
                      {video.durationSeconds != null && (
                        <span className="absolute right-3 bottom-3 rounded-md bg-brown/85 px-2 py-0.5 text-xs font-medium text-ivory">
                          {formatDuration(video.durationSeconds)}
                        </span>
                      )}
                    </button>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg leading-snug text-brown">{video.title}</h2>
                    <span className="rounded-full border border-gold/40 px-2.5 py-0.5 text-[0.62rem] font-semibold tracking-wide text-taupe uppercase">
                      {video.provider.toLowerCase()}
                    </span>
                  </div>
                  {video.category && <p className="mt-1 text-xs text-saffron">{video.category}</p>}
                  {video.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brown-700">{video.description}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
