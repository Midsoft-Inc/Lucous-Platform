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
      <PageHeader title="Assignments" description="Solve each worksheet in your notebook, then upload a photo or PDF of your work." />
      <AssignmentsBoard initial={assignments} />
    </>
  );
}
