import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { objectIdSchema } from "@/lib/validators";
import { Course, Enrollment, User } from "@/models";
import { recomputeCourseProgress } from "@/services/progress";

const Schema = z.object({
  /** Student email or Learner ID. */
  student: z.string().trim().min(3).max(254),
  courseId: objectIdSchema,
});

/** Manually enrol a student (or reactivate a revoked enrolment). */
export const POST = route(async (req) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const body = await parseBody(req, Schema);
  const key = body.student.toLowerCase();
  const student = await User.findOne({ role: "STUDENT", $or: [{ email: key }, { learnerId: body.student.toUpperCase() }] }).select("_id").lean();
  if (!student) throw Errors.notFound("No student found with that email or Learner ID");
  const course = await Course.findById(body.courseId).select("_id").lean();
  if (!course) throw Errors.notFound("Course not found");

  const res = await Enrollment.findOneAndUpdate(
    { user: student._id, course: course._id },
    { $set: { status: "ACTIVE" }, $setOnInsert: { source: "MANUAL" } },
    { upsert: true, new: true, includeResultMetadata: true },
  );
  if (!res.lastErrorObject?.updatedExisting) await Course.updateOne({ _id: course._id }, { $inc: { enrollmentCount: 1 } });
  await recomputeCourseProgress(student._id, course._id);
  await audit({ action: "enrollment.manual", actor: admin.id, actorRole: "ADMIN", entityType: "Enrollment", entityId: res.value?._id ?? "", meta: { student: String(student._id), course: String(course._id) } });
  return ok({ id: String(res.value?._id) }, { status: 201 });
});
