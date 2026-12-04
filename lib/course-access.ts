import type { Types } from "mongoose";
import { Errors } from "@/lib/api";
import type { SessionUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { Assignment, CalendarEvent, Course, CourseModule, Lesson, Submission } from "@/models";

/** Teachers may manage only their own courses; admins may manage all. */
export async function requireCourseAccess(user: SessionUser, courseId: string | Types.ObjectId) {
  if (typeof courseId === "string" && !isObjectId(courseId)) throw Errors.notFound("Course not found");
  const course = await Course.findById(courseId);
  if (!course) throw Errors.notFound("Course not found");
  if (user.role !== "ADMIN" && String(course.teacher) !== user.id) throw Errors.forbidden("This isn't one of your courses");
  return course;
}

/** Resolves a child entity's course, then checks access. */
export async function requireModuleAccess(user: SessionUser, moduleId: string) {
  if (!isObjectId(moduleId)) throw Errors.notFound("Module not found");
  const mod = await CourseModule.findById(moduleId);
  if (!mod) throw Errors.notFound("Module not found");
  const course = await requireCourseAccess(user, mod.course);
  return { mod, course };
}

export async function requireLessonAccess(user: SessionUser, lessonId: string) {
  if (!isObjectId(lessonId)) throw Errors.notFound("Lesson not found");
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw Errors.notFound("Lesson not found");
  const course = await requireCourseAccess(user, lesson.course);
  return { lesson, course };
}

export async function requireAssignmentAccess(user: SessionUser, assignmentId: string) {
  if (!isObjectId(assignmentId)) throw Errors.notFound("Assignment not found");
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw Errors.notFound("Assignment not found");
  const course = await requireCourseAccess(user, assignment.course);
  return { assignment, course };
}

export async function requireEventAccess(user: SessionUser, eventId: string) {
  if (!isObjectId(eventId)) throw Errors.notFound("Event not found");
  const event = await CalendarEvent.findById(eventId);
  if (!event) throw Errors.notFound("Event not found");
  await requireCourseAccess(user, event.course);
  return event;
}

export async function requireSubmissionAccess(user: SessionUser, submissionId: string) {
  if (!isObjectId(submissionId)) throw Errors.notFound("Submission not found");
  const submission = await Submission.findById(submissionId);
  if (!submission) throw Errors.notFound("Submission not found");
  await requireCourseAccess(user, submission.course);
  return submission;
}

/** Course ids a teacher manages (all courses for admins). */
export async function managedCourseIds(user: SessionUser): Promise<Types.ObjectId[]> {
  const rows = await Course.find(user.role === "ADMIN" ? {} : { teacher: user.id }).select("_id").lean();
  return rows.map((r) => r._id);
}
