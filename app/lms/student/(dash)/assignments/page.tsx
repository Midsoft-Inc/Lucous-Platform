import type { Metadata } from "next";
import { AssignmentsBoard } from "@/components/assignments/assignments-board";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentAssignments } from "@/lib/queries/student";

export const metadata: Metadata = { title: "Assignments" };

export default async function AssignmentsPage() {
  const user = await requirePageUser(["STUDENT"]);
  const assignments = await getStudentAssignments(user.id);
  return (
    <>
      <PageHeader title="My assignments" description="Download worksheets, upload your work and see feedback from your teachers." />
      <AssignmentsBoard initial={assignments} />
    </>
  );
}
