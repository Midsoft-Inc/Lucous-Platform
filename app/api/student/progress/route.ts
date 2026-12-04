import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { objectIdSchema } from "@/lib/validators";
import { Lesson, LessonProgress } from "@/models";
import { evaluateBadges } from "@/services/gamification";
import { completeLesson, touchLastLesson } from "@/services/progress";

const Schema = z.object({
  lessonId: objectIdSchema,
  positionSeconds: z.number().min(0).max(24 * 3600),
  durationSeconds: z.number().min(0).max(24 * 3600),
  // Seconds actually watched since the last report (the client excludes seeks).
  watchedDelta: z.number().min(0).max(600),
});

/** Auto-complete a video once this much of it has been watched. */
const AUTO_COMPLETE_PERCENT = 90;

export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  await rateLimit({ key: `progress:${user.id}`, limit: 240, windowSec: 10 * 60 });
  const body = await parseBody(req, Schema);

  const lesson = await Lesson.findById(body.lessonId).select("course type xpReward").lean();
  if (!lesson || lesson.type !== "video") throw Errors.notFound("Lesson not found");
  await assertEnrolled(user.id, lesson.course);

  const progress = await LessonProgress.findOneAndUpdate(
    { user: user.id, lesson: lesson._id },
    {
      $set: { lastPositionSeconds: Math.floor(body.positionSeconds), ...(body.durationSeconds ? { durationSeconds: Math.floor(body.durationSeconds) } : {}) },
      $inc: { watchedSeconds: Math.floor(body.watchedDelta) },
      $setOnInsert: { user: user.id, lesson: lesson._id, course: lesson.course },
    },
    { upsert: true, new: true },
  );

  const duration = progress.durationSeconds || body.durationSeconds;
  const percent = duration ? Math.min(100, Math.round((progress.watchedSeconds / duration) * 100)) : 0;
  if (percent !== progress.percentWatched) {
    await LessonProgress.updateOne({ _id: progress._id }, { $set: { percentWatched: percent } });
  }
  await touchLastLesson(user.id, lesson.course, lesson._id);

  let completion = null;
  if (!progress.completed && percent >= AUTO_COMPLETE_PERCENT) {
    completion = await completeLesson(user.id, lesson);
  }

  const badges = completion ? await evaluateBadges(user.id) : [];
  return ok({
    badges,
    percentWatched: percent,
    completed: progress.completed || Boolean(completion),
    courseProgress: completion?.course.percent ?? null,
    xp: completion?.xp ?? null,
  });
});
