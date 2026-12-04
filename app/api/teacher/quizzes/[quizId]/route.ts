import { Types } from "mongoose";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { getQuizEditor } from "@/lib/queries/quiz";
import { quizSaveSchema } from "@/lib/schemas/quiz";
import { isObjectId } from "@/lib/validators";
import { Lesson, Quiz } from "@/models";

async function loadQuiz(user: Parameters<typeof requireCourseAccess>[0], quizId: string) {
  if (!isObjectId(quizId)) throw Errors.notFound("Test not found");
  const quiz = await Quiz.findById(quizId);
  if (!quiz) throw Errors.notFound("Test not found");
  await requireCourseAccess(user, quiz.course);
  return quiz;
}

export const GET = route<{ quizId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  await loadQuiz(user, params.quizId);
  return ok(await getQuizEditor(params.quizId, user));
});

/** Save settings and the full question list (questions keep their ids so past results stay linked). */
export const PUT = route<{ quizId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const quiz = await loadQuiz(user, params.quizId);
  const { settings, questions } = await parseBody(req, quizSaveSchema);

  quiz.set({
    ...settings,
    availableFrom: settings.availableFrom ?? undefined,
    dueDate: settings.dueDate ?? undefined,
    questions: questions.map((q) => {
      const isChoice = q.type === "single" || q.type === "multiple" || q.type === "true_false";
      const options = isChoice
        ? (q.type === "true_false" ? q.options.slice(0, 2) : q.options).map((o) => ({
            _id: o.id ? new Types.ObjectId(o.id) : new Types.ObjectId(),
            text: o.text,
          }))
        : [];
      return {
        _id: q.id ? new Types.ObjectId(q.id) : new Types.ObjectId(),
        type: q.type,
        text: q.text,
        imageUrl: q.imageUrl,
        options,
        correctOptionIds: isChoice ? q.correct.map((i) => options[i]!._id) : [],
        acceptedAnswers: q.type === "short_text" ? q.acceptedAnswers : [],
        numericAnswer: q.type === "numeric" ? (q.numericAnswer ?? undefined) : undefined,
        tolerance: q.type === "numeric" ? q.tolerance : 0,
        marks: q.marks,
        explanation: q.explanation,
        topics: q.topics,
      };
    }),
  });
  await quiz.save();
  // Keep the curriculum lesson title in step with the test title.
  await Lesson.updateOne({ _id: quiz.lesson }, { $set: { title: settings.title } });
  await audit({ action: "test.saved", actor: user.id, actorRole: user.role, entityType: "Quiz", entityId: quiz._id, meta: { questions: questions.length } });
  return ok(await getQuizEditor(params.quizId, user));
});
