import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { CalendarEvent, Quiz, QuizAttempt } from "@/models";

export type CalendarItem = {
  id: string;
  kind: "event" | "assignment" | "test";
  title: string;
  start: string;
  end: string | null;
  allDay: boolean;
  courseId: string;
  courseTitle: string;
  description: string;
  eventType?: string;
  location?: string;
  meetingUrl?: string;
  assignmentId?: string;
  lessonId?: string;
  quizKind?: "quiz" | "exam";
  maxMarks?: number;
  /** For a specific learner: pending | submitted | graded (assignments only). */
  status?: "pending" | "submitted" | "graded";
};

/**
 * Teacher events and assignment due dates for the given courses within [start, end).
 * When `studentId` is given, assignments include that learner's submission status.
 */
export async function getCalendarItems(opts: {
  courseIds: (string | Types.ObjectId)[];
  start: Date;
  end: Date;
  studentId?: string | Types.ObjectId;
}): Promise<CalendarItem[]> {
  await connectDB();
  if (!opts.courseIds.length) return [];
  const range = { $gte: opts.start, $lt: opts.end };

  const [events, tests] = await Promise.all([
    CalendarEvent.find({ course: { $in: opts.courseIds }, start: range })
      .populate<{ course: { _id: Types.ObjectId; title: string } }>("course", "title")
      .lean(),
    Quiz.find({ course: { $in: opts.courseIds }, dueDate: range })
      .select("course lesson kind title instructions dueDate questions")
      .populate<{ course: { _id: Types.ObjectId; title: string } }>("course", "title")
      .lean(),
  ]);
  const testDone = new Set<string>();
  if (opts.studentId && tests.length) {
    const done = await QuizAttempt.find({ user: opts.studentId, quiz: { $in: tests.map((t) => t._id) }, status: "submitted" }).select("quiz").lean();
    for (const d of done) testDone.add(String(d.quiz));
  }

  return [
    ...events.map<CalendarItem>((e) => ({
      id: `event-${String(e._id)}`,
      kind: "event",
      title: e.title,
      start: e.start.toISOString(),
      end: e.end ? e.end.toISOString() : null,
      allDay: Boolean(e.allDay),
      courseId: String(e.course._id),
      courseTitle: e.course.title,
      description: e.description ?? "",
      eventType: e.type,
      location: e.location ?? "",
      meetingUrl: e.meetingUrl ?? "",
    })),
    ...tests
      .filter((t) => t.questions.length > 0)
      .map<CalendarItem>((t) => ({
        id: `test-${String(t._id)}`,
        kind: "test",
        title: `${t.kind === "exam" ? "Test" : "Quiz"}: ${t.title}`,
        start: t.dueDate!.toISOString(),
        end: null,
        allDay: false,
        courseId: String(t.course._id),
        courseTitle: t.course.title,
        description: t.instructions ?? "",
        lessonId: String(t.lesson),
        quizKind: t.kind as "quiz" | "exam",
        status: opts.studentId ? (testDone.has(String(t._id)) ? "graded" : "pending") : undefined,
      })),
  ];
}
