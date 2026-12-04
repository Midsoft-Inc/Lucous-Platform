import { z } from "zod";
import { Errors, ok, parseBody, parseQuery, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { noteToView as toView } from "@/lib/notes";
import { rateLimit } from "@/lib/rate-limit";
import { objectIdSchema } from "@/lib/validators";
import { Lesson, Note, NOTE_COLORS } from "@/models";

export const dynamic = "force-dynamic";

/** List my notes for a course (optionally one lesson). */
export const GET = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const q = parseQuery(req, z.object({ courseId: objectIdSchema, lessonId: objectIdSchema.optional() }));
  const notes = await Note.find({ user: user.id, course: q.courseId, ...(q.lessonId ? { lesson: q.lessonId } : {}) })
    .sort({ pinned: -1, videoTime: 1, createdAt: -1 })
    .limit(500)
    .lean();
  return ok({ notes: notes.map(toView) });
});

const CreateSchema = z.object({
  lessonId: objectIdSchema,
  text: z.string().trim().min(1, "Write something first").max(5000),
  videoTime: z.number().min(0).max(24 * 3600).nullable().optional(),
  color: z.enum(NOTE_COLORS).default("violet"),
});

export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  await rateLimit({ key: `notes:${user.id}`, limit: 120, windowSec: 10 * 60 });
  const body = await parseBody(req, CreateSchema);
  const lesson = await Lesson.findById(body.lessonId).select("course").lean();
  if (!lesson) throw Errors.notFound("Lesson not found");
  await assertEnrolled(user.id, lesson.course);
  const note = await Note.create({
    user: user.id,
    course: lesson.course,
    lesson: lesson._id,
    text: body.text,
    videoTime: body.videoTime ?? undefined,
    color: body.color,
  });
  return ok({ note: toView(note.toObject()) }, { status: 201 });
});
