import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section, Badge } from "@/components/ui/section";
import { MediaImage } from "@/components/media/media-image";
import { ScrollReveal } from "@/components/animations/gsap";
import { EmptyState } from "@/components/ui/states";
import { buttonClass } from "@/components/ui/button";
import {
  listFeaturedAudio,
  listFeaturedVideos,
} from "@/lib/services/media-content.service";
import { formatDuration, excerpt } from "@/lib/utils";
import { Headphones, Video, Images, ArrowRight, Play } from "lucide-react";

export const metadata: Metadata = {
  title: "Media Centre",
  description:
    "Media centre of Nangli Tirath — devotional audio, discourses and video, and the photo gallery.",
  alternates: { canonical: "/media" },
};

export default async function MediaHubPage() {
  const [audio, videos] = await Promise.all([listFeaturedAudio(3), listFeaturedVideos(3)]);

  const columns = [
    {
      href: "/media/audio",
      icon: Headphones,
      title: "Devotional audio",
      text: "Bhajans, aartis and recordings — one shared accessible player, loaded on demand.",
      cta: "Browse audio",
    },
    {
      href: "/media/video",
      icon: Video,
      title: "Discourses & video",
      text: "Videos and discourses; players load only when you press play.",
      cta: "Browse videos",
    },
    {
      href: "/gallery",
      icon: Images,
      title: "Photo gallery",
      text: "Albums of photographs with captions and an accessible full-screen lightbox.",
      cta: "Open gallery",
    },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Media Centre — Nangli Tirath",
          url: "/media",
        }}
      />

      <PageHeader
        eyebrow="Media centre"
        title={
          <>
            Audio, video &amp; <span className="text-saffron italic">photographs</span>
          </>
        }
        intro="Devotional media published by the trust. Players and full-resolution images load only when needed."
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Media" }]}
      />

      <Section aria-label="Media categories">
        <Container>
          <div className="grid gap-6 md:grid-cols-3">
            {columns.map((col, i) => (
              <ScrollReveal key={col.href} y={32} delay={i * 0.07}>
                <Link
                  href={col.href}
                  className="group flex h-full flex-col rounded-3xl border border-gold/30 bg-white p-7 shadow-heritage transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/70 hover:shadow-heritage-lg"
                >
                  <span className="flex size-12 items-center justify-center rounded-2xl border border-gold/40 bg-cream text-saffron">
                    <col.icon className="size-6" aria-hidden />
                  </span>
                  <h2 className="mt-5 font-display text-xl text-brown transition-colors group-hover:text-terracotta">
                    {col.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-taupe">{col.text}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-terracotta">
                    {col.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </Container>
      </Section>

      <Section tone="cream" aria-label="Featured media">
        <Container className="grid gap-10 lg:grid-cols-2">
          {/* Featured audio */}
          <ScrollReveal y={30}>
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-brown">Featured audio</h2>
                <Link href="/media/audio" className={buttonClass("ghost", "sm")}>
                  All audio
                </Link>
              </div>
              {audio.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="No audio yet" description="Published tracks will be featured here." />
                </div>
              ) : (
                <ul className="mt-5 space-y-3">
                  {audio.map((track) => (
                    <li key={track.slug}>
                      <Link
                        href="/media/audio"
                        className="group flex items-center gap-4 rounded-2xl border border-gold/30 bg-white p-4 transition-all hover:border-gold/70 hover:shadow-heritage"
                      >
                        <span className="relative block size-14 shrink-0 overflow-hidden rounded-xl">
                          <MediaImage
                            src={track.thumbnailUrl ?? "/images/placeholders/audio-thumb.svg"}
                            alt=""
                            fill
                            sizes="60px"
                            className="h-full w-full"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-brown/40 text-ivory opacity-0 transition-opacity group-hover:opacity-100">
                            <Play className="ml-0.5 size-5" aria-hidden />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-brown group-hover:text-terracotta">
                            {track.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-taupe">
                            {[track.category, track.durationSeconds ? formatDuration(track.durationSeconds) : null]
                              .filter(Boolean)
                              .join(" · ") || "Listen"}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </ScrollReveal>

          {/* Featured videos */}
          <ScrollReveal y={30} delay={0.08}>
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-brown">Featured videos</h2>
                <Link href="/media/video" className={buttonClass("ghost", "sm")}>
                  All videos
                </Link>
              </div>
              {videos.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="No videos yet" description="Published videos will be featured here." />
                </div>
              ) : (
                <ul className="mt-5 space-y-3">
                  {videos.map((video) => (
                    <li key={video.slug}>
                      <Link
                        href="/media/video"
                        className="group flex items-center gap-4 rounded-2xl border border-gold/30 bg-white p-4 transition-all hover:border-gold/70 hover:shadow-heritage"
                      >
                        <span className="relative block aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-brown">
                          <MediaImage
                            src={video.thumbnailUrl ?? "/images/placeholders/video-thumb.svg"}
                            alt=""
                            fill
                            sizes="120px"
                            className="h-full w-full opacity-90"
                          />
                          <span className="absolute inset-0 flex items-center justify-center">
                            <Play className="size-6 text-ivory" aria-hidden />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-brown group-hover:text-terracotta">
                            {video.title}
                          </span>
                          <span className="mt-0.5 line-clamp-2 block text-xs text-taupe">
                            {excerpt(video.description ?? "", 110) || video.provider.toLowerCase()}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </ScrollReveal>
        </Container>
      </Section>
    </>
  );
}
