import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { GameScore, LessonProgress, QuizAttempt, Submission } from "@/models";

export type ActivityItem = {
  id: string;
  kind: "lesson" | "game" | "submission" | "graded" | "test";
  text: string;
  courseTitle: string;
  at: string;
};

type Id = string | Types.ObjectId;

/** Recent learning activity for a student (lessons completed, games played, work submitted/graded). */
export async function getRecentActivity(studentId: Id, limit = 15): Promise<ActivityItem[]> {
  await connectDB();
  type Pop = { lesson: { title: string } | null; course: { title: string } | null };
  const [lessons, games, subs, tests] = await Promise.all([
    LessonProgress.find({ user: studentId, completed: true, completedAt: { $exists: true } })
      .sort({ completedAt: -1 })
      .limit(limit)
      .populate<Pop>([{ path: "lesson", select: "title" }, { path: "course", select: "title" }])
      .lean(),
    GameScore.find({ user: studentId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate<Pop>([{ path: "lesson", select: "title" }, { path: "course", select: "title" }])
      .lean(),
    Submission.find({ user: studentId })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .populate<{ assignment: { title: string; maxMarks: number } | null; course: { title: string } | null }>([
        { path: "assignment", select: "title maxMarks" },
        { path: "course", select: "title" },
      ])
      .lean(),
    QuizAttempt.find({ user: studentId, status: "submitted" })
      .sort({ submittedAt: -1 })
      .limit(limit)
      .populate<Pop>([{ path: "lesson", select: "title" }, { path: "course", select: "title" }])
      .lean(),
  ]);

  const items: ActivityItem[] = [
    ...lessons.map<ActivityItem>((l) => ({
      id: `l-${String(l._id)}`,
      kind: "lesson",
      text: `Completed “${l.lesson?.title ?? "a lesson"}”`,
      courseTitle: l.course?.title ?? "",
      at: l.completedAt!.toISOString(),
    })),
    ...games.map<ActivityItem>((g) => ({
      id: `g-${String(g._id)}`,
      kind: "game",
      text: `Scored ${g.percent}% in “${g.lesson?.title ?? "a game"}”`,
      courseTitle: g.course?.title ?? "",
      at: g.createdAt.toISOString(),
    })),
    ...tests.map<ActivityItem>((t) => ({
      id: `t-${String(t._id)}`,
      kind: "test",
      text: `Scored ${t.percent}% in “${t.lesson?.title ?? "a test"}”${t.passed ? " — passed" : ""}`,
      courseTitle: t.course?.title ?? "",
      at: (t.submittedAt ?? t.updatedAt).toISOString(),
    })),
    ...subs.flatMap<ActivityItem>((x) => {
      const out: ActivityItem[] = [
        {
          id: `s-${String(x._id)}`,
          kind: "submission",
          text: `Submitted “${x.assignment?.title ?? "an assignment"}”${x.isLate ? " (late)" : ""}`,
          courseTitle: x.course?.title ?? "",
          at: (x.submittedAt ?? x.createdAt).toISOString(),
        },
      ];
      if (x.status === "GRADED" && x.gradedAt) {
        out.push({
          id: `gr-${String(x._id)}`,
          kind: "graded",
          text: `Got ${x.marks ?? "—"}/${x.assignment?.maxMarks ?? "—"} on “${x.assignment?.title ?? "an assignment"}”`,
          courseTitle: x.course?.title ?? "",
          at: x.gradedAt.toISOString(),
        });
      }
      return out;
    }),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
