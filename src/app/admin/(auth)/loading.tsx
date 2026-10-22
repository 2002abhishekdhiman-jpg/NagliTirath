import { Skeleton } from "@/components/ui/states";

export default function AuthLoading() {
  return (
    <div className="flex flex-col gap-4" aria-label="Loading">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-4 w-56" />
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-11 w-full rounded-full" />
    </div>
  );
}
