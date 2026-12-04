import type { Metadata } from "next";
import { EnrollmentsTable, ManualEnrollDialog } from "@/components/admin/enrollments-admin";
import { FilterBar, Pager } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { listCourseOptions, listEnrollments } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Enrollments" };

type SP = Promise<{ q?: string; course?: string; status?: string; page?: string }>;

export default async function AdminEnrollmentsPage({ searchParams }: { searchParams: SP }) {
  await requirePageUser(["ADMIN"]);
  const [data, courses] = await Promise.all([listEnrollments(await searchParams), listCourseOptions()]);
  return (
    <>
      <PageHeader title="Enrollments" description={`${data.total} enrolment${data.total === 1 ? "" : "s"}`} actions={<ManualEnrollDialog courses={courses} />} />
      <FilterBar
        fields={[
          { name: "q", type: "search", label: "Search", placeholder: "Student name, email or Learner ID" },
          { name: "course", type: "select", label: "Course", options: courses },
          {
            name: "status",
            type: "select",
            label: "Status",
            options: [
              { value: "ACTIVE", label: "Active" },
              { value: "REVOKED", label: "Revoked" },
              { value: "REFUND_FLAGGED", label: "Refund flagged" },
            ],
          },
        ]}
      />
      <EnrollmentsTable rows={data.rows} />
      <Pager page={data.page} pages={data.pages} />
    </>
  );
}
