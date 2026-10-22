"use client";

import * as React from "react";
import { Play, Pause, ListMusic, Search } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { EmptyState } from "@/components/ui/states";
import { formatDuration, cn } from "@/lib/utils";

export interface AudioBrowserTrack {
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  durationSeconds: number | null;
  fileUrl: string;
  thumbnailUrl: string | null;
}

/**
 * Audio browser: client-side search/category filtering over the published
 * list, with ONE shared <audio> element (loaded on demand via preload="none").
 */
export function AudioBrowser({ tracks }: { tracks: AudioBrowserTrack[] }) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<string>("all");
  const [activeSlug, setActiveSlug] = React.useState<string | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement>(null);

  const categories = React.useMemo(
    () => Array.from(new Set(tracks.map((t) => t.category).filter(Boolean))) as string[],
    [tracks]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      const matchQ =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q);
      const matchC = category === "all" || t.category === category;
      return matchQ && matchC;
    });
  }, [tracks, query, category]);

  const active = filtered.find((t) => t.slug === activeSlug) ?? null;

  React.useEffect(() => {
    const el = audioRef.current;
    if (!el || !active) return;
    if (!el.src.endsWith(active.fileUrl)) {
      el.src = active.fileUrl;
      el.load();
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [active?.fileUrl, active]);

  const select = (slug: string) => {
    const el = audioRef.current;
    if (activeSlug === slug && el) {
      if (el.paused) {
        el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      } else {
        el.pause();
        setPlaying(false);
      }
      return;
    }
    setActiveSlug(slug);
  };

  if (tracks.length === 0) {
    return (
      <EmptyState
        title="No audio published yet"
        description="Bhajans, aartis and devotional recordings will appear here once uploaded by the media manager."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-taupe" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tracks…"
            aria-label="Search audio tracks"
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

      {/* Shared player */}
      <div className="rounded-3xl border border-gold/35 bg-cream/60 p-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => (active ? select(active.slug) : filtered[0] && select(filtered[0].slug))}
            aria-label={active && playing ? `Pause ${active.title}` : "Play selected track"}
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-saffron text-white transition-colors hover:bg-terracotta"
          >
            {active && playing ? <Pause className="size-5" aria-hidden /> : <Play className="ml-0.5 size-5" aria-hidden />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-brown">
              {active ? active.title : "Select a track to listen"}
            </p>
            <p className="truncate text-xs text-taupe">
              {active
                ? [active.category, active.durationSeconds ? formatDuration(active.durationSeconds) : null]
                    .filter(Boolean)
                    .join(" · ") || "Now playing"
                : `${filtered.length} track${filtered.length === 1 ? "" : "s"} available`}
            </p>
          </div>
          <ListMusic className="size-5 text-gold" aria-hidden />
        </div>
        <audio
          ref={audioRef}
          controls
          preload="none"
          className="mt-3 h-10 w-full"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
      </div>

      {/* Track list */}
      {filtered.length === 0 ? (
        <EmptyState title="No tracks match your search" description="Try a different keyword or clear the category filter." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {filtered.map((track, i) => (
            <li key={track.slug}>
              <button
                type="button"
                onClick={() => select(track.slug)}
                aria-pressed={activeSlug === track.slug}
                className={cn(
                  "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all",
                  activeSlug === track.slug
                    ? "border-brown bg-brown text-ivory"
                    : "border-gold/30 bg-white hover:border-gold/70 hover:shadow-heritage"
                )}
              >
                <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl">
                  <MediaImage
                    src={track.thumbnailUrl ?? "/images/placeholders/audio-thumb.svg"}
                    alt=""
                    fill
                    sizes="60px"
                    className="h-full w-full"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{track.title}</span>
                  <span
                    className={cn(
                      "mt-0.5 block truncate text-xs",
                      activeSlug === track.slug ? "text-cream/70" : "text-taupe"
                    )}
                  >
                    {[track.category, track.durationSeconds ? formatDuration(track.durationSeconds) : null]
                      .filter(Boolean)
                      .join(" · ") || `Track ${i + 1}`}
                  </span>
                  {track.description && (
                    <span
                      className={cn(
                        "mt-1 line-clamp-1 block text-xs",
                        activeSlug === track.slug ? "text-cream/60" : "text-taupe/80"
                      )}
                    >
                      {track.description}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full",
                    activeSlug === track.slug && playing
                      ? "bg-ivory text-brown"
                      : "bg-saffron/10 text-saffron"
                  )}
                  aria-hidden
                >
                  {activeSlug === track.slug && playing ? (
                    <Pause className="size-4" />
                  ) : (
                    <Play className="ml-0.5 size-4" />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
