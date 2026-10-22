import type { Metadata } from "next";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section } from "@/components/ui/section";
import { VideoBrowser } from "@/components/media/video-browser";
import { listPublishedVideos } from "@/lib/services/media-content.service";

export const metadata: Metadata = {
  title: "Videos & Discourses",
  description:
    "Discourses and video content from Nangli Tirath — click-to-load players with no third-party scripts on initial page load.",
  alternates: { canonical: "/media/video" },
};

export default async function VideoPage() {
  const { items } = await listPublishedVideos({ page: 1, pageSize: 50 });

  const videos = items.map((v) => ({
    slug: v.slug,
    title: v.title,
    description: v.description,
    category: v.category,
    provider: v.provider,
    url: v.url ?? (v.mediaAsset ? `/api/v1/media/file/${v.mediaAsset.key}` : null),
    thumbnailUrl: v.thumbnailUrl,
    durationSeconds: v.durationSeconds,
  }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Videos & Discourses — Nangli Tirath",
          url: "/media/video",
        }}
      />

      <PageHeader
        eyebrow="Media · Video"
        title={
          <>
            Discourses &amp; <span className="text-saffron italic">videos</span>
          </>
        }
        intro="Video content loads only when you press play — no third-party player scripts run until then."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Media", href: "/media" },
          { label: "Video" },
        ]}
      />

      <Section aria-label="Video list">
        <Container>
          <VideoBrowser videos={videos} />
        </Container>
      </Section>
    </>
  );
}
