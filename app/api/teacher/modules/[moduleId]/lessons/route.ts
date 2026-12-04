import { getActivity } from "@/lib/activities";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireModuleAccess } from "@/lib/course-access";
import { LessonCreateSchema } from "@/lib/schemas/course";
import { Assignment, Lesson, Quiz } from "@/models";
import { refreshCourseStats } from "@/services/courses";

/**
 * Create a lesson at the end of a module. Assignment lessons also create the
 * Assignment (which then appears on enrolled students' calendars automatically).
 * Game files and assignment PDFs are uploaded separately.
 */
export const POST = route<{ moduleId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { mod, course } = await requireModuleAccess(user, params.moduleId);
  const body = await parseBody(req, LessonCreateSchema);

  const last = await Lesson.findOne({ module: mod._id }).sort({ order: -1 }).select("order").lean();
  const lesson = new Lesson({
    course: course._id,
    module: mod._id,
    order: (last?.order ?? -1) + 1,
    type: body.type,
    title: body.title,
    summary: body.summary,
    topics: body.topics,
    durationMinutes: body.durationMinutes,
    isPreview: body.isPreview,
    xpReward: body.xpReward,
    youtubeId: body.type === "video" ? body.youtubeUrl : undefined,
  });
  if ((body.type === "game" || body.type === "simulation") && body.activityKey) {
    if (getActivity(body.activityKey)?.kind !== body.type) throw Errors.badRequest("Choose a built-in activity of the same type as this lesson");
    lesson.activityKey = body.activityKey;
  }

  if (body.type === "assignment") {
    const assignment = await Assignment.create({
      course: course._id,
      module: mod._id,
      lesson: lesson._id,
      title: body.title,
      instructions: body.instructions,
      dueDate: body.dueDate,
      maxMarks: body.maxMarks,
      topics: body.topics,
      createdBy: user.id,
    });
    lesson.assignment = assignment._id;
  }
  if (body.type === "quiz" || body.type === "exam") {
    const exam = body.type === "exam";
    const quiz = await Quiz.create({
      course: course._id,
      lesson: lesson._id,
      kind: body.type,
      title: body.title,
      instructions: exam
        ? "Read each question carefully. The timer starts when you begin and the test submits automatically when time runs out."
        : "Answer each question, then submit to see how you did.",
      timeLimitMinutes: exam ? 30 : 0,
      attemptsAllowed: exam ? 1 : 0,
      passPercent: exam ? 40 : 60,
      showAnswers: exam ? "after_due" : "immediately",
      createdBy: user.id,
    });
    lesson.quiz = quiz._id;
  }
  await lesson.save();
  await refreshCourseStats(course._id);
  await audit({ action: "lesson.created", actor: user.id, actorRole: user.role, entityType: "Lesson", entityId: lesson._id, meta: { type: body.type } });
  return ok(
    { id: String(lesson._id), assignmentId: lesson.assignment ? String(lesson.assignment) : null, quizId: lesson.quiz ? String(lesson.quiz) : null },
    { status: 201 },
  );
});
