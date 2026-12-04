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
    <article className="group relative flex h-full flex-col rounded-3xl border border-border bg-surface p-3 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-glow">
      <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority={priority} />
      <div className="flex flex-1 flex-col p-3 pt-5">
        <div className="flex flex-wrap gap-2">
          <Badge variant="accent">{course.category}</Badge>
          <Badge variant="outline">{LEVEL_LABEL[course.level]}</Badge>
        </div>
        <h3 className="mt-3 text-xl font-bold leading-snug transition-colors group-hover:text-primary">
          {/* Stretched link: the whole card opens the course page. */}
          <Link href={`/courses/${course.slug}`} className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none">
            {course.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{course.shortDescription}</p>
        <ul className="mb-5 mt-5 flex flex-wrap gap-x-4 gap-y-1.5 rounded-2xl bg-surface-2/70 px-3 py-2.5 text-xs text-muted">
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
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
          <Price price={course.price} discountPrice={course.discountPrice} />
          {/* Sits above the stretched link. */}
          <Button asChild size="sm" variant="gradient" className="relative z-10 px-5">
            <Link href={`/enroll/${course.id}`}>
              Enroll now <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
