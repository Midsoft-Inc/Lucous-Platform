import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CourseCardData } from "@/lib/queries/courses";
import { Button } from "@/components/ui/button";
import { CourseThumbnail } from "./course-thumbnail";
import { Price } from "./price";

export const LEVEL_LABEL = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" } as const;

/** Compact course card: artwork, title, price and actions. Details live on the course page. */
export function CourseCard({ course, priority }: { course: CourseCardData; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface p-2.5 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-primary/25 hover:shadow-lift">
      <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority={priority} />
      <div className="flex flex-1 flex-col px-2.5 pb-2 pt-3.5">
        <h3 className="t-h3 transition-colors group-hover:text-primary">
          {/* Stretched link: the whole card opens the course page. */}
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
            {course.title}
          </Link>
        </h3>
        <Price price={course.price} discountPrice={course.discountPrice} className="mt-2.5" />
        {/* Buttons sit above the stretched link. */}
        <div className="relative z-10 mt-auto grid grid-cols-2 gap-2 pt-4">
          <Button asChild size="sm" variant="secondary">
            <Link href={`/courses/${course.slug}`}>View details</Link>
          </Button>
          <Button asChild size="sm">
            <Link href={`/enroll/${course.id}`}>
              Enroll now <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
