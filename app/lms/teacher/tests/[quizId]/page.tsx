import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuizEditor } from "@/components/tests/quiz-editor";
import { requirePageUser } from "@/lib/auth/session";
import { getQuizEditor, getQuizResults } from "@/lib/queries/quiz";
import { isObjectId } from "@/lib/validators";

export const metadata: Metadata = { title: "Test editor" };

export default async function TeacherTestEditorPage({ params }: { params: Promise<{ quizId: string }> }) {
  const user = await requirePageUser(["TEACHER"]);
  const { quizId } = await params;
  if (!isObjectId(quizId)) notFound();
  const data = await getQuizEditor(quizId, user);
  if (!data) notFound();
  const results = await getQuizResults(quizId);
  return <QuizEditor key={`${data.id}-${data.questions.length}`} data={data} results={results} backHref={`/lms/teacher/courses/${data.courseId}`} />;
}
