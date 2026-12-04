import { ApiError, Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireLessonAccess } from "@/lib/course-access";
import { getActivity } from "@/lib/activities";
import { LessonUpdateSchema } from "@/lib/schemas/course";
import { storage } from "@/lib/storage";
import { Assignment, CourseModule, GameScore, Lesson, LessonProgress, Note, Quiz, QuizAttempt, Submission } from "@/models";
import { refreshCourseStats } from "@/services/courses";

export const PATCH = route<{ lessonId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { lesson, course } = await requireLessonAccess(user, params.lessonId);
  const body = await parseBody(req, LessonUpdateSchema);

  const { youtubeUrl, activityKey, moduleId, instructions, dueDate, maxMarks, ...common } = body;
  Object.assign(lesson, common);
  if (activityKey !== undefined) {
    if (activityKey && getActivity(activityKey)?.kind !== lesson.type) throw Errors.badRequest("Choose a built-in activity of the same type as this lesson");
    lesson.set("activityKey", activityKey || undefined);
  }
  if (youtubeUrl !== undefined) {
    if (lesson.type !== "video") throw Errors.badRequest("Only video lessons have a YouTube link");
    lesson.youtubeId = youtubeUrl;
  }
  let moved = false;
  if (moduleId && moduleId !== String(lesson.module)) {
    const target = await CourseModule.findOne({ _id: moduleId, course: course._id }).select("_id").lean();
    if (!target) throw Errors.badRequest("Choose a level from this course");
    const last = await Lesson.findOne({ module: target._id }).sort({ order: -1 }).select("order").lean();
    lesson.set("module", target._id);
    lesson.order = (last?.order ?? -1) + 1;
    moved = true;
  }
  await lesson.save();

  if (lesson.type === "assignment" && lesson.assignment) {
    const updates: Record<string, unknown> = {};
    if (instructions !== undefined) updates.instructions = instructions;
    if (dueDate !== undefined) updates.dueDate = dueDate;
    if (maxMarks !== undefined) updates.maxMarks = maxMarks;
    if (common.title !== undefined) updates.title = common.title;
    if (common.topics !== undefined) updates.topics = common.topics;
    if (moved) updates.module = lesson.module;
    if (Object.keys(updates).length) await Assignment.updateOne({ _id: lesson.assignment }, { $set: updates });
  }
  if (lesson.quiz && common.title !== undefined) await Quiz.updateOne({ _id: lesson.quiz }, { $set: { title: common.title } });
  if (common.durationMinutes !== undefined) await refreshCourseStats(course._id);
  return ok({ id: String(lesson._id) });
});

/** Delete a lesson (and its assignment/test, progress, notes and files). Blocked if students have submitted work. */
export const DELETE = route<{ lessonId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { lesson, course } = await requireLessonAccess(user, params.lessonId);
  if (lesson.assignment && (await Submission.exists({ assignment: lesson.assignment }))) {
    throw new ApiError(409, "Students have submitted work for this assignment, so it can't be deleted.", "HAS_SUBMISSIONS");
  }
  if (lesson.quiz && (await QuizAttempt.exists({ quiz: lesson.quiz }))) {
    throw new ApiError(409, "Students have attempted this test, so it can't be deleted.", "HAS_ATTEMPTS");
  }
  if (lesson.assignment) await Assignment.deleteOne({ _id: lesson.assignment });
  if (lesson.quiz) await Quiz.deleteOne({ _id: lesson.quiz });
  if (lesson.gameStorageKey) await storage.removePrefix(`games/${String(lesson._id)}`).catch(() => undefined);
  await Promise.all([
    LessonProgress.deleteMany({ lesson: lesson._id }),
    GameScore.deleteMany({ lesson: lesson._id }),
    Note.deleteMany({ lesson: lesson._id }),
  ]);
  await lesson.deleteOne();
  await refreshCourseStats(course._id);
  await audit({ action: "lesson.deleted", actor: user.id, actorRole: user.role, entityType: "Lesson", entityId: lesson._id, meta: { title: lesson.title } });
  return ok({ deleted: true });
});
