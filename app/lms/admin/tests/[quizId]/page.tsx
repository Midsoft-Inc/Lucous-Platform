import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuizEditor } from "@/components/tests/quiz-editor";
import { requirePageUser } from "@/lib/auth/session";
import { getQuizEditor, getQuizResults } from "@/lib/queries/quiz";
import { isObjectId } from "@/lib/validators";

export const metadata: Metadata = { title: "Test editor" };

export default async function AdminTestEditorPage({ params }: { params: Promise<{ quizId: string }> }) {
  const admin = await requirePageUser(["ADMIN"]);
  const { quizId } = await params;
  if (!isObjectId(quizId)) notFound();
  const data = await getQuizEditor(quizId, admin);
  if (!data) notFound();
  const results = await getQuizResults(quizId);
  return <QuizEditor key={`${data.id}-${data.questions.length}`} data={data} results={results} backHref={`/lms/admin/courses/${data.courseId}`} />;
}
