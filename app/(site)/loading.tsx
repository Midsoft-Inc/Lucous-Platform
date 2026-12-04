import { Container, Skeleton } from "@/components/ui/misc";

export default function SiteLoading() {
  return (
    <Container className="py-16" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-14 w-2/3 max-w-xl" />
      <Skeleton className="mt-4 h-5 w-full max-w-lg" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-80 rounded-2xl" />
        ))}
      </div>
    </Container>
  );
}
