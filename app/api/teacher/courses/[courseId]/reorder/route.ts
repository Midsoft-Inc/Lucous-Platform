import { Types } from "mongoose";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { ReorderSchema } from "@/lib/schemas/course";
import { CourseModule, Lesson } from "@/models";

/** Persist drag-and-drop order for modules and the lessons inside each module. */
export const PUT = route<{ courseId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const course = await requireCourseAccess(user, params.courseId);
  const { modules } = await parseBody(req, ReorderSchema);

  // Every id must belong to this course.
  const [modCount, lessonCount] = await Promise.all([
    CourseModule.countDocuments({ _id: { $in: modules.map((m) => m.id) }, course: course._id }),
    Lesson.countDocuments({ _id: { $in: modules.flatMap((m) => m.lessons) }, course: course._id }),
  ]);
  if (modCount !== modules.length || lessonCount !== modules.reduce((n, m) => n + m.lessons.length, 0)) {
    throw Errors.badRequest("Order contains items from another course");
  }

  await CourseModule.bulkWrite(modules.map((m, i) => ({ updateOne: { filter: { _id: m.id }, update: { $set: { order: i } } } })));
  const lessonOps = modules.flatMap((m) =>
    m.lessons.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i, module: new Types.ObjectId(m.id) } } } })),
  );
  if (lessonOps.length) await Lesson.bulkWrite(lessonOps);
  return ok({ saved: true });
});
