import { Container } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/states";

/** Route-level loading state for public pages (App Router loading.tsx). */
export default function Loading() {
  return (
    <div className="bg-ivory" role="status" aria-label="Loading page">
      <Container className="py-16">
        <div className="space-y-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-12 w-2/3 max-w-xl" />
          <Skeleton className="h-5 w-1/2 max-w-2xl" />
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-4/3 w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </Container>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
