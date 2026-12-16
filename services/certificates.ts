import { randomInt } from "crypto";
import type { Types } from "mongoose";
import { gradeOfCourse } from "@/lib/play/classes";
import { Certificate, Course, CourseModule, Lesson, QuizAttempt, User } from "@/models";

type Id = string | Types.ObjectId;

/** Unambiguous characters (no 0/O, 1/I/L) for certificate numbers. */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function newNumber() {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `LC-${new Date().getFullYear()}-${s}`;
}

/**
 * The course's final test: the last exam in curriculum order, or the last quiz
 * when the course has no exams. Null when the course has no tests.
 */
export async function finalTestLessonId(courseId: Id): Promise<string | null> {
  const [modules, lessons] = await Promise.all([
    CourseModule.find({ course: courseId }).select("order").lean(),
    Lesson.find({ course: courseId, type: { $in: ["quiz", "exam"] } }).select("module order type").lean(),
  ]);
  if (!lessons.length) return null;
  const moduleOrder = new Map(modules.map((m) => [String(m._id), m.order ?? 0]));
  const sorted = [...lessons].sort((a, b) => (moduleOrder.get(String(a.module)) ?? 0) - (moduleOrder.get(String(b.module)) ?? 0) || (a.order ?? 0) - (b.order ?? 0));
  const exams = sorted.filter((l) => l.type === "exam");
  const last = (exams.length ? exams : sorted).at(-1);
  return last ? String(last._id) : null;
}

/** Issues (once) the certificate for a passed final-test attempt. Returns the certificate, or null if not eligible. */
export async function issueCertificateForAttempt(attempt: { _id: Id; user: Id; course: Id; lesson: Id; quiz: Id; passed?: boolean | null; percent?: number | null }) {
  if (!attempt.passed) return null;
  const finalId = await finalTestLessonId(attempt.course);
  if (!finalId || finalId !== String(attempt.lesson)) return null;

  const existing = await Certificate.findOne({ user: attempt.user, course: attempt.course }).lean();
  if (existing) return existing;

  const [user, course] = await Promise.all([User.findById(attempt.user).select("name").lean(), Course.findById(attempt.course).select("title grade").lean()]);
  if (!user || !course) return null;
  for (let tries = 0; tries < 5; tries++) {
    try {
      const doc = await Certificate.create({
        number: newNumber(),
        user: attempt.user,
        course: attempt.course,
        quiz: attempt.quiz,
        attempt: attempt._id,
        studentName: user.name,
        courseTitle: course.title,
        grade: gradeOfCourse(course),
        percent: Math.round(attempt.percent ?? 0),
      });
      return doc.toObject();
    } catch (err) {
      const e = err as { code?: number; keyPattern?: Record<string, number> };
      if (e.code !== 11000) throw err;
      // Another request issued it first: return that one. Otherwise the number clashed; retry.
      if (e.keyPattern?.user) return Certificate.findOne({ user: attempt.user, course: attempt.course }).lean();
    }
  }
  return null;
}

/** Issues any certificates a learner already earned (e.g. final tests passed before certificates existed). */
export async function syncCertificates(userId: Id) {
  const passed = await QuizAttempt.find({ user: userId, status: "submitted", passed: true }).sort({ percent: -1 }).select("user course lesson quiz passed percent").lean();
  const have = new Set((await Certificate.find({ user: userId }).select("course").lean()).map((c) => String(c.course)));
  const seen = new Set<string>();
  for (const a of passed) {
    const key = String(a.course);
    if (have.has(key) || seen.has(key)) continue;
    const cert = await issueCertificateForAttempt(a);
    if (cert) seen.add(key);
  }
}

export type CertificateView = { number: string; studentName: string; courseTitle: string; grade: number | null; percent: number; issuedAt: string };

export function certificateToView(c: { number: string; studentName: string; courseTitle: string; grade?: number | null; percent: number; issuedAt?: Date | null; createdAt?: Date }): CertificateView {
  return { number: c.number, studentName: c.studentName, courseTitle: c.courseTitle, grade: c.grade ?? null, percent: c.percent, issuedAt: (c.issuedAt ?? c.createdAt ?? new Date()).toISOString() };
}

