import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { getManagedCourses, getManagedStudents } from "@/lib/queries/teacher";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Students" };

type SP = Promise<{ q?: string; course?: string; progress?: string }>;

export default async function TeacherStudentsPage({ searchParams }: { searchParams: SP }) {
  const user = await requirePageUser(["TEACHER"]);
  const { q, course, progress } = await searchParams;
  const [courses, all] = await Promise.all([getManagedCourses(user), getManagedStudents(user, { q, courseId: course })]);
  const students = all.filter((s) =>
    progress === "not-started" ? s.averageProgress === 0 : progress === "in-progress" ? s.averageProgress > 0 && s.averageProgress < 100 : progress === "completed" ? s.averageProgress === 100 : true,
  );

  return (
    <>
      <PageHeader title="Students" description={`${students.length} student${students.length === 1 ? "" : "s"} across your courses`} />
      <FilterBar
        fields={[
          { name: "q", type: "search", label: "Search", placeholder: "Search name, email or Learner ID" },
          { name: "course", type: "select", label: "Course", options: courses.map((c) => ({ value: c.id, label: c.title })) },
          {
            name: "progress",
            type: "select",
            label: "Progress",
            options: [
              { value: "not-started", label: "Not started" },
              { value: "in-progress", label: "In progress" },
              { value: "completed", label: "Completed" },
            ],
          },
        ]}
      />
      {students.length === 0 ? (
        <EmptyState icon={<Users />} title="No students found" />
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <Table>
            <THead>
              <tr>
                <TH>Student</TH>
                <TH>Courses</TH>
                <TH>Progress</TH>
                <TH>Last active</TH>
              </tr>
            </THead>
            <TBody>
              {students.map((s) => (
                <TR key={s.id}>
                  <TD>
                    <Link href={`/lms/teacher/students/${s.id}`} className="flex items-center gap-3 hover:underline">
                      <Avatar name={s.name} src={s.avatarUrl} size="sm" />
                      <span>
                        <span className="block font-medium">{s.name}</span>
                        <span className="block font-mono text-xs text-muted">{s.learnerId}</span>
                      </span>
                    </Link>
                  </TD>
                  <TD className="text-muted">{s.courses.map((c) => c.title).join(", ")}</TD>
                  <TD>
                    <div className="flex w-36 items-center gap-2">
                      <Progress value={s.averageProgress} size="sm" />
                      <span className="w-9 text-right text-xs tabular-nums text-muted">{s.averageProgress}%</span>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap text-muted">{s.lastActiveAt ? formatDate(s.lastActiveAt, { day: "numeric", month: "short" }) : "Never"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </>
  );
}
