import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Course, CourseModule, Lesson, StudentQuestion, User } from "@/models";

/** A question as shown to students and teachers. */
export type QuestionView = {
  id: string;
  text: string;
  topic: string;
  status: "open" | "answered";
  createdAt: string;
  student: { id: string; name: string };
  course: { id: string; title: string };
  chapter: string;
  lesson: { id: string; title: string };
  answer: { text: string; by: string; at: string } | null;
  mine?: boolean;
};

type Row = {
  _id: unknown;
  course: unknown;
  lesson: unknown;
  student: unknown;
  topic?: string | null;
  text: string;
  status: string;
  answer?: string | null;
  answeredBy?: unknown;
  answeredAt?: Date | null;
  createdAt: Date;
};

/** Resolves names and titles for a batch of questions in a few queries. */
export async function toQuestionViews(rows: Row[], viewerId?: string): Promise<QuestionView[]> {
  if (!rows.length) return [];
  await connectDB();
  const ids = (key: "course" | "lesson") => [...new Set(rows.map((r) => String(r[key])))];
  const people = [...new Set(rows.flatMap((r) => [String(r.student), ...(r.answeredBy ? [String(r.answeredBy)] : [])]))];
  const [courses, lessons, users] = await Promise.all([
    Course.find({ _id: { $in: ids("course") } })
      .select("title")
      .lean(),
    Lesson.find({ _id: { $in: ids("lesson") } })
      .select("title module")
      .lean(),
    User.find({ _id: { $in: people } })
      .select("name")
      .lean(),
  ]);
  const modules = await CourseModule.find({ _id: { $in: [...new Set(lessons.map((l) => String(l.module)))] } })
    .select("title")
    .lean();
  const name = new Map(users.map((u) => [String(u._id), u.name]));
  const course = new Map(courses.map((c) => [String(c._id), c.title]));
  const lesson = new Map(lessons.map((l) => [String(l._id), l]));
  const mod = new Map(modules.map((m) => [String(m._id), m.title]));
  return rows.map((r) => {
    const l = lesson.get(String(r.lesson));
    return {
      id: String(r._id),
      text: r.text,
      topic: r.topic ?? "",
      status: r.status as QuestionView["status"],
      createdAt: r.createdAt.toISOString(),
      student: { id: String(r.student), name: name.get(String(r.student)) ?? "Student" },
      course: { id: String(r.course), title: course.get(String(r.course)) ?? "" },
      chapter: l ? (mod.get(String(l.module)) ?? "") : "",
      lesson: { id: String(r.lesson), title: (l?.title ?? "Lesson").replace(/^(Video|Simulation|Game|Quiz|Test):\s*/i, "") },
      answer:
        r.status === "answered" && r.answer
          ? { text: r.answer, by: r.answeredBy ? (name.get(String(r.answeredBy)) ?? "Teacher") : "Teacher", at: (r.answeredAt ?? r.createdAt).toISOString() }
          : null,
      ...(viewerId ? { mine: String(r.student) === viewerId } : {}),
    };
  });
}

/** Questions for the teacher's inbox: unanswered first (oldest first), then answered (newest first). */
export async function getTeacherQuestions(courseIds: Types.ObjectId[], opts: { status?: "open" | "answered"; courseId?: string } = {}) {
  await connectDB();
  const scope = opts.courseId ? courseIds.filter((c) => String(c) === opts.courseId) : courseIds;
  const [open, answered] = await Promise.all([
    opts.status === "answered"
      ? []
      : StudentQuestion.find({ course: { $in: scope }, status: "open" })
          .sort({ createdAt: 1 })
          .limit(300)
          .lean(),
    opts.status === "open"
      ? []
      : StudentQuestion.find({ course: { $in: scope }, status: "answered" })
          .sort({ answeredAt: -1 })
          .limit(200)
          .lean(),
  ]);
  const rows = [...open, ...answered];
  const [views, openCount] = await Promise.all([toQuestionViews(rows), StudentQuestion.countDocuments({ course: { $in: courseIds }, status: "open" })]);
  return { questions: views, openCount };
}
