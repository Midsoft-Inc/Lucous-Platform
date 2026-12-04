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
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <article key={c.id} className="surface-pop flex flex-col p-2.5">
              <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} />
              <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-4">
                <div className="flex flex-wrap gap-2">
                  {c.status === "PUBLISHED" ? <Badge variant="success">Published</Badge> : <Badge>Draft</Badge>}
                  <Badge variant="outline">
                    <Users /> {c.students}
                  </Badge>
                </div>
                <h2 className="mt-3 text-base font-semibold leading-snug">{c.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {c.lessonCount} lessons · {c.price ? formatINR(c.discountPrice ?? c.price) : "Free"}
                </p>
                <div className="min-h-4 flex-1" />
                <Button asChild variant="secondary" block>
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
