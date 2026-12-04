import type { Metadata } from "next";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { GradingBoard } from "@/components/grading/grading-board";
import { requirePageUser } from "@/lib/auth/session";
import { getGradingQueue, getManagedCourses } from "@/lib/queries/teacher";

export const metadata: Metadata = { title: "Grading" };

type SP = Promise<{ status?: string; course?: string }>;

export default async function GradingPage({ searchParams }: { searchParams: SP }) {
  const user = await requirePageUser(["TEACHER"]);
  const { status = "SUBMITTED", course } = await searchParams;
  const s = status === "GRADED" ? "GRADED" : status === "ALL" ? undefined : "SUBMITTED";
  const [courses, rows] = await Promise.all([getManagedCourses(user), getGradingQueue(user, { status: s, courseId: course })]);
  return (
    <>
      <PageHeader title="Grading" description={s === "SUBMITTED" ? `${rows.length} submission${rows.length === 1 ? "" : "s"} waiting, oldest first` : "Submissions"} />
      <FilterBar
        fields={[
          {
            name: "status",
            type: "select",
            label: "Status",
            options: [
              { value: "SUBMITTED", label: "Pending" },
              { value: "GRADED", label: "Graded" },
              { value: "ALL", label: "Everything" },
            ],
          },
          { name: "course", type: "select", label: "Course", options: courses.map((c) => ({ value: c.id, label: c.title })) },
        ]}
      />
      <GradingBoard rows={rows} />
    </>
  );
}
