import { ApiError, Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { CourseUpdateSchema } from "@/lib/schemas/course";
import { storage } from "@/lib/storage";
import { Assignment, CalendarEvent, Course, CourseModule, Enrollment, Lesson, LessonProgress, Payment, User } from "@/models";
import { uniqueSlug } from "@/services/courses";

export const PATCH = route<{ courseId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const course = await requireCourseAccess(user, params.courseId);
  const body = await parseBody(req, CourseUpdateSchema);

  const price = body.price ?? course.price;
  const discount = body.discountPrice !== undefined ? body.discountPrice : course.discountPrice;
  if (discount != null && discount >= price && price > 0) throw Errors.badRequest("Discount price must be lower than the price");

  if (body.status === "PUBLISHED") {
    const lessons = await Lesson.countDocuments({ course: course._id });
    if (!lessons) throw new ApiError(400, "Add at least one lesson before publishing", "NO_LESSONS");
    if (price > 0 && price < 1) throw Errors.badRequest("Paid courses must cost at least ₹1");
  }

  const { teacherId, featured, slug, ...rest } = body;
  Object.assign(course, rest);
  if (slug && slug !== course.slug) course.slug = await uniqueSlug(slug, course._id);
  if (user.role === "ADMIN") {
    if (featured !== undefined) course.featured = featured;
    if (teacherId) {
      const teacher = await User.exists({ _id: teacherId, role: "TEACHER", isActive: true });
      if (!teacher) throw Errors.badRequest("Choose an active teacher");
      course.set("teacher", teacherId);
    }
  }
  await course.save();
  await audit({ action: "course.updated", actor: user.id, actorRole: user.role, entityType: "Course", entityId: course._id, meta: { fields: Object.keys(body) } });
  return ok({ slug: course.slug, status: course.status });
});

/** Delete a course. Blocked once anyone has enrolled or paid — unpublish it instead. */
export const DELETE = route<{ courseId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const course = await requireCourseAccess(user, params.courseId);
  if ((await Enrollment.exists({ course: course._id })) || (await Payment.exists({ course: course._id, status: { $in: ["paid", "refunded"] } }))) {
    throw new ApiError(409, "This course has learners or payments. Unpublish it instead of deleting.", "COURSE_IN_USE");
  }
  const lessons = await Lesson.find({ course: course._id }).select("gameStorageKey").lean();
  for (const l of lessons) if (l.gameStorageKey) await storage.removePrefix(`games/${String(l._id)}`).catch(() => undefined);
  await Promise.all([
    Lesson.deleteMany({ course: course._id }),
    CourseModule.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    CalendarEvent.deleteMany({ course: course._id }),
    LessonProgress.deleteMany({ course: course._id }),
    Payment.deleteMany({ course: course._id, status: { $in: ["created", "failed"] } }),
  ]);
  await Course.deleteOne({ _id: course._id });
  await audit({ action: "course.deleted", actor: user.id, actorRole: user.role, entityType: "Course", entityId: course._id, meta: { title: course.title } });
  return ok({ deleted: true });
});
