import type { Types } from "mongoose";
import { Errors } from "@/lib/api";
import type { SessionUser } from "@/lib/auth/session";
import { Course, Enrollment } from "@/models";

type Id = string | Types.ObjectId;

/** Course ids the learner has an ACTIVE enrolment in. */
export async function activeCourseIds(userId: Id): Promise<Types.ObjectId[]> {
  const rows = await Enrollment.find({ user: userId, status: "ACTIVE" }).select("course").lean();
  return rows.map((r) => r.course as Types.ObjectId);
}

export async function isEnrolled(userId: Id, courseId: Id) {
  return Boolean(await Enrollment.exists({ user: userId, course: courseId, status: "ACTIVE" }));
}

export async function assertEnrolled(userId: Id, courseId: Id) {
  if (!(await isEnrolled(userId, courseId))) throw Errors.forbidden("You're not enrolled in this course");
}

/**
 * Whether a user may view course content (lessons, games, assignment PDFs):
 * enrolled students, the course's teacher and admins.
 */
export async function canViewCourseContent(user: SessionUser, courseId: Id) {
  if (user.role === "ADMIN") return true;
  if (user.role === "STUDENT") return isEnrolled(user.id, courseId);
  if (user.role === "TEACHER") return Boolean(await Course.exists({ _id: courseId, teacher: user.id }));
  return false;
}
