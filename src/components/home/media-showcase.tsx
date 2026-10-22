"use client";

import * as React from "react";
import { Play, Pause, ExternalLink, Volume2, ListMusic } from "lucide-react";
import { Container, Section, SectionHeading, Eyebrow, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { formatDuration, cn } from "@/lib/utils";

export interface AudioTrackData {
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  durationSeconds: number | null;
  fileUrl: string;
  thumbnailUrl: string | null;
}

export interface VideoCardData {
  slug: string;
  title: string;
  description: string | null;
  provider: "YOUTUBE" | "VIMEO" | "UPLOAD" | "EXTERNAL";
  url: string | null;
  thumbnailUrl: string | null;
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,20})/i);
  return m?.[1] ?? null;
}

/**
 * Section K — Audio & video showcase.
 * - One audio player instance at a time; the file is only fetched when a
 *   track is selected (no player explosion on page load).
 * - Videos render thumbnails; the iframe/player mounts only after the user
 *   presses play (click-to-load).
 */
export function MediaShowcase({
  tracks,
  videos,
}: {
  tracks: AudioTrackData[];
  videos: VideoCardData[];
}) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const [openVideo, setOpenVideo] = React.useState<string | null>(null);

  const active = activeIndex !== null ? tracks[activeIndex] : null;

  React.useEffect(() => {
    const el = audioRef.current;
    if (!el || !active) return;
    el.src = active.fileUrl;
    el.load();
    const tryPlay = el.play();
    if (tryPlay) tryPlay.catch(() => setPlaying(false));
    setPlaying(true);
    return () => {
      el.pause();
    };
  }, [active?.fileUrl, active]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <Section aria-labelledby="media-heading">
      <Container>
        <ScrollReveal y={30}>
          <div className="max-w-3xl">
            <Eyebrow>Audio &amp; video</Eyebrow>
            <SectionHeading
              id="media-heading"
              title={
                <>
                  Bhajans, aartis and <span className="text-saffron italic">discourses</span>
                </>
              }
              intro="Devotional audio and video published by the trust. Players load only when you press play."
            />
          </div>
        </ScrollReveal>

        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          {/* ── Audio ── */}
          <ScrollReveal y={34}>
            <div className="flex h-full flex-col rounded-3xl border border-gold/35 bg-cream/60 p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl text-brown">Devotional audio</h3>
                <ListMusic className="size-5 text-gold" aria-hidden />
              </div>

              {tracks.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No audio published yet"
                    description="Bhajans and aartis will appear here once uploaded by the media manager."
                  />
                </div>
              ) : (
                <>
                  {/* Single shared player */}
                  <div className="mt-4 rounded-2xl border border-gold/30 bg-white p-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={active ? toggle : () => setActiveIndex(0)}
                        aria-label={active && playing ? `Pause ${active.title}` : "Play selected track"}
                        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-saffron text-white transition-colors hover:bg-terracotta"
                      >
                        {active && playing ? <Pause className="size-5" aria-hidden /> : <Play className="ml-0.5 size-5" aria-hidden />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-brown">
                          {active ? active.title : "Select a track to listen"}
                        </p>
                        {active?.durationSeconds != null && (
                          <p className="text-xs text-taupe">{formatDuration(active.durationSeconds)}</p>
                        )}
                      </div>
                      <Volume2 className="size-4 text-taupe" aria-hidden />
                    </div>
                    {/* Native controls give play/pause, seek, volume & keyboard access */}
                    <audio
                      ref={audioRef}
                      controls
                      preload="none"
                      className="mt-3 h-10 w-full"
                      onPlay={() => setPlaying(true)}
                      onPause={() => setPlaying(false)}
                    />
                  </div>

                  <ul className="mt-4 max-h-72 space-y-1.5 overflow-y-auto pr-1">
                    {tracks.map((track, i) => (
                      <li key={track.slug}>
                        <button
                          type="button"
                          onClick={() => setActiveIndex(i)}
                          aria-pressed={activeIndex === i}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                            activeIndex === i
                              ? "bg-brown text-ivory"
                              : "hover:bg-white text-brown-700"
                          )}
                        >
                          <span className="w-5 text-center text-xs opacity-70">{i + 1}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{track.title}</span>
                            {track.category && (
                              <span className={cn("block truncate text-xs", activeIndex === i ? "text-cream/70" : "text-taupe")}>
                                {track.category}
                              </span>
                            )}
                          </span>
                          {track.durationSeconds != null && (
                            <span className="text-xs opacity-70">{formatDuration(track.durationSeconds)}</span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </ScrollReveal>

          {/* ── Video ── */}
          <ScrollReveal y={34} delay={0.08}>
            <div className="flex h-full flex-col rounded-3xl border border-gold/35 bg-cream/60 p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl text-brown">Discourses &amp; videos</h3>
                <ExternalLink className="size-4 text-gold" aria-hidden />
              </div>

              {videos.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No videos published yet"
                    description="Discourses and video content will appear here once published."
                  />
                </div>
              ) : (
                <ul className="mt-4 space-y-4">
                  {videos.map((video) => {
                    const ytId = video.url ? youtubeId(video.url) : null;
                    const thumb =
                      video.thumbnailUrl ??
                      (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : "/images/placeholders/video-thumb.svg");
                    const isOpen = openVideo === video.slug;
                    return (
                      <li key={video.slug} className="overflow-hidden rounded-2xl border border-gold/30 bg-white">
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
                              onClick={() => setOpenVideo(video.slug)}
                              aria-label={`Play video: ${video.title}`}
                              className="group absolute inset-0"
                            >
                              <MediaImage
                                src={thumb}
                                alt=""
                                fill
                                sizes="(max-width: 1024px) 90vw, 40vw"
                                className="h-full w-full opacity-85 transition-opacity group-hover:opacity-100"
                              />
                              <span className="absolute inset-0 flex items-center justify-center">
                                <span className="flex size-14 items-center justify-center rounded-full bg-saffron/90 text-white shadow-lg transition-transform group-hover:scale-110">
                                  <Play className="ml-1 size-6" aria-hidden />
                                </span>
                              </span>
                            </button>
                          )}
                        </div>
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="font-display text-base leading-snug text-brown">{video.title}</h4>
                            <Badge tone="muted">{video.provider.toLowerCase()}</Badge>
                          </div>
                          {video.description && (
                            <p className="mt-1 line-clamp-2 text-sm text-taupe">{video.description}</p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </ScrollReveal>
        </div>
      </Container>
    </Section>
  );
}
