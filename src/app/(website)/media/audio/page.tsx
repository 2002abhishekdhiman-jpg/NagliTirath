import type { Metadata } from "next";
import { PageHeader } from "@/components/content/page-header";
import { JsonLd } from "@/components/content/json-ld";
import { Container, Section } from "@/components/ui/section";
import { AudioBrowser } from "@/components/media/audio-browser";
import { listPublishedAudio } from "@/lib/services/media-content.service";
import { mediaFileUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Devotional Audio",
  description:
    "Bhajans, aartis and devotional audio from Nangli Tirath — searchable, with a single accessible player.",
  alternates: { canonical: "/media/audio" },
};

export default async function AudioPage() {
  const { items } = await listPublishedAudio({ page: 1, pageSize: 50 });

  const tracks = items.map((t) => ({
    slug: t.slug,
    title: t.title,
    description: t.description,
    category: t.category,
    durationSeconds: t.durationSeconds ?? t.mediaAsset.durationSeconds,
    fileUrl: mediaFileUrl(t.mediaAsset.key),
    thumbnailUrl: t.thumbnailUrl,
  }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Devotional Audio — Nangli Tirath",
          url: "/media/audio",
        }}
      />

      <PageHeader
        eyebrow="Media · Audio"
        title={
          <>
            Bhajans, aartis &amp; <span className="text-saffron italic">recordings</span>
          </>
        }
        intro="Search the audio archive and listen with a single shared player — native controls provide play/pause, seeking, volume and full keyboard accessibility."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Media", href: "/media" },
          { label: "Audio" },
        ]}
      />

      <Section aria-label="Audio list">
        <Container>
          <AudioBrowser tracks={tracks} />
        </Container>
      </Section>
    </>
  );
}
