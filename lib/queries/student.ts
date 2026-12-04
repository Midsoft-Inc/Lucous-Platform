import type { LessonType } from "@/models/Lesson";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { activeCourseIds } from "@/lib/access";
import { gamePlayUrl } from "@/lib/game-token";
import { Assignment, Course, CourseModule, Enrollment, GameScore, Lesson, LessonProgress, Payment, Submission, User } from "@/models";

type Id = string | Types.ObjectId;
const s = (v: unknown) => String(v);

// ── My courses ────────────────────────────────────────────────────────
export type StudentCourse = {
  courseId: string;
  title: string;
  slug: string;
  category: string;
  thumbnailUrl: string;
  teacherName: string;
  lessonCount: number;
  progressPercent: number;
  lastAccessedAt: string | null;
  completed: boolean;
};

export async function getStudentCourses(userId: Id): Promise<StudentCourse[]> {
  await connectDB();
  const rows = await Enrollment.find({ user: userId, status: "ACTIVE" })
    .sort({ lastAccessedAt: -1, createdAt: -1 })
    .populate<{
      course: { _id: Types.ObjectId; title: string; slug: string; category: string; thumbnailUrl?: string; lessonCount?: number; teacher?: { name: string } };
    }>({ path: "course", select: "title slug category thumbnailUrl lessonCount teacher", populate: { path: "teacher", select: "name" } })
    .lean();
  return rows
    .filter((r) => r.course)
    .map((r) => ({
      courseId: s(r.course._id),
      title: r.course.title,
      slug: r.course.slug,
      category: r.course.category,
      thumbnailUrl: r.course.thumbnailUrl ?? "",
      teacherName: r.course.teacher?.name ?? "",
      lessonCount: r.course.lessonCount ?? 0,
      progressPercent: r.progressPercent ?? 0,
      lastAccessedAt: r.lastAccessedAt ? r.lastAccessedAt.toISOString() : null,
      completed: Boolean(r.completedAt),
    }));
}

// ── Course player ─────────────────────────────────────────────────────
export type PlayerLesson = {
  id: string;
  moduleId: string;
  title: string;
  summary: string;
  type: LessonType;
  durationMinutes: number;
  youtubeId: string | null;
  gameUrl: string | null;
  /** Built-in React activity (takes precedence over gameUrl). */
  activityKey: string | null;
  assignmentId: string | null;
  quizId: string | null;
  topics: string[];
  completed: boolean;
  markedForReview: boolean;
  lastPositionSeconds: number;
};

export type PlayerData = {
  course: { id: string; title: string; slug: string };
  progressPercent: number;
  modules: { id: string; title: string; lessons: PlayerLesson[] }[];
  current: PlayerLesson;
  prevId: string | null;
  nextId: string | null;
  game: { best: number | null; attempts: number; recent: { percent: number; at: string }[] } | null;
};

export async function getPlayerData(userId: Id, courseId: string, lessonId?: string): Promise<PlayerData | null> {
  await connectDB();
  const enrollment = await Enrollment.findOne({ user: userId, course: courseId, status: "ACTIVE" }).lean();
  if (!enrollment) return null;

  const [course, modules, lessons, progress] = await Promise.all([
    Course.findById(courseId).select("title slug").lean(),
    CourseModule.find({ course: courseId }).sort({ order: 1 }).lean(),
    Lesson.find({ course: courseId }).sort({ order: 1 }).lean(),
    LessonProgress.find({ user: userId, course: courseId }).lean(),
  ]);
  if (!course || lessons.length === 0) return null;

  const progressByLesson = new Map(progress.map((p) => [s(p.lesson), p]));
  const toLesson = (l: (typeof lessons)[number]): PlayerLesson => ({
    id: s(l._id),
    moduleId: s(l.module),
    title: l.title,
    summary: l.summary ?? "",
    type: l.type as PlayerLesson["type"],
    durationMinutes: l.durationMinutes ?? 0,
    youtubeId: l.youtubeId ?? null,
    gameUrl: (l.type === "game" || l.type === "simulation") && l.gameStorageKey ? gamePlayUrl(s(l._id), s(userId), l.gameEntry ?? "index.html") : null,
    activityKey: (l.type === "game" || l.type === "simulation") && l.activityKey ? l.activityKey : null,
    assignmentId: l.assignment ? s(l.assignment) : null,
    quizId: l.quiz ? s(l.quiz) : null,
    topics: l.topics ?? [],
    completed: Boolean(progressByLesson.get(s(l._id))?.completed),
    markedForReview: Boolean(progressByLesson.get(s(l._id))?.markedForReview),
    lastPositionSeconds: progressByLesson.get(s(l._id))?.lastPositionSeconds ?? 0,
  });

  const grouped = modules.map((m) => ({
    id: s(m._id),
    title: m.title,
    lessons: lessons.filter((l) => s(l.module) === s(m._id)).map(toLesson),
  }));
  const ordered = grouped.flatMap((m) => m.lessons);
  if (ordered.length === 0) return null;

  const pick =
    (lessonId && ordered.find((l) => l.id === lessonId)) ||
    (enrollment.lastLesson && ordered.find((l) => l.id === s(enrollment.lastLesson))) ||
    ordered.find((l) => !l.completed) ||
    ordered[0]!;
  const idx = ordered.findIndex((l) => l.id === pick.id);

  let game: PlayerData["game"] = null;
  if (pick.type === "game" || pick.type === "simulation") {
    const scores = await GameScore.find({ user: userId, lesson: pick.id }).sort({ createdAt: -1 }).limit(50).lean();
    game = {
      best: scores.length ? Math.max(...scores.map((x) => x.percent)) : null,
      attempts: scores.length,
      recent: scores.slice(0, 5).map((x) => ({ percent: x.percent, at: x.createdAt.toISOString() })),
    };
  }

  return {
    course: { id: s(course._id), title: course.title, slug: course.slug },
    progressPercent: enrollment.progressPercent ?? 0,
    modules: grouped,
    current: pick,
    prevId: idx > 0 ? ordered[idx - 1]!.id : null,
    nextId: idx < ordered.length - 1 ? ordered[idx + 1]!.id : null,
    game,
  };
}

// ── Assignments ───────────────────────────────────────────────────────
export type SubmissionView = {
  id: string;
  attempt: number;
  fileName: string;
  mimeType: string;
  submittedAt: string;
  isLate: boolean;
  status: "SUBMITTED" | "GRADED";
  marks: number | null;
  feedback: string;
  gradedAt: string | null;
};

export type AssignmentView = {
  id: string;
  title: string;
  instructions: string;
  courseId: string;
  courseTitle: string;
  lessonId: string | null;
  dueDate: string;
  maxMarks: number;
  hasPdf: boolean;
  status: "pending" | "submitted" | "graded";
  overdue: boolean;
  latest: SubmissionView | null;
  history: SubmissionView[];
};

function toSubmissionView(x: {
  _id: unknown;
  attempt?: number;
  fileName?: string;
  mimeType: string;
  submittedAt?: Date;
  isLate?: boolean;
  status?: string;
  marks?: number | null;
  feedback?: string;
  gradedAt?: Date | null;
}): SubmissionView {
  return {
    id: s(x._id),
    attempt: x.attempt ?? 1,
    fileName: x.fileName ?? "",
    mimeType: x.mimeType,
    submittedAt: (x.submittedAt ?? new Date()).toISOString(),
    isLate: Boolean(x.isLate),
    status: (x.status as SubmissionView["status"]) ?? "SUBMITTED",
    marks: x.marks ?? null,
    feedback: x.feedback ?? "",
    gradedAt: x.gradedAt ? x.gradedAt.toISOString() : null,
  };
}

/** All assignments across a student's active courses, with their submission history. */
export async function getStudentAssignments(userId: Id, filter: { assignmentId?: string } = {}): Promise<AssignmentView[]> {
  await connectDB();
  const courseIds = await activeCourseIds(userId);
  if (!courseIds.length) return [];
  const query: Record<string, unknown> = { course: { $in: courseIds } };
  if (filter.assignmentId) query._id = filter.assignmentId;

  const assignments = await Assignment.find(query)
    .sort({ dueDate: 1 })
    .populate<{ course: { _id: Types.ObjectId; title: string } }>("course", "title")
    .lean();
  const submissions = await Submission.find({ user: userId, assignment: { $in: assignments.map((a) => a._id) } })
    .sort({ attempt: -1 })
    .lean();

  const now = Date.now();
  return assignments.map((a) => {
    const history = submissions.filter((x) => s(x.assignment) === s(a._id)).map(toSubmissionView);
    const latest = history[0] ?? null;
    return {
      id: s(a._id),
      title: a.title,
      instructions: a.instructions ?? "",
      courseId: s(a.course._id),
      courseTitle: a.course.title,
      lessonId: a.lesson ? s(a.lesson) : null,
      dueDate: a.dueDate.toISOString(),
      maxMarks: a.maxMarks,
      hasPdf: Boolean(a.pdfStorageKey),
      status: !latest ? "pending" : latest.status === "GRADED" ? "graded" : "submitted",
      overdue: !latest && a.dueDate.getTime() < now,
      latest,
      history,
    };
  });
}

// ── Account ───────────────────────────────────────────────────────────
export type PaymentView = {
  id: string;
  courseTitle: string;
  amount: number;
  status: "paid" | "refunded";
  method: string;
  invoiceNumber: string | null;
  paidAt: string | null;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
};

export async function getStudentPayments(userId: Id): Promise<PaymentView[]> {
  await connectDB();
  const user = await User.findById(userId).select("email").lean();
  const rows = await Payment.find({
    status: { $in: ["paid", "refunded"] },
    $or: [{ user: userId }, ...(user?.email ? [{ email: user.email }] : [])],
  })
    .sort({ paidAt: -1, createdAt: -1 })
    .populate<{ course: { title: string } | null }>("course", "title")
    .lean();
  return rows.map((p) => ({
    id: s(p._id),
    courseTitle: p.course?.title ?? "Course",
    amount: p.amount,
    status: p.status as PaymentView["status"],
    method: p.method ?? "",
    invoiceNumber: p.invoiceNumber ?? null,
    paidAt: (p.paidAt ?? p.createdAt)?.toISOString() ?? null,
    razorpayOrderId: p.razorpayOrderId,
    razorpayPaymentId: p.razorpayPaymentId ?? null,
  }));
}
