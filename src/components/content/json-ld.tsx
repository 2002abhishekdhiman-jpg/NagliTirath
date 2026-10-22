/**
 * JSON-LD structured data. The payload comes from database content; never
 * fabricate schema.org fields (ratings, prices, addresses) that are unknown.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // JSON must not contain a closing script sequence.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
