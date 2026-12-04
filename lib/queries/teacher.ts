import type { LessonType } from "@/models/Lesson";
import type { Types } from "mongoose";
import type { SessionUser } from "@/lib/auth/session";
import { managedCourseIds } from "@/lib/course-access";
import { connectDB } from "@/lib/db";
import { gamePlayUrl } from "@/lib/game-token";
import { escapeRegex } from "@/lib/utils";
import { Assignment, CalendarEvent, Course, CourseModule, Enrollment, GameScore, Lesson, Quiz, QuizAttempt, Submission, User } from "@/models";

const s = (v: unknown) => String(v);

// ── Courses list ──────────────────────────────────────────────────────
export type TeacherCourseRow = {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  category: string;
  price: number;
  discountPrice: number | null;
  thumbnailUrl: string;
  lessonCount: number;
  students: number;
  teacherName: string;
  featured: boolean;
  updatedAt: string;
};

export async function getManagedCourses(user: SessionUser): Promise<TeacherCourseRow[]> {
  await connectDB();
  const courses = await Course.find(user.role === "ADMIN" ? {} : { teacher: user.id })
    .sort({ updatedAt: -1 })
    .populate<{ teacher: { name: string } | null }>("teacher", "name")
    .lean();
  const counts = await Enrollment.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { course: { $in: courses.map((c) => c._id) }, status: "ACTIVE" } },
    { $group: { _id: "$course", n: { $sum: 1 } } },
  ]);
  const byCourse = new Map(counts.map((c) => [s(c._id), c.n]));
  return courses.map((c) => ({
    id: s(c._id),
    title: c.title,
    slug: c.slug,
    status: c.status as TeacherCourseRow["status"],
    category: c.category,
    price: c.price,
    discountPrice: c.discountPrice ?? null,
    thumbnailUrl: c.thumbnailUrl ?? "",
    lessonCount: c.lessonCount ?? 0,
    students: byCourse.get(s(c._id)) ?? 0,
    teacherName: c.teacher?.name ?? "—",
    featured: Boolean(c.featured),
    updatedAt: c.updatedAt.toISOString(),
  }));
}

// ── Course builder ────────────────────────────────────────────────────
export type BuilderLesson = {
  id: string;
  moduleId: string;
  type: LessonType;
  title: string;
  summary: string;
  topics: string[];
  durationMinutes: number;
  isPreview: boolean;
  xpReward: number;
  youtubeId: string | null;
  hasGame: boolean;
  activityKey: string | null;
  gamePreviewUrl: string | null;
  assignment: { id: string; instructions: string; dueDate: string; maxMarks: number; hasPdf: boolean; submissions: number } | null;
  quiz: { id: string; questions: number; attempts: number; timeLimitMinutes: number } | null;
};

export type BuilderData = {
  course: {
    id: string;
    title: string;
    slug: string;
    shortDescription: string;
    description: string;
    thumbnailUrl: string;
    price: number;
    discountPrice: number | null;
    category: string;
    level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    language: string;
    whatYoullLearn: string[];
    requirements: string[];
    status: "DRAFT" | "PUBLISHED";
    featured: boolean;
    teacherId: string;
    students: number;
  };
  modules: { id: string; title: string; description: string; lessons: BuilderLesson[] }[];
  events: { id: string; title: string; description: string; type: string; start: string; end: string | null; allDay: boolean; location: string; meetingUrl: string }[];
  teachers: { id: string; name: string }[];
};

export async function getBuilderData(courseId: string, viewer: SessionUser): Promise<BuilderData | null> {
  await connectDB();
  const course = await Course.findById(courseId).lean();
  if (!course) return null;
  if (viewer.role !== "ADMIN" && s(course.teacher) !== viewer.id) return null;

  const [modules, lessons, assignments, events, students, teachers] = await Promise.all([
    CourseModule.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
    Assignment.find({ course: course._id }).lean(),
    CalendarEvent.find({ course: course._id }).sort({ start: 1 }).lean(),
    Enrollment.countDocuments({ course: course._id, status: "ACTIVE" }),
    viewer.role === "ADMIN" ? User.find({ role: "TEACHER", isActive: true }).select("name").sort({ name: 1 }).lean() : Promise.resolve([]),
  ]);
  const subCounts = await Submission.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
    { $group: { _id: "$assignment", n: { $sum: 1 } } },
  ]);
  const subsBy = new Map(subCounts.map((x) => [s(x._id), x.n]));
  const quizzes = await Quiz.find({ course: course._id }).select("questions timeLimitMinutes").lean();
  const attemptCounts = await QuizAttempt.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { quiz: { $in: quizzes.map((q) => q._id) } } },
    { $group: { _id: "$quiz", n: { $sum: 1 } } },
  ]);
  const quizBy = new Map(quizzes.map((q) => [s(q._id), q]));
  const attemptsBy = new Map(attemptCounts.map((x) => [s(x._id), x.n]));
  const assignmentBy = new Map(assignments.map((a) => [s(a._id), a]));

  const toLesson = (l: (typeof lessons)[number]): BuilderLesson => {
    const a = l.assignment ? assignmentBy.get(s(l.assignment)) : undefined;
    return {
      id: s(l._id),
      moduleId: s(l.module),
      type: l.type as BuilderLesson["type"],
      title: l.title,
      summary: l.summary ?? "",
      topics: l.topics ?? [],
      durationMinutes: l.durationMinutes ?? 0,
      isPreview: Boolean(l.isPreview),
      xpReward: l.xpReward ?? 10,
      youtubeId: l.youtubeId ?? null,
      hasGame: Boolean(l.gameStorageKey || l.activityKey),
      activityKey: l.activityKey ?? null,
      gamePreviewUrl: (l.type === "game" || l.type === "simulation") && l.gameStorageKey ? gamePlayUrl(s(l._id), viewer.id, l.gameEntry ?? "index.html") : null,
      quiz:
        l.quiz && quizBy.get(s(l.quiz))
          ? {
              id: s(l.quiz),
              questions: quizBy.get(s(l.quiz))!.questions.length,
              attempts: attemptsBy.get(s(l.quiz)) ?? 0,
              timeLimitMinutes: quizBy.get(s(l.quiz))!.timeLimitMinutes ?? 0,
            }
          : null,
      assignment: a
        ? {
            id: s(a._id),
            instructions: a.instructions ?? "",
            dueDate: a.dueDate.toISOString(),
            maxMarks: a.maxMarks,
            hasPdf: Boolean(a.pdfStorageKey),
            submissions: subsBy.get(s(a._id)) ?? 0,
          }
        : null,
    };
  };

  return {
    course: {
      id: s(course._id),
      title: course.title,
      slug: course.slug,
      shortDescription: course.shortDescription ?? "",
      description: course.description ?? "",
      thumbnailUrl: course.thumbnailUrl ?? "",
      price: course.price,
      discountPrice: course.discountPrice ?? null,
      category: course.category,
      level: (course.level ?? "BEGINNER") as BuilderData["course"]["level"],
      language: course.language ?? "English",
      whatYoullLearn: course.whatYoullLearn ?? [],
      requirements: course.requirements ?? [],
      status: course.status as BuilderData["course"]["status"],
      featured: Boolean(course.featured),
      teacherId: s(course.teacher),
      students,
    },
    modules: modules.map((m) => ({
      id: s(m._id),
      title: m.title,
      description: m.description ?? "",
      lessons: lessons.filter((l) => s(l.module) === s(m._id)).map(toLesson),
    })),
    events: events.map((e) => ({
      id: s(e._id),
      title: e.title,
      description: e.description ?? "",
      type: e.type ?? "EVENT",
      start: e.start.toISOString(),
      end: e.end ? e.end.toISOString() : null,
      allDay: Boolean(e.allDay),
      location: e.location ?? "",
      meetingUrl: e.meetingUrl ?? "",
    })),
    teachers: teachers.map((t) => ({ id: s(t._id), name: t.name })),
  };
}

// ── Students ──────────────────────────────────────────────────────────
export type TeacherStudentRow = {
  id: string;
  name: string;
  email: string;
  learnerId: string;
  avatarUrl: string;
  courses: { id: string; title: string; progress: number }[];
  averageProgress: number;
  lastActiveAt: string | null;
};

export async function getManagedStudents(user: SessionUser, filter: { q?: string; courseId?: string } = {}): Promise<TeacherStudentRow[]> {
  await connectDB();
  let courseIds = await managedCourseIds(user);
  if (filter.courseId) courseIds = courseIds.filter((c) => s(c) === filter.courseId);
  const enrolments = await Enrollment.find({ course: { $in: courseIds }, status: "ACTIVE" })
    .populate<{ course: { _id: Types.ObjectId; title: string } }>("course", "title")
    .lean();
  const userIds = [...new Set(enrolments.map((e) => s(e.user)))];
  const query: Record<string, unknown> = { _id: { $in: userIds } };
  if (filter.q?.trim()) {
    const rx = new RegExp(escapeRegex(filter.q.trim().slice(0, 60)), "i");
    query.$or = [{ name: rx }, { email: rx }, { learnerId: rx }];
  }
  const users = await User.find(query).select("name email learnerId avatarUrl lastActiveAt").sort({ name: 1 }).lean();

  return users.map((u) => {
    const mine = enrolments.filter((e) => s(e.user) === s(u._id));
    const courses = mine.map((e) => ({ id: s(e.course._id), title: e.course.title, progress: e.progressPercent ?? 0 }));
    const lastAccess = mine.map((e) => e.lastAccessedAt?.getTime() ?? 0);
    const last = Math.max(u.lastActiveAt?.getTime() ?? 0, ...lastAccess);
    return {
      id: s(u._id),
      name: u.name,
      email: u.email ?? "",
      learnerId: u.learnerId ?? "",
      avatarUrl: u.avatarUrl ?? "",
      courses,
      averageProgress: courses.length ? Math.round(courses.reduce((n, c) => n + c.progress, 0) / courses.length) : 0,
      lastActiveAt: last ? new Date(last).toISOString() : null,
    };
  });
}

// ── Grading ───────────────────────────────────────────────────────────
export type GradingRow = {
  id: string;
  student: { id: string; name: string; learnerId: string };
  assignment: { id: string; title: string; maxMarks: number; dueDate: string };
  courseTitle: string;
  attempt: number;
  fileName: string;
  mimeType: string;
  note: string;
  submittedAt: string;
  isLate: boolean;
  status: "SUBMITTED" | "GRADED";
  marks: number | null;
  feedback: string;
};

export async function getGradingQueue(user: SessionUser, filter: { status?: "SUBMITTED" | "GRADED"; courseId?: string } = {}): Promise<GradingRow[]> {
  await connectDB();
  let courseIds = await managedCourseIds(user);
  if (filter.courseId) courseIds = courseIds.filter((c) => s(c) === filter.courseId);
  const subs = await Submission.find({ course: { $in: courseIds }, ...(filter.status ? { status: filter.status } : {}) })
    .sort(filter.status === "GRADED" ? { gradedAt: -1 } : { submittedAt: 1 })
    .limit(300)
    .populate<{
      user: { _id: Types.ObjectId; name: string; learnerId?: string } | null;
      assignment: { _id: Types.ObjectId; title: string; maxMarks: number; dueDate: Date } | null;
      course: { title: string } | null;
    }>([
      { path: "user", select: "name learnerId" },
      { path: "assignment", select: "title maxMarks dueDate" },
      { path: "course", select: "title" },
    ])
    .lean();
  return subs
    .filter((x) => x.user && x.assignment)
    .map((x) => ({
      id: s(x._id),
      student: { id: s(x.user!._id), name: x.user!.name, learnerId: x.user!.learnerId ?? "" },
      assignment: { id: s(x.assignment!._id), title: x.assignment!.title, maxMarks: x.assignment!.maxMarks, dueDate: x.assignment!.dueDate.toISOString() },
      courseTitle: x.course?.title ?? "",
      attempt: x.attempt ?? 1,
      fileName: x.fileName ?? "",
      mimeType: x.mimeType,
      note: x.note ?? "",
      submittedAt: (x.submittedAt ?? x.createdAt).toISOString(),
      isLate: Boolean(x.isLate),
      status: x.status as GradingRow["status"],
      marks: x.marks ?? null,
      feedback: x.feedback ?? "",
    }));
}

// ── Analytics ─────────────────────────────────────────────────────────
export type TeacherAnalytics = {
  totals: { courses: number; students: number; avgCompletion: number; avgScore: number | null; pendingGrading: number };
  enrollmentsByWeek: { label: string; value: number }[];
  courses: { id: string; title: string; students: number; avgCompletion: number; avgScore: number | null }[];
  hardestTopics: { topic: string; average: number; samples: number; courseTitle: string }[];
};

export async function getTeacherAnalytics(user: SessionUser): Promise<TeacherAnalytics> {
  await connectDB();
  const courseIds = await managedCourseIds(user);
  const [courses, enrolments, scores, graded, assignments, pending, testAttempts] = await Promise.all([
    Course.find({ _id: { $in: courseIds } }).select("title").lean(),
    Enrollment.find({ course: { $in: courseIds }, status: "ACTIVE" }).select("course user progressPercent createdAt").lean(),
    GameScore.find({ course: { $in: courseIds } }).select("course percent topics").lean(),
    Submission.find({ course: { $in: courseIds }, status: "GRADED" }).select("course assignment marks").lean(),
    Assignment.find({ course: { $in: courseIds } }).select("maxMarks topics").lean(),
    Submission.countDocuments({ course: { $in: courseIds }, status: "SUBMITTED" }),
    QuizAttempt.find({ course: { $in: courseIds }, status: "submitted" }).select("course percent results").lean(),
  ]);
  const maxBy = new Map(assignments.map((a) => [s(a._id), a]));
  const title = new Map(courses.map((c) => [s(c._id), c.title]));

  // Percent samples per course and per topic (games + graded assignments).
  const courseScores = new Map<string, number[]>();
  const topicScores = new Map<string, { scores: number[]; course: string }>();
  const push = (course: string, pct: number, topics: string[]) => {
    courseScores.set(course, [...(courseScores.get(course) ?? []), pct]);
    for (const t of topics) {
      const key = `${course}::${t}`;
      const entry = topicScores.get(key) ?? { scores: [], course };
      entry.scores.push(pct);
      topicScores.set(key, entry);
    }
  };
  for (const g of scores) push(s(g.course), g.percent, g.topics ?? []);
  for (const t of testAttempts) {
    courseScores.set(s(t.course), [...(courseScores.get(s(t.course)) ?? []), t.percent]);
    for (const r of t.results ?? []) {
      for (const topic of r.topics ?? []) {
        const key = `${s(t.course)}::${topic}`;
        const entry = topicScores.get(key) ?? { scores: [], course: s(t.course) };
        entry.scores.push(r.maxMarks ? (Math.max(0, r.marksAwarded) / r.maxMarks) * 100 : 0);
        topicScores.set(key, entry);
      }
    }
  }
  for (const g of graded) {
    const a = maxBy.get(s(g.assignment));
    if (a && g.marks != null) push(s(g.course), (g.marks / a.maxMarks) * 100, a.topics ?? []);
  }
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

  const now = Date.now();
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(now - (11 - i) * 7 * 86_400_000);
    start.setHours(0, 0, 0, 0);
    return { start, label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(start), value: 0 };
  });
  for (const e of enrolments) {
    const t = e.createdAt.getTime();
    for (let i = weeks.length - 1; i >= 0; i--) {
      if (t >= weeks[i]!.start.getTime()) {
        if (t < weeks[i]!.start.getTime() + 7 * 86_400_000) weeks[i]!.value += 1;
        break;
      }
    }
  }

  const perCourse = courses.map((c) => {
    const es = enrolments.filter((e) => s(e.course) === s(c._id));
    return {
      id: s(c._id),
      title: c.title,
      students: es.length,
      avgCompletion: es.length ? Math.round(es.reduce((n, e) => n + (e.progressPercent ?? 0), 0) / es.length) : 0,
      avgScore: avg(courseScores.get(s(c._id)) ?? []),
    };
  });

  return {
    totals: {
      courses: courses.length,
      students: new Set(enrolments.map((e) => s(e.user))).size,
      avgCompletion: enrolments.length ? Math.round(enrolments.reduce((n, e) => n + (e.progressPercent ?? 0), 0) / enrolments.length) : 0,
      avgScore: avg([...courseScores.values()].flat()),
      pendingGrading: pending,
    },
    enrollmentsByWeek: weeks.map((w) => ({ label: w.label, value: w.value })),
    courses: perCourse,
    hardestTopics: [...topicScores.entries()]
      .map(([key, v]) => ({ topic: key.split("::")[1]!, average: avg(v.scores)!, samples: v.scores.length, courseTitle: title.get(v.course) ?? "" }))
      .filter((t) => t.samples >= 1)
      .sort((a, b) => a.average - b.average)
      .slice(0, 10),
  };
}
