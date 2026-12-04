import { z } from "zod";
import { ApiError, Errors, ok, parseBody, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { Lesson } from "@/models";
import { evaluateBadges } from "@/services/gamification";
import { completeLesson, touchLastLesson, uncompleteLesson } from "@/services/progress";

const Schema = z.object({ completed: z.boolean() });

export const POST = route<{ lessonId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.lessonId)) throw Errors.notFound("Lesson not found");
  const { completed } = await parseBody(req, Schema);

  const lesson = await Lesson.findById(params.lessonId).select("course type xpReward").lean();
  if (!lesson) throw Errors.notFound("Lesson not found");
  await assertEnrolled(user.id, lesson.course);
  if (lesson.type === "assignment") {
    throw new ApiError(400, "Assignment lessons are completed by submitting your work.", "SUBMIT_REQUIRED");
  }
  if (lesson.type === "quiz" || lesson.type === "exam") {
    throw new ApiError(400, "Tests are completed by submitting them (quizzes need a passing score).", "SUBMIT_REQUIRED");
  }

  await touchLastLesson(user.id, lesson.course, lesson._id);
  const result = completed ? await completeLesson(user.id, lesson) : await uncompleteLesson(user.id, lesson);
  const badges = completed ? await evaluateBadges(user.id) : [];
  return ok({ completed, courseProgress: result.course.percent, xp: result.xp, badges });
});
