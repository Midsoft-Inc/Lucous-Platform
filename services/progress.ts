import type { Types } from "mongoose";
import { Enrollment, Lesson, LessonProgress } from "@/models";
import { awardXp } from "@/services/gamification";

type Id = string | Types.ObjectId;

/** Recomputes and stores the enrolment's completion percentage. */
export async function recomputeCourseProgress(userId: Id, courseId: Id) {
  const [total, done] = await Promise.all([
    Lesson.countDocuments({ course: courseId }),
    LessonProgress.countDocuments({ user: userId, course: courseId, completed: true }),
  ]);
  const percent = total ? Math.round((done / total) * 100) : 0;
  await Enrollment.updateOne(
    { user: userId, course: courseId },
    {
      $set: { progressPercent: percent, lastAccessedAt: new Date(), ...(percent === 100 ? { completedAt: new Date() } : {}) },
      ...(percent < 100 ? { $unset: { completedAt: 1 } } : {}),
    },
  );
  return { percent, done, total };
}

/**
 * Marks a lesson complete (idempotent). XP for the lesson is awarded only the
 * first time it is ever completed.
 */
export async function completeLesson(userId: Id, lesson: { _id: Id; course: Id; xpReward?: number | null }) {
  const progress = await LessonProgress.findOneAndUpdate(
    { user: userId, lesson: lesson._id },
    {
      $set: { completed: true },
      $setOnInsert: { user: userId, lesson: lesson._id, course: lesson.course, completedAt: new Date() },
    },
    { upsert: true, new: true },
  );
  if (!progress.completedAt) {
    progress.completedAt = new Date();
    await progress.save();
  }

  let xp = null;
  // Atomic flip so concurrent calls can't double-award.
  const claimed = await LessonProgress.updateOne({ _id: progress._id, xpAwarded: false }, { $set: { xpAwarded: true } });
  if (claimed.modifiedCount) xp = await awardXp(userId, lesson.xpReward ?? 10);

  const course = await recomputeCourseProgress(userId, lesson.course);
  return { course, xp };
}

export async function uncompleteLesson(userId: Id, lesson: { _id: Id; course: Id }) {
  await LessonProgress.updateOne({ user: userId, lesson: lesson._id }, { $set: { completed: false }, $unset: { completedAt: 1 } });
  return { course: await recomputeCourseProgress(userId, lesson.course), xp: null };
}

export async function touchLastLesson(userId: Id, courseId: Id, lessonId: Id) {
  await Enrollment.updateOne({ user: userId, course: courseId }, { $set: { lastLesson: lessonId, lastAccessedAt: new Date() } });
}
