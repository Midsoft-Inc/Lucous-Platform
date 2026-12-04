import { Skeleton } from "@/components/ui/misc";

export default function LmsLoading() {
  return (
    <div className="mx-auto w-full max-w-content px-4 py-10 sm:px-6 lg:px-10" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-12 w-72" />
      <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-6 h-64 rounded-2xl" />
    </div>
  );
}
