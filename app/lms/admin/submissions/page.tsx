import type { Metadata } from "next";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { GradingBoard } from "@/components/grading/grading-board";
import { requirePageUser } from "@/lib/auth/session";
import { listCourseOptions } from "@/lib/queries/admin";
import { getGradingQueue } from "@/lib/queries/teacher";

export const metadata: Metadata = { title: "Submissions" };

type SP = Promise<{ status?: string; course?: string }>;

export default async function AdminSubmissionsPage({ searchParams }: { searchParams: SP }) {
  const admin = await requirePageUser(["ADMIN"]);
  const { status, course } = await searchParams;
  const s = status === "GRADED" ? "GRADED" : status === "SUBMITTED" ? "SUBMITTED" : undefined;
  const [rows, courses] = await Promise.all([getGradingQueue(admin, { status: s, courseId: course }), listCourseOptions()]);
  return (
    <>
      <PageHeader title="Submissions" description="All assignment submissions. Grade, download or delete." />
      <FilterBar
        fields={[
          { name: "status", type: "select", label: "Status", options: [{ value: "SUBMITTED", label: "Pending" }, { value: "GRADED", label: "Graded" }] },
          { name: "course", type: "select", label: "Course", options: courses },
        ]}
      />
      <GradingBoard rows={rows} canDelete />
    </>
  );
}
