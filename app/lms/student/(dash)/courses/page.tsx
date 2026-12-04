import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentCourses } from "@/lib/queries/student";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My courses" };

export default async function MyCoursesPage() {
  const user = await requirePageUser(["STUDENT"]);
  const courses = await getStudentCourses(user.id);

  return (
    <>
      <PageHeader title="My courses" description="Pick up right where you left off." />
      {courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen />}
          title="No courses yet"
          description="Once you enrol in a course, it will appear here."
          action={
            <Button asChild size="sm">
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {courses.map((c) => (
            <article key={c.courseId} className="surface-pop flex gap-3 p-2.5 sm:flex-col sm:gap-0">
              {/* Phones: compact row (thumbnail left); larger screens: card. */}
              <div className="w-28 shrink-0 self-start sm:w-auto sm:self-auto">
                <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col pb-0.5 sm:px-2.5 sm:pb-2.5 sm:pt-4">
                <div className="hidden flex-wrap gap-2 sm:flex">
                  <Badge variant="primary">{c.category}</Badge>
                  {c.completed && (
                    <Badge variant="success">
                      <CheckCircle2 /> Completed
                    </Badge>
                  )}
                </div>
                <h2 className="text-[15px] font-semibold leading-snug sm:mt-3 sm:text-base">{c.title}</h2>
                <p className="mt-0.5 text-xs text-muted sm:mt-1 sm:text-sm">
                  {c.teacherName} · {c.lessonCount} lessons
                </p>
                <div className="mt-2 flex items-center gap-3 sm:mt-4">
                  <Progress value={c.progressPercent} className="flex-1" size="sm" />
                  <span className="text-xs font-medium tabular-nums text-muted">{c.progressPercent}%</span>
                </div>
                {c.lastAccessedAt && (
                  <p className="mt-2 hidden text-xs text-muted sm:block">Last opened {formatDate(c.lastAccessedAt, { day: "numeric", month: "short" })}</p>
                )}
                <div className="min-h-3 flex-1 sm:min-h-4" />
                <Button asChild block size="sm" className="mt-2 sm:mt-0 sm:h-10">
                  <Link href={`/lms/student/learn/${c.courseId}`}>
                    {c.completed ? "Review course" : c.progressPercent > 0 ? "Continue" : "Start course"} <ArrowRight />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
