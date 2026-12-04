import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { CourseCard } from "@/components/courses/course-card";
import { CourseFilters } from "@/components/courses/course-filters";
import { PageHero } from "@/components/site/page-hero";
import { Container, EmptyState } from "@/components/ui/misc";
import { getPublicCategories, searchPublicCourses } from "@/lib/queries/public";

export const metadata: Metadata = {
  title: "Courses",
  description: "Browse Lucous courses: bite-sized videos, interactive games and assignments with visible progress.",
};

type SearchParams = Promise<{ q?: string; category?: string }>;

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  const { q = "", category = "" } = await searchParams;
  const [courses, categories] = await Promise.all([
    searchPublicCourses({ q, category: category || undefined }),
    getPublicCategories(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Courses"
        title="Find something you'll love learning"
        description="Every course combines short videos, simulations, games, quizzes and worksheets, so concepts really stick."
      >
        <Suspense>
          <CourseFilters categories={categories} />
        </Suspense>
      </PageHero>

      <section className="section pt-10 sm:pt-12">
        <Container>
          <p className="mb-5 text-sm font-medium text-muted" aria-live="polite">
            {courses.length} course{courses.length === 1 ? "" : "s"}
            {q && <> matching “{q}”</>}
            {category && <> in {category}</>}
          </p>
          {courses.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c, i) => (
                <div key={c.id} className="h-full animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <CourseCard course={c} priority={i < 3} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={<SearchX />} title="No courses found" description="Try a different search or clear the category filter." />
          )}
        </Container>
      </section>
    </>
  );
}
