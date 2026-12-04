import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Pencil, Users } from "lucide-react";
import { CreateCourseDialog } from "@/components/builder/create-course-dialog";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getManagedCourses } from "@/lib/queries/teacher";
import { formatINR } from "@/lib/utils";

export const metadata: Metadata = { title: "My courses" };

export default async function TeacherCoursesPage() {
  const user = await requirePageUser(["TEACHER"]);
  const courses = await getManagedCourses(user);
  return (
    <>
      <PageHeader title="Courses" description="Build and publish your courses." actions={<CreateCourseDialog basePath="/lms/teacher/courses" />} />
      {courses.length === 0 ? (
        <EmptyState icon={<BookOpen />} title="No courses yet" description="Create your first course to start adding lessons." action={<CreateCourseDialog basePath="/lms/teacher/courses" />} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {courses.map((c) => (
            <article key={c.id} className="surface-pop flex gap-3 p-2.5 sm:flex-col sm:gap-0">
              {/* Phones: compact row (thumbnail left); larger screens: card. */}
              <div className="w-28 shrink-0 self-start sm:w-auto sm:self-auto">
                <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col pb-0.5 sm:px-2.5 sm:pb-2.5 sm:pt-4">
                <div className="flex flex-wrap gap-2">
                  {c.status === "PUBLISHED" ? <Badge variant="success">Published</Badge> : <Badge>Draft</Badge>}
                  <Badge variant="outline">
                    <Users /> {c.students}
                  </Badge>
                </div>
                <h2 className="mt-2 text-[15px] font-semibold leading-snug sm:mt-3 sm:text-base">{c.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {c.lessonCount} lessons · {c.price ? formatINR(c.discountPrice ?? c.price) : "Free"}
                </p>
                <div className="min-h-3 flex-1 sm:min-h-4" />
                <Button asChild variant="secondary" size="sm" block className="mt-2 sm:mt-0 sm:h-10">
                  <Link href={`/lms/teacher/courses/${c.id}`}>
                    <Pencil /> Open builder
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
