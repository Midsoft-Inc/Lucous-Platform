import type { LessonType } from "@/models/Lesson";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { levelFromXp } from "@/lib/levels";
import {
  Assignment,
  Course,
  CourseModule,
  Enrollment,
  GameScore,
  getSettings,
  Lesson,
  LessonProgress,
  QuizAttempt,
  Submission,
  User,
} from "@/models";
import { BADGES } from "@/services/gamification";

type Id = string | Types.ObjectId;
const s = (v: unknown) => String(v);
const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export type LessonPerf = { id: string; title: string; type: LessonType; score: number | null; completed: boolean; topics: string[] };
export type ModulePerf = { id: string; title: string; completion: number; average: number | null; lessons: LessonPerf[] };
export type CoursePerf = { courseId: string; title: string; progressPercent: number; average: number | null; modules: ModulePerf[] };
export type TopicStat = {
  topic: string;
  average: number;
  samples: number;
  courseId: string;
  courseTitle: string;
  /** Lowest-scoring lesson for the topic: the best place to revise. */
  reviseLessonId: string;
};
export type WeekPoint = { label: string; average: number | null; completed: number };

export type Performance = {
  threshold: number;
  courses: CoursePerf[];
  topics: TopicStat[];
  weakTopics: TopicStat[];
  timeline: WeekPoint[];
  totals: {
    lessonsCompleted: number;
    averageScore: number | null;
    gamesPlayed: number;
    testsTaken: number;
    assignmentsGraded: number;
    xp: number;
    level: number;
    streak: number;
    longestStreak: number;
  };
  badges: { key: string; name: string; description: string; earned: boolean; awardedAt: string | null }[];
};

const WEEKS = 12;

/** Monday 00:00 UTC of the week containing `d`. */
function weekStart(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x;
}

/**
 * Builds a learner's performance picture from game scores and graded
 * assignments: course → module (level) → lesson breakdown, topic averages,
 * weak topics (below the admin-configured threshold), a 12-week timeline,
 * and gamification stats. `courseIds` restricts it (e.g. to a teacher's courses).
 */
export async function getPerformance(studentId: Id, opts: { courseIds?: Id[] } = {}): Promise<Performance> {
  await connectDB();
  const settings = await getSettings();
  const threshold = settings?.weakTopicThreshold ?? 60;

  const enrolled = await Enrollment.find({ user: studentId, status: "ACTIVE" }).select("course progressPercent").lean();
  const allowed = opts.courseIds ? new Set(opts.courseIds.map(s)) : null;
  const enrollments = enrolled.filter((e) => !allowed || allowed.has(s(e.course)));
  const courseIds = enrollments.map((e) => e.course);

  const [user, courses, modules, lessons, progress, scores, graded, assignments, attempts] = await Promise.all([
    User.findById(studentId).select("xp streak badges").lean(),
    Course.find({ _id: { $in: courseIds } }).select("title").lean(),
    CourseModule.find({ course: { $in: courseIds } }).sort({ order: 1 }).lean(),
    Lesson.find({ course: { $in: courseIds } }).sort({ order: 1 }).select("course module title type topics assignment quiz").lean(),
    LessonProgress.find({ user: studentId, course: { $in: courseIds } }).select("lesson completed completedAt").lean(),
    GameScore.find({ user: studentId, course: { $in: courseIds } }).select("lesson percent createdAt").lean(),
    Submission.find({ user: studentId, course: { $in: courseIds }, status: "GRADED" }).sort({ attempt: -1 }).select("assignment marks gradedAt").lean(),
    Assignment.find({ course: { $in: courseIds } }).select("maxMarks lesson").lean(),
    QuizAttempt.find({ user: studentId, course: { $in: courseIds }, status: "submitted" }).select("lesson percent results submittedAt").lean(),
  ]);

  // Best game % per lesson; latest graded assignment % per lesson.
  const bestGame = new Map<string, number>();
  for (const sc of scores) bestGame.set(s(sc.lesson), Math.max(bestGame.get(s(sc.lesson)) ?? 0, sc.percent));
  const maxMarks = new Map(assignments.map((a) => [s(a._id), a.maxMarks]));
  const assignmentPct = new Map<string, number>();
  const gradedPoints: { at: Date; pct: number }[] = [];
  for (const g of graded) {
    const max = maxMarks.get(s(g.assignment));
    if (!max || g.marks == null) continue;
    const pctValue = Math.round((g.marks / max) * 1000) / 10;
    if (!assignmentPct.has(s(g.assignment))) assignmentPct.set(s(g.assignment), pctValue);
    if (g.gradedAt) gradedPoints.push({ at: g.gradedAt, pct: pctValue });
  }
  // Best test attempt per lesson (quizzes and exams).
  const bestTest = new Map<string, (typeof attempts)[number]>();
  for (const a of attempts) {
    const prev = bestTest.get(s(a.lesson));
    if (!prev || a.percent > prev.percent) bestTest.set(s(a.lesson), a);
  }
  const doneSet = new Set(progress.filter((p) => p.completed).map((p) => s(p.lesson)));
  const courseTitle = new Map(courses.map((c) => [s(c._id), c.title]));

  const lessonScore = (l: (typeof lessons)[number]) =>
    l.type === "game" || l.type === "simulation"
      ? (bestGame.get(s(l._id)) ?? null)
      : l.type === "quiz" || l.type === "exam"
        ? (bestTest.get(s(l._id))?.percent ?? null)
        : l.type === "assignment" && l.assignment
          ? (assignmentPct.get(s(l.assignment)) ?? null)
          : null;

  // Course → module → lesson breakdown
  const coursePerf: CoursePerf[] = enrollments
    .filter((e) => courseTitle.has(s(e.course)))
    .map((e) => {
      const cid = s(e.course);
      const mods = modules
        .filter((m) => s(m.course) === cid)
        .map<ModulePerf>((m) => {
          const ls = lessons
            .filter((l) => s(l.module) === s(m._id))
            .map<LessonPerf>((l) => ({
              id: s(l._id),
              title: l.title,
              type: l.type as LessonPerf["type"],
              score: lessonScore(l),
              completed: doneSet.has(s(l._id)),
              topics: l.topics ?? [],
            }));
          return {
            id: s(m._id),
            title: m.title,
            completion: ls.length ? Math.round((ls.filter((l) => l.completed).length / ls.length) * 100) : 0,
            average: mean(ls.map((l) => l.score).filter((v): v is number => v != null)),
            lessons: ls,
          };
        });
      return {
        courseId: cid,
        title: courseTitle.get(cid)!,
        progressPercent: e.progressPercent ?? 0,
        average: mean(mods.flatMap((m) => m.lessons.map((l) => l.score)).filter((v): v is number => v != null)),
        modules: mods,
      };
    });

  // Topic averages (per course, so revise links stay in the right course)
  const topicMap = new Map<string, { scores: number[]; courseId: string; worst: { id: string; score: number } }>();
  const addTopic = (courseId: string, lessonId: string, topic: string, score: number) => {
    const key = `${courseId}::${topic}`;
    const entry = topicMap.get(key) ?? { scores: [], courseId, worst: { id: lessonId, score } };
    entry.scores.push(score);
    if (score < entry.worst.score) entry.worst = { id: lessonId, score };
    topicMap.set(key, entry);
  };
  for (const l of lessons) {
    // Tests: score each topic from the questions tagged with it (best attempt).
    const best = l.type === "quiz" || l.type === "exam" ? bestTest.get(s(l._id)) : undefined;
    if (best) {
      const byTopic = new Map<string, { got: number; max: number }>();
      for (const r of best.results ?? []) {
        for (const t of r.topics ?? []) {
          const e = byTopic.get(t) ?? { got: 0, max: 0 };
          e.got += Math.max(0, r.marksAwarded ?? 0);
          e.max += r.maxMarks ?? 0;
          byTopic.set(t, e);
        }
      }
      for (const [t, e] of byTopic) if (e.max > 0) addTopic(s(l.course), s(l._id), t, Math.round((e.got / e.max) * 1000) / 10);
      continue;
    }
    const score = lessonScore(l);
    if (score == null) continue;
    for (const topic of l.topics ?? []) addTopic(s(l.course), s(l._id), topic, score);
  }
  const topics: TopicStat[] = [...topicMap.entries()]
    .map(([key, v]) => ({
      topic: key.split("::")[1]!,
      average: mean(v.scores)!,
      samples: v.scores.length,
      courseId: v.courseId,
      courseTitle: courseTitle.get(v.courseId) ?? "",
      reviseLessonId: v.worst.id,
    }))
    .sort((a, b) => a.average - b.average);

  // 12-week timeline
  const now = new Date();
  const firstWeek = weekStart(new Date(now.getTime() - (WEEKS - 1) * 7 * 86_400_000));
  const buckets = Array.from({ length: WEEKS }, (_, i) => {
    const start = new Date(firstWeek.getTime() + i * 7 * 86_400_000);
    return { start, scores: [] as number[], completed: 0 };
  });
  const bucketOf = (d: Date) => {
    const idx = Math.floor((weekStart(d).getTime() - firstWeek.getTime()) / (7 * 86_400_000));
    return idx >= 0 && idx < WEEKS ? buckets[idx] : undefined;
  };
  for (const sc of scores) bucketOf(sc.createdAt)?.scores.push(sc.percent);
  for (const g of gradedPoints) bucketOf(g.at)?.scores.push(g.pct);
  for (const a of attempts) if (a.submittedAt) bucketOf(a.submittedAt)?.scores.push(a.percent);
  for (const p of progress) if (p.completed && p.completedAt) {
    const b = bucketOf(p.completedAt);
    if (b) b.completed += 1;
  }
  const timeline = buckets.map((b) => ({
    label: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(b.start),
    average: mean(b.scores),
    completed: b.completed,
  }));

  const allScores = [...bestGame.values(), ...assignmentPct.values(), ...[...bestTest.values()].map((a) => a.percent)];
  const xp = user?.xp ?? 0;
  const earned = new Map((user?.badges ?? []).map((b) => [b.key, b]));

  return {
    threshold,
    courses: coursePerf,
    topics,
    weakTopics: topics.filter((t) => t.average < threshold),
    timeline,
    totals: {
      lessonsCompleted: doneSet.size,
      averageScore: mean(allScores),
      gamesPlayed: scores.length,
      testsTaken: attempts.length,
      assignmentsGraded: assignmentPct.size,
      xp,
      level: levelFromXp(xp).level,
      streak: user?.streak?.current ?? 0,
      longestStreak: user?.streak?.longest ?? 0,
    },
    badges: BADGES.map((b) => ({
      ...b,
      earned: earned.has(b.key),
      awardedAt: earned.get(b.key)?.awardedAt ? new Date(earned.get(b.key)!.awardedAt!).toISOString() : null,
    })),
  };
}
