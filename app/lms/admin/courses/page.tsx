import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Star } from "lucide-react";
import { CreateCourseDialog } from "@/components/builder/create-course-dialog";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getManagedCourses } from "@/lib/queries/teacher";
import { formatDate, formatINR } from "@/lib/utils";

export const metadata: Metadata = { title: "Courses" };

export default async function AdminCoursesPage() {
  const admin = await requirePageUser(["ADMIN"]);
  const courses = await getManagedCourses(admin);
  return (
    <>
      <PageHeader
        title="Courses"
        description="Every course on Lucous. Open one to edit content, assign a teacher or publish."
        actions={<CreateCourseDialog basePath="/lms/admin/courses" />}
      />
      {courses.length === 0 ? (
        <EmptyState title="No courses yet" />
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <Table>
            <THead>
              <tr>
                <TH>Course</TH>
                <TH>Teacher</TH>
                <TH>Status</TH>
                <TH className="text-right">Price</TH>
                <TH className="text-right">Students</TH>
                <TH>Updated</TH>
                <TH className="text-right"><span className="sr-only">Edit</span></TH>
              </tr>
            </THead>
            <TBody>
              {courses.map((c) => (
                <TR key={c.id}>
                  <TD>
                    <p className="flex items-center gap-1.5 font-medium">
                      {c.featured && <Star className="size-3.5 fill-primary text-primary" aria-label="Featured" />}
                      {c.title}
                    </p>
                    <p className="text-xs text-muted">{c.category} · {c.lessonCount} lessons</p>
                  </TD>
                  <TD className="text-muted">{c.teacherName}</TD>
                  <TD>{c.status === "PUBLISHED" ? <Badge variant="success">Published</Badge> : <Badge>Draft</Badge>}</TD>
                  <TD className="text-right tabular-nums">
                    {c.discountPrice != null ? (
                      <>
                        {formatINR(c.discountPrice)} <span className="text-xs text-muted line-through">{formatINR(c.price)}</span>
                      </>
                    ) : c.price ? (
                      formatINR(c.price)
                    ) : (
                      "Free"
                    )}
                  </TD>
                  <TD className="text-right tabular-nums">{c.students}</TD>
                  <TD className="whitespace-nowrap text-muted">{formatDate(c.updatedAt, { day: "numeric", month: "short" })}</TD>
                  <TD className="text-right">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/lms/admin/courses/${c.id}`}><Pencil /> Edit</Link>
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </>
  );
}
