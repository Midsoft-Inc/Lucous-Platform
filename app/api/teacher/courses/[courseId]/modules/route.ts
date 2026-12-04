import { ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { ModuleSchema } from "@/lib/schemas/course";
import { CourseModule } from "@/models";

/** Add a module (level) at the end of the course. */
export const POST = route<{ courseId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const course = await requireCourseAccess(user, params.courseId);
  const body = await parseBody(req, ModuleSchema);
  const last = await CourseModule.findOne({ course: course._id }).sort({ order: -1 }).select("order").lean();
  const mod = await CourseModule.create({ course: course._id, ...body, order: (last?.order ?? -1) + 1 });
  return ok({ id: String(mod._id), title: mod.title, description: mod.description }, { status: 201 });
});
