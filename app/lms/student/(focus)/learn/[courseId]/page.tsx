import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoursePlayer } from "@/components/player/course-player";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentTest } from "@/lib/queries/quiz";
import { getPlayerData, getStudentAssignments } from "@/lib/queries/student";
import { isObjectId } from "@/lib/validators";
import { touchLastLesson } from "@/services/progress";

export const metadata: Metadata = { title: "Learn" };

type Props = { params: Promise<{ courseId: string }>; searchParams: Promise<{ lesson?: string }> };

export default async function LearnPage({ params, searchParams }: Props) {
  const user = await requirePageUser(["STUDENT"]);
  const { courseId } = await params;
  const { lesson } = await searchParams;
  if (!isObjectId(courseId)) notFound();

  const data = await getPlayerData(user.id, courseId, lesson && isObjectId(lesson) ? lesson : undefined);
  if (!data) notFound();

  await touchLastLesson(user.id, courseId, data.current.id);
  const assignment =
    data.current.type === "assignment" && data.current.assignmentId
      ? ((await getStudentAssignments(user.id, { assignmentId: data.current.assignmentId }))[0] ?? null)
      : null;

  const test =
    (data.current.type === "quiz" || data.current.type === "exam") && data.current.quizId ? await getStudentTest(user.id, data.current.quizId) : null;

  return <CoursePlayer key={data.current.id} data={data} assignment={assignment} test={test} />;
}
