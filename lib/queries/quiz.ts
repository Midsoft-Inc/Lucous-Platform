import type { Types } from "mongoose";
import type { SessionUser } from "@/lib/auth/session";
import { activeCourseIds } from "@/lib/access";
import { managedCourseIds } from "@/lib/course-access";
import { connectDB } from "@/lib/db";
import type { QuestionInput, QuizSettingsInput } from "@/lib/schemas/quiz";
import { Course, Lesson, Quiz, QuizAttempt, User } from "@/models";
import { answersToClient, canRevealAnswers, expireIfNeeded, toClientQuestion, type ClientQuestion } from "@/services/quiz";

const s = (v: unknown) => String(v);
type OptionDoc = { _id: Types.ObjectId; text: string };

// ── Teacher: editor ───────────────────────────────────────────────────
export type QuizEditorData = {
  id: string;
  kind: "quiz" | "exam";
  courseId: string;
  courseTitle: string;
  lessonId: string;
  attemptCount: number;
  settings: Required<Omit<QuizSettingsInput, "availableFrom" | "dueDate">> & { availableFrom: string | null; dueDate: string | null };
  questions: (QuestionInput & { id: string })[];
};

export async function getQuizEditor(quizId: string, viewer: SessionUser): Promise<QuizEditorData | null> {
  await connectDB();
  const quiz = await Quiz.findById(quizId).lean();
  if (!quiz) return null;
  const course = await Course.findById(quiz.course).select("title teacher").lean();
  if (!course || (viewer.role !== "ADMIN" && s(course.teacher) !== viewer.id)) return null;
  const attemptCount = await QuizAttempt.countDocuments({ quiz: quiz._id });

  return {
    id: s(quiz._id),
    kind: quiz.kind as "quiz" | "exam",
    courseId: s(course._id),
    courseTitle: course.title,
    lessonId: s(quiz.lesson),
    attemptCount,
    settings: {
      title: quiz.title,
      instructions: quiz.instructions ?? "",
      timeLimitMinutes: quiz.timeLimitMinutes ?? 0,
      attemptsAllowed: quiz.attemptsAllowed ?? 0,
      passPercent: quiz.passPercent ?? 60,
      negativeMarks: quiz.negativeMarks ?? 0,
      shuffleQuestions: Boolean(quiz.shuffleQuestions),
      shuffleOptions: Boolean(quiz.shuffleOptions),
      showAnswers: quiz.showAnswers as QuizEditorData["settings"]["showAnswers"],
      availableFrom: quiz.availableFrom ? quiz.availableFrom.toISOString() : null,
      dueDate: quiz.dueDate ? quiz.dueDate.toISOString() : null,
    },
    questions: quiz.questions.map((q) => {
      const options = (q.options as OptionDoc[]).map((o) => ({ id: s(o._id), text: o.text }));
      const correctIds = (q.correctOptionIds ?? []).map(s);
      return {
        id: s((q as { _id: Types.ObjectId })._id),
        type: q.type as QuestionInput["type"],
        text: q.text,
        imageUrl: q.imageUrl ?? "",
        options,
        correct: options.map((o, i) => (correctIds.includes(o.id) ? i : -1)).filter((i) => i >= 0),
        acceptedAnswers: q.acceptedAnswers ?? [],
        numericAnswer: q.numericAnswer ?? null,
        tolerance: q.tolerance ?? 0,
        marks: q.marks ?? 1,
        explanation: q.explanation ?? "",
        topics: q.topics ?? [],
      };
    }),
  };
}

// ── Teacher: results ──────────────────────────────────────────────────
export type QuizResults = {
  stats: { attempts: number; learners: number; average: number | null; passRate: number | null; highest: number | null };
  attempts: {
    id: string;
    student: { id: string; name: string; learnerId: string };
    attemptNumber: number;
    status: "in_progress" | "submitted";
    percent: number;
    score: number;
    maxScore: number;
    passed: boolean;
    autoSubmitted: boolean;
    startedAt: string;
    submittedAt: string | null;
    durationMinutes: number | null;
  }[];
  questions: { id: string; text: string; correctRate: number | null; answered: number }[];
};

export async function getQuizResults(quizId: string): Promise<QuizResults> {
  await connectDB();
  const [quiz, attempts] = await Promise.all([
    Quiz.findById(quizId).select("questions").lean(),
    QuizAttempt.find({ quiz: quizId })
      .sort({ submittedAt: -1, startedAt: -1 })
      .populate<{ user: { _id: Types.ObjectId; name: string; learnerId?: string } | null }>("user", "name learnerId")
      .lean(),
  ]);
  const submitted = attempts.filter((a) => a.status === "submitted");
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

  const perQuestion = new Map<string, { correct: number; answered: number }>();
  for (const a of submitted) {
    for (const r of a.results ?? []) {
      const e = perQuestion.get(s(r.question)) ?? { correct: 0, answered: 0 };
      e.answered += 1;
      if (r.correct) e.correct += 1;
      perQuestion.set(s(r.question), e);
    }
  }

  return {
    stats: {
      attempts: submitted.length,
      learners: new Set(attempts.map((a) => s(a.user?._id))).size,
      average: avg(submitted.map((a) => a.percent)),
      passRate: submitted.length ? Math.round((submitted.filter((a) => a.passed).length / submitted.length) * 100) : null,
      highest: submitted.length ? Math.max(...submitted.map((a) => a.percent)) : null,
    },
    attempts: attempts
      .filter((a) => a.user)
      .map((a) => ({
        id: s(a._id),
        student: { id: s(a.user!._id), name: a.user!.name, learnerId: a.user!.learnerId ?? "" },
        attemptNumber: a.attemptNumber,
        status: a.status as "in_progress" | "submitted",
        percent: a.percent ?? 0,
        score: a.score ?? 0,
        maxScore: a.maxScore ?? 0,
        passed: Boolean(a.passed),
        autoSubmitted: Boolean(a.autoSubmitted),
        startedAt: a.startedAt.toISOString(),
        submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
        durationMinutes: a.submittedAt ? Math.max(1, Math.round((a.submittedAt.getTime() - a.startedAt.getTime()) / 60_000)) : null,
      })),
    questions: (quiz?.questions ?? []).map((q, i) => {
      const e = perQuestion.get(s((q as { _id: Types.ObjectId })._id));
      return {
        id: s((q as { _id: Types.ObjectId })._id),
        text: `Q${i + 1}. ${q.text.slice(0, 120)}`,
        correctRate: e && e.answered ? Math.round((e.correct / submitted.length) * 100) : null,
        answered: e?.answered ?? 0,
      };
    }),
  };
}

/** All tests in the courses a teacher (or admin) manages, with headline stats. */
export async function getManagedTests(user: SessionUser) {
  await connectDB();
  const courseIds = await managedCourseIds(user);
  const quizzes = await Quiz.find({ course: { $in: courseIds } })
    .sort({ dueDate: 1, createdAt: -1 })
    .populate<{ course: { title: string } | null }>("course", "title")
    .lean();
  const stats = await QuizAttempt.aggregate<{ _id: Types.ObjectId; n: number; avg: number; learners: Types.ObjectId[] }>([
    { $match: { quiz: { $in: quizzes.map((q) => q._id) }, status: "submitted" } },
    { $group: { _id: "$quiz", n: { $sum: 1 }, avg: { $avg: "$percent" }, learners: { $addToSet: "$user" } } },
  ]);
  const by = new Map(stats.map((x) => [s(x._id), x]));
  return quizzes.map((q) => ({
    id: s(q._id),
    kind: q.kind as "quiz" | "exam",
    title: q.title,
    courseTitle: q.course?.title ?? "",
    questions: q.questions.length,
    timeLimitMinutes: q.timeLimitMinutes ?? 0,
    dueDate: q.dueDate ? q.dueDate.toISOString() : null,
    attempts: by.get(s(q._id))?.n ?? 0,
    learners: by.get(s(q._id))?.learners.length ?? 0,
    average: by.get(s(q._id)) ? Math.round(by.get(s(q._id))!.avg * 10) / 10 : null,
  }));
}

// ── Student ───────────────────────────────────────────────────────────
export type StudentTestSummary = {
  quizId: string;
  lessonId: string;
  courseId: string;
  courseTitle: string;
  kind: "quiz" | "exam";
  title: string;
  instructions: string;
  questionCount: number;
  totalMarks: number;
  timeLimitMinutes: number;
  attemptsAllowed: number;
  attemptsUsed: number;
  passPercent: number;
  negativeMarks: number;
  availableFrom: string | null;
  dueDate: string | null;
  inProgressAttemptId: string | null;
  best: { percent: number; passed: boolean } | null;
  history: { id: string; attemptNumber: number; percent: number; passed: boolean; submittedAt: string | null; status: string }[];
};

function summarize(
  q: Awaited<ReturnType<typeof loadQuizzes>>[number],
  attempts: { _id: Types.ObjectId; quiz: Types.ObjectId; attemptNumber: number; percent?: number; passed?: boolean; submittedAt?: Date | null; status: string }[],
): StudentTestSummary {
  const mine = attempts.filter((a) => s(a.quiz) === s(q._id)).sort((a, b) => b.attemptNumber - a.attemptNumber);
  const done = mine.filter((a) => a.status === "submitted");
  const best = done.length ? done.reduce((x, y) => ((y.percent ?? 0) > (x.percent ?? 0) ? y : x)) : null;
  return {
    quizId: s(q._id),
    lessonId: s(q.lesson),
    courseId: s(q.course?._id),
    courseTitle: q.course?.title ?? "",
    kind: q.kind as "quiz" | "exam",
    title: q.title,
    instructions: q.instructions ?? "",
    questionCount: q.questions.length,
    totalMarks: q.questions.reduce((n, x) => n + (x.marks ?? 1), 0),
    timeLimitMinutes: q.timeLimitMinutes ?? 0,
    attemptsAllowed: q.attemptsAllowed ?? 0,
    attemptsUsed: mine.length,
    passPercent: q.passPercent ?? 0,
    negativeMarks: q.negativeMarks ?? 0,
    availableFrom: q.availableFrom ? q.availableFrom.toISOString() : null,
    dueDate: q.dueDate ? q.dueDate.toISOString() : null,
    inProgressAttemptId: mine.find((a) => a.status === "in_progress") ? s(mine.find((a) => a.status === "in_progress")!._id) : null,
    best: best ? { percent: best.percent ?? 0, passed: Boolean(best.passed) } : null,
    history: mine.map((a) => ({
      id: s(a._id),
      attemptNumber: a.attemptNumber,
      percent: a.percent ?? 0,
      passed: Boolean(a.passed),
      submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
      status: a.status,
    })),
  };
}

async function loadQuizzes(filter: Record<string, unknown>) {
  return Quiz.find(filter)
    .sort({ dueDate: 1, createdAt: 1 })
    .populate<{ course: { _id: Types.ObjectId; title: string } | null }>("course", "title")
    .lean();
}

/** Every quiz/exam across a student's active courses. */
export async function getStudentTests(userId: string): Promise<StudentTestSummary[]> {
  await connectDB();
  const courseIds = await activeCourseIds(userId);
  const quizzes = await loadQuizzes({ course: { $in: courseIds }, "questions.0": { $exists: true } });
  const attempts = await QuizAttempt.find({ user: userId, quiz: { $in: quizzes.map((q) => q._id) } })
    .select("quiz attemptNumber percent passed submittedAt status")
    .lean();
  return quizzes.map((q) => summarize(q, attempts));
}

export async function getStudentTest(userId: string, quizId: string): Promise<StudentTestSummary | null> {
  await connectDB();
  const [q] = await loadQuizzes({ _id: quizId });
  if (!q) return null;
  const attempts = await QuizAttempt.find({ user: userId, quiz: q._id }).select("quiz attemptNumber percent passed submittedAt status").lean();
  return summarize(q, attempts);
}

export type AttemptView = {
  id: string;
  quizId: string;
  lessonId: string;
  courseId: string;
  kind: "quiz" | "exam";
  title: string;
  status: "in_progress" | "submitted";
  attemptNumber: number;
  deadlineAt: string | null;
  serverNow: string;
  negativeMarks: number;
  questions: ClientQuestion[];
  answers: { questionId: string; optionIds: string[]; text: string }[];
  flagged: string[];
  result: null | {
    score: number;
    maxScore: number;
    percent: number;
    passed: boolean;
    passPercent: number;
    autoSubmitted: boolean;
    submittedAt: string | null;
    reveal: boolean;
    perQuestion: { questionId: string; answered: boolean; correct: boolean; marksAwarded: number; maxMarks: number }[];
    /** Present only when answers may be revealed. */
    solutions: { questionId: string; correctOptionIds: string[]; acceptedAnswers: string[]; numericAnswer: number | null; tolerance: number; explanation: string }[];
  };
};

/** Loads an attempt for its owner (auto-submitting it first if its time ran out). */
export async function getAttemptView(userId: string, attemptId: string): Promise<AttemptView | null> {
  await connectDB();
  let attempt = await QuizAttempt.findOne({ _id: attemptId, user: userId });
  if (!attempt) return null;
  const quiz = await Quiz.findById(attempt.quiz);
  if (!quiz) return null;
  if (await expireIfNeeded(attempt, quiz)) attempt = (await QuizAttempt.findById(attemptId))!;

  const byId = new Map(quiz.questions.map((q) => [s((q as { _id: Types.ObjectId })._id), q]));
  const order = (attempt.questionOrder ?? []).map(s).filter((id) => byId.has(id));
  const optionOrder = (attempt.optionOrder ?? {}) as Record<string, string[]>;
  const questions = order.map((id) => toClientQuestion(byId.get(id) as Parameters<typeof toClientQuestion>[0], optionOrder[id]));
  const reveal = canRevealAnswers(quiz, attempt);

  return {
    id: s(attempt._id),
    quizId: s(quiz._id),
    lessonId: s(quiz.lesson),
    courseId: s(quiz.course),
    kind: quiz.kind as "quiz" | "exam",
    title: quiz.title,
    status: attempt.status as "in_progress" | "submitted",
    attemptNumber: attempt.attemptNumber,
    deadlineAt: attempt.deadlineAt ? attempt.deadlineAt.toISOString() : null,
    serverNow: new Date().toISOString(),
    negativeMarks: quiz.negativeMarks ?? 0,
    questions,
    answers: answersToClient(attempt.answers as Parameters<typeof answersToClient>[0]),
    flagged: (attempt.flagged ?? []).map(s),
    result:
      attempt.status === "submitted"
        ? {
            score: attempt.score,
            maxScore: attempt.maxScore,
            percent: attempt.percent,
            passed: attempt.passed,
            passPercent: quiz.passPercent ?? 0,
            autoSubmitted: Boolean(attempt.autoSubmitted),
            submittedAt: attempt.submittedAt ? attempt.submittedAt.toISOString() : null,
            reveal,
            perQuestion: (attempt.results ?? []).map((r) => ({
              questionId: s(r.question),
              answered: Boolean(r.answered),
              correct: Boolean(r.correct),
              marksAwarded: r.marksAwarded ?? 0,
              maxMarks: r.maxMarks ?? 0,
            })),
            solutions: reveal
              ? quiz.questions.map((q) => ({
                  questionId: s((q as { _id: Types.ObjectId })._id),
                  correctOptionIds: (q.correctOptionIds ?? []).map(s),
                  acceptedAnswers: q.acceptedAnswers ?? [],
                  numericAnswer: q.numericAnswer ?? null,
                  tolerance: q.tolerance ?? 0,
                  explanation: q.explanation ?? "",
                }))
              : [],
          }
        : null,
  };
}

/** Teacher/admin: a learner's attempt in full, with solutions. */
export async function getAttemptForStaff(attemptId: string) {
  await connectDB();
  const attempt = await QuizAttempt.findById(attemptId).lean();
  if (!attempt) return null;
  const [user, lesson] = await Promise.all([User.findById(attempt.user).select("name").lean(), Lesson.findById(attempt.lesson).select("title").lean()]);
  return { attempt, userName: user?.name ?? "", lessonTitle: lesson?.title ?? "" };
}
