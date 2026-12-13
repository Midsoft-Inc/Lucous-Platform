import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { toQuestionViews } from "@/lib/questions";
import { isObjectId } from "@/lib/validators";
import { StudentQuestion } from "@/models";

export const dynamic = "force-dynamic";

async function load(user: Awaited<ReturnType<typeof requireUser>>, questionId: string) {
  if (!isObjectId(questionId)) throw Errors.notFound("Question not found");
  const q = await StudentQuestion.findById(questionId);
  if (!q) throw Errors.notFound("Question not found");
  await requireCourseAccess(user, q.course);
  return q;
}

/** Answer a student's question (or edit the answer). */
export const PATCH = route<{ questionId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const q = await load(user, params.questionId);
  const body = await parseBody(req, z.object({ answer: z.string().trim().min(1, "Write an answer first").max(5000) }));
  q.answer = body.answer;
  q.status = "answered";
  q.answeredBy = user.id as unknown as typeof q.answeredBy;
  q.answeredAt = new Date();
  await q.save();
  const [view] = await toQuestionViews([q.toObject()]);
  return ok({ question: view });
});

/** Remove a question (for example a duplicate or an off-topic message). */
export const DELETE = route<{ questionId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const q = await load(user, params.questionId);
  await q.deleteOne();
  return ok({ deleted: true });
});
