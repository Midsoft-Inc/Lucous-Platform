import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { Lesson, LessonProgress } from "@/models";

/** Flag (or unflag) a lesson to come back to later. */
export const POST = route<{ lessonId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.lessonId)) throw Errors.notFound("Lesson not found");
  const { marked } = await parseBody(req, z.object({ marked: z.boolean() }));
  const lesson = await Lesson.findById(params.lessonId).select("course").lean();
  if (!lesson) throw Errors.notFound("Lesson not found");
  await assertEnrolled(user.id, lesson.course);
  await LessonProgress.updateOne(
    { user: user.id, lesson: lesson._id },
    {
      $set: { markedForReview: marked, ...(marked ? { markedAt: new Date() } : {}) },
      $setOnInsert: { user: user.id, lesson: lesson._id, course: lesson.course },
    },
    { upsert: true },
  );
  return ok({ marked });
});
