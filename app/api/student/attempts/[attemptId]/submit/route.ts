import { Types } from "mongoose";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { answersSchema } from "@/lib/schemas/quiz";
import { isObjectId } from "@/lib/validators";
import { Quiz, QuizAttempt } from "@/models";
import { finalizeAttempt, sanitizeAnswers } from "@/services/quiz";

/** Final answers + submit. Grading happens on the server only. */
export const POST = route<{ attemptId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.attemptId)) throw Errors.notFound("Attempt not found");
  const body = await parseBody(req, answersSchema);

  const attempt = await QuizAttempt.findOne({ _id: params.attemptId, user: user.id });
  if (!attempt) throw Errors.notFound("Attempt not found");
  const quiz = await Quiz.findById(attempt.quiz);
  if (!quiz) throw Errors.notFound("Test not found");

  // Accept the final answers only while the attempt is open (deadline + 30s grace).
  const open = attempt.status === "in_progress" && (!attempt.deadlineAt || Date.now() <= attempt.deadlineAt.getTime() + 30_000);
  if (open) {
    await QuizAttempt.updateOne(
      { _id: attempt._id, status: "in_progress" },
      { $set: { answers: sanitizeAnswers(quiz, body.answers), flagged: body.flagged.map((id) => new Types.ObjectId(id)) } },
    );
  }
  const result = await finalizeAttempt(String(attempt._id), { auto: !open, quiz });
  return ok({
    attemptId: String(result.attempt._id),
    percent: result.attempt.percent,
    passed: result.attempt.passed,
    xpGained: result.xpGained,
    badges: result.badges,
    certificateNumber: result.certificateNumber,
  });
});
