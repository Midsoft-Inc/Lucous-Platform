import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { CourseCard } from "@/components/courses/course-card";
import { CourseFilters } from "@/components/courses/course-filters";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container, EmptyState, SectionHeading } from "@/components/ui/misc";
import { listCategories, listPublishedCourses } from "@/lib/queries/courses";

export const metadata: Metadata = {
  title: "Courses",
  description: "Browse Lucous courses: bite-sized videos, interactive games and assignments with visible progress.",
};

type SearchParams = Promise<{ q?: string; category?: string }>;

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", category = "" } = await searchParams;
  const [courses, categories] = await Promise.all([
    listPublishedCourses({ q, category: category || undefined }),
    listCategories(),
  ]);

  return (
    <>
      <section className="relative isolate overflow-hidden -mt-[72px] pt-[72px]">
        <GlowBlobs variant="subtle" />
        <Container className="py-16 sm:py-20">
          <SectionHeading
            eyebrow="Courses"
            title="Find something you'll love learning"
            description="Every course mixes short videos, interactive games and assignments, so concepts stick."
          />
          <div className="mt-10">
            <Suspense>
              <CourseFilters categories={categories} />
            </Suspense>
          </div>
        </Container>
      </section>

      <Container>
        <p className="mb-6 text-sm text-muted" aria-live="polite">
          {courses.length} course{courses.length === 1 ? "" : "s"}
          {q && <> matching “{q}”</>}
          {category && <> in {category}</>}
        </p>
        {courses.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c, i) => (
              <CourseCard key={c.id} course={c} priority={i < 3} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<SearchX />}
            title="No courses found"
            description="Try a different search or clear the category filter."
          />
        )}
      </Container>
    </>
  );
}
