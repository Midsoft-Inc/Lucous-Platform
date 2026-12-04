import { Errors, ok, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { isObjectId } from "@/lib/validators";
import { Quiz } from "@/models";
import { startAttempt } from "@/services/quiz";

/** Start a new attempt (or resume the open one). */
export const POST = route<{ quizId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.quizId)) throw Errors.notFound("Test not found");
  await rateLimit({ key: `attempt-start:${user.id}`, limit: 30, windowSec: 10 * 60 });
  const quiz = await Quiz.findById(params.quizId).select("course").lean();
  if (!quiz) throw Errors.notFound("Test not found");
  await assertEnrolled(user.id, quiz.course);
  const attempt = await startAttempt(user.id, params.quizId);
  return ok({ attemptId: String(attempt._id) }, { status: 201 });
});
