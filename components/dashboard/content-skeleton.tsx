import { Skeleton } from "@/components/ui/misc";

/** Instant placeholder for dashboard pages while their data loads (the shell stays visible). */
export function ContentSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-56 max-w-full" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-4 h-56 rounded-2xl" />
    </div>
  );
}
