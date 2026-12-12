import type { Metadata } from "next";
import { FileQuestion } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { TestsBoard } from "@/components/tests/tests-board";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentTests } from "@/lib/queries/quiz";

export const metadata: Metadata = { title: "Tests" };

export default async function StudentTestsPage() {
  const user = await requirePageUser(["STUDENT"]);
  const tests = await getStudentTests(user.id);

  return (
    <>
      <PageHeader title="Tests" description="Chapter quizzes and final tests. Your best score counts." />
      {tests.length === 0 ? <EmptyState icon={<FileQuestion />} title="No tests yet" description="Quizzes and tests will appear here." /> : <TestsBoard tests={tests} />}
    </>
  );
}
