import { Types } from "mongoose";
import { ApiError, Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { answersSchema } from "@/lib/schemas/quiz";
import { isObjectId } from "@/lib/validators";
import { Quiz, QuizAttempt } from "@/models";
import { expireIfNeeded, sanitizeAnswers } from "@/services/quiz";

/** Autosave answers and review flags for an in-progress attempt. */
export const PATCH = route<{ attemptId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.attemptId)) throw Errors.notFound("Attempt not found");
  await rateLimit({ key: `attempt-save:${user.id}`, limit: 600, windowSec: 10 * 60 });
  const body = await parseBody(req, answersSchema);

  const attempt = await QuizAttempt.findOne({ _id: params.attemptId, user: user.id });
  if (!attempt) throw Errors.notFound("Attempt not found");
  const quiz = await Quiz.findById(attempt.quiz);
  if (!quiz) throw Errors.notFound("Test not found");
  if (await expireIfNeeded(attempt, quiz)) {
    throw new ApiError(409, "Time is up — your test was submitted automatically.", "ATTEMPT_CLOSED");
  }
  if (attempt.status !== "in_progress") throw new ApiError(409, "This attempt has already been submitted.", "ATTEMPT_CLOSED");

  const answers = sanitizeAnswers(quiz, body.answers);
  const valid = new Set(quiz.questions.map((q) => String((q as { _id: Types.ObjectId })._id)));
  await QuizAttempt.updateOne(
    { _id: attempt._id, status: "in_progress" },
    { $set: { answers, flagged: body.flagged.filter((id) => valid.has(id)).map((id) => new Types.ObjectId(id)) } },
  );
  return ok({ savedAt: new Date().toISOString() });
});
