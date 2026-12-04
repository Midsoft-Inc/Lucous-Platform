import { Types } from "mongoose";
import { slugify } from "@/lib/utils";
import { Course, Enrollment, Lesson } from "@/models";
import { recomputeCourseProgress } from "@/services/progress";

type Id = string | Types.ObjectId;

/** Refreshes denormalised lesson count / duration and every enrolment's progress %. */
export async function refreshCourseStats(courseId: Id) {
  const [agg] = await Lesson.aggregate<{ n: number; minutes: number }>([
    { $match: { course: new Types.ObjectId(String(courseId)) } },
    { $group: { _id: null, n: { $sum: 1 }, minutes: { $sum: "$durationMinutes" } } },
  ]);
  await Course.updateOne({ _id: courseId }, { $set: { lessonCount: agg?.n ?? 0, durationMinutes: agg?.minutes ?? 0 } });
  const enrolments = await Enrollment.find({ course: courseId }).select("user").lean();
  for (const e of enrolments) await recomputeCourseProgress(e.user, courseId);
}

/** Generates a unique slug from a title (or a requested slug), adding -2, -3… if taken. */
export async function uniqueSlug(base: string, excludeId?: Id) {
  const root = slugify(base) || "course";
  for (let i = 1; i < 100; i++) {
    const candidate = i === 1 ? root : `${root}-${i}`;
    const clash = await Course.exists({ slug: candidate, ...(excludeId ? { _id: { $ne: excludeId } } : {}) });
    if (!clash) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}
