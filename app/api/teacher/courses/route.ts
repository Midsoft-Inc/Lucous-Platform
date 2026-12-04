import { ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { CourseCreateSchema } from "@/lib/schemas/course";
import { Course, CourseModule } from "@/models";
import { uniqueSlug } from "@/services/courses";

/** Create a draft course (with an empty first level) owned by the signed-in teacher. */
export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const body = await parseBody(req, CourseCreateSchema);
  const course = await Course.create({
    title: body.title,
    slug: await uniqueSlug(body.title),
    category: body.category,
    price: 0,
    teacher: user.id,
    status: "DRAFT",
  });
  await CourseModule.create({ course: course._id, title: "Level 1", order: 0 });
  await audit({ action: "course.created", actor: user.id, actorRole: user.role, entityType: "Course", entityId: course._id });
  return ok({ id: String(course._id) }, { status: 201 });
});
