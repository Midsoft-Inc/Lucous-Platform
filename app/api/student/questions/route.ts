import { z } from "zod";
import { Errors, ok, parseBody, parseQuery, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { toQuestionViews } from "@/lib/questions";
import { rateLimit } from "@/lib/rate-limit";
import { objectIdSchema } from "@/lib/validators";
import { Lesson, StudentQuestion } from "@/models";

export const dynamic = "force-dynamic";

/** Questions on one lesson (from every student in the course), or my questions in a course. */
export const GET = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const q = parseQuery(req, z.object({ courseId: objectIdSchema, lessonId: objectIdSchema.optional(), mine: z.enum(["1"]).optional() }));
  await assertEnrolled(user.id, q.courseId);
  const filter = q.mine ? { course: q.courseId, student: user.id } : { course: q.courseId, ...(q.lessonId ? { lesson: q.lessonId } : {}) };
  const rows = await StudentQuestion.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  return ok({ questions: await toQuestionViews(rows, user.id) });
});

const AskSchema = z.object({
  lessonId: objectIdSchema,
  topic: z.string().trim().max(120).optional().default(""),
  text: z.string().trim().min(5, "Please write your question in a little more detail").max(2000),
});

export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  await rateLimit({ key: `questions:${user.id}`, limit: 20, windowSec: 60 * 60 });
  const body = await parseBody(req, AskSchema);
  const lesson = await Lesson.findById(body.lessonId).select("course topics").lean();
  if (!lesson) throw Errors.notFound("Lesson not found");
  await assertEnrolled(user.id, lesson.course);
  const topic = body.topic && (lesson.topics ?? []).includes(body.topic) ? body.topic : "";
  const doc = await StudentQuestion.create({ course: lesson.course, lesson: lesson._id, student: user.id, topic, text: body.text });
  const [view] = await toQuestionViews([doc.toObject()], user.id);
  return ok({ question: view }, { status: 201 });
});
