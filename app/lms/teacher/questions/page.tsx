import type { Metadata } from "next";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { QuestionsInbox } from "@/components/questions/questions-inbox";
import { requirePageUser } from "@/lib/auth/session";
import { managedCourseIds } from "@/lib/course-access";
import { getTeacherQuestions } from "@/lib/questions";
import { getManagedCourses } from "@/lib/queries/teacher";

export const metadata: Metadata = { title: "Questions" };
export const dynamic = "force-dynamic";

type SP = Promise<{ status?: string; course?: string }>;

export default async function TeacherQuestionsPage({ searchParams }: { searchParams: SP }) {
  const user = await requirePageUser(["TEACHER", "ADMIN"]);
  const { status = "open", course } = await searchParams;
  const s = status === "answered" ? "answered" : status === "all" ? undefined : "open";
  const [courses, ids] = await Promise.all([getManagedCourses(user), managedCourseIds(user)]);
  const { questions, openCount } = await getTeacherQuestions(ids, { status: s, courseId: course });
  return (
    <>
      <PageHeader title="Questions" description={openCount ? `${openCount} question${openCount === 1 ? "" : "s"} waiting for an answer` : "All questions answered"} />
      <FilterBar
        fields={[
          {
            name: "status",
            type: "select",
            label: "Status",
            options: [
              { value: "open", label: "Unanswered" },
              { value: "answered", label: "Answered" },
              { value: "all", label: "All" },
            ],
          },
          { name: "course", type: "select", label: "Course", options: courses.map((c) => ({ value: c.id, label: c.title })) },
        ]}
      />
      <QuestionsInbox key={`${s}-${course ?? ""}`} initial={questions} />
    </>
  );
}
