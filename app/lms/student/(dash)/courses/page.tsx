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
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <article key={c.courseId} className="flex flex-col rounded-2xl border border-border bg-surface p-3 shadow-soft">
              <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} />
              <div className="flex flex-1 flex-col p-3 pt-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="accent">{c.category}</Badge>
                  {c.completed && (
                    <Badge variant="success">
                      <CheckCircle2 /> Completed
                    </Badge>
                  )}
                </div>
                <h2 className="mt-3 text-2xl leading-tight">{c.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {c.teacherName} · {c.lessonCount} lessons
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <Progress value={c.progressPercent} className="flex-1" />
                  <span className="text-sm tabular-nums text-muted">{c.progressPercent}%</span>
                </div>
                {c.lastAccessedAt && (
                  <p className="mt-2 text-xs text-muted">Last opened {formatDate(c.lastAccessedAt, { day: "numeric", month: "short" })}</p>
                )}
                <Button asChild className="mt-5" variant={c.progressPercent > 0 ? "primary" : "gradient"}>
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
