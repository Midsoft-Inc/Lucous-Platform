import Link from "next/link";
import { ArrowRight, BookOpen, Clock, UserRound } from "lucide-react";
import type { CourseCardData } from "@/lib/queries/courses";
import { formatDuration } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseThumbnail } from "./course-thumbnail";
import { Price } from "./price";

export const LEVEL_LABEL = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" } as const;

export function CourseCard({ course, priority }: { course: CourseCardData; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface p-2.5 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-primary/25 hover:shadow-lift">
      <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority={priority} />
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="primary">{course.category}</Badge>
          <Badge variant="success">{LEVEL_LABEL[course.level]}</Badge>
        </div>
        <h3 className="t-h3 mt-3 transition-colors group-hover:text-primary">
          {/* Stretched link: the whole card opens the course page. */}
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
            {course.title}
          </Link>
        </h3>
        <ul className="mb-4 mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
          <li className="inline-flex items-center gap-1.5">
            <UserRound className="size-3.5" aria-hidden /> {course.teacherName}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <BookOpen className="size-3.5" aria-hidden /> {course.lessonCount} lessons
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden /> {formatDuration(course.durationMinutes)}
          </li>
        </ul>
        <div className="mt-auto border-t border-border pt-4">
          <Price price={course.price} discountPrice={course.discountPrice} />
          {/* Buttons sit above the stretched link. */}
          <div className="relative z-10 mt-3 grid grid-cols-2 gap-2">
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
      </div>
    </article>
  );
}
