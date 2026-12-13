import { Errors, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { StudentQuestion } from "@/models";

export const dynamic = "force-dynamic";

/** A student may withdraw their own question until the teacher answers it. */
export const DELETE = route<{ questionId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const { questionId } = params;
  if (!isObjectId(questionId)) throw Errors.notFound("Question not found");
  const q = await StudentQuestion.findById(questionId).select("student status").lean();
  if (!q || String(q.student) !== user.id) throw Errors.notFound("Question not found");
  if (q.status === "answered") throw Errors.badRequest("Answered questions can't be deleted");
  await StudentQuestion.deleteOne({ _id: q._id });
  return ok({ deleted: true });
});
