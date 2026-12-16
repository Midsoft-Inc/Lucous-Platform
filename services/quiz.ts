import { issueCertificateForAttempt } from "@/services/certificates";
import { Types } from "mongoose";
import { ApiError, Errors } from "@/lib/api";
import { audit } from "@/lib/audit";
import { Lesson, Quiz, QuizAttempt, type QuizAttemptDoc, type QuizDoc } from "@/models";
import { awardXp, evaluateBadges } from "@/services/gamification";
import { completeLesson } from "@/services/progress";

type Question = QuizDoc["questions"][number] & { _id: Types.ObjectId };
type Answer = { question: Types.ObjectId; optionIds: Types.ObjectId[]; text: string };

/** Grace period for network latency when a timed attempt runs out. */
const GRACE_MS = 30_000;

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Server-side grading. Multiple-answer questions are all-or-nothing; wrong answers lose `negativeMarks`. */
export function gradeAnswers(quiz: Pick<QuizDoc, "questions" | "negativeMarks" | "passPercent">, answers: Answer[], lessonTopics: string[] = []) {
  const byQuestion = new Map(answers.map((a) => [String(a.question), a]));
  const results = (quiz.questions as Question[]).map((q) => {
    const a = byQuestion.get(String(q._id));
    const chosen = (a?.optionIds ?? []).map(String);
    const text = a?.text ?? "";
    const isChoice = q.type === "single" || q.type === "multiple" || q.type === "true_false";
    const answered = isChoice ? chosen.length > 0 : text.trim() !== "";
    let correct = false;
    if (answered) {
      if (isChoice) correct = sameSet(chosen, (q.correctOptionIds ?? []).map(String));
      else if (q.type === "short_text") correct = (q.acceptedAnswers ?? []).map(norm).includes(norm(text));
      else if (q.type === "numeric") {
        const v = Number(text.replace(/,/g, ""));
        correct = Number.isFinite(v) && q.numericAnswer != null && Math.abs(v - q.numericAnswer) <= (q.tolerance ?? 0) + 1e-9;
      }
    }
    const max = q.marks ?? 1;
    const marksAwarded = correct ? max : answered ? -(quiz.negativeMarks ?? 0) : 0;
    return {
      question: q._id,
      answered,
      correct,
      marksAwarded,
      maxMarks: max,
      topics: q.topics?.length ? q.topics : lessonTopics,
    };
  });
  const maxScore = results.reduce((n, r) => n + r.maxMarks, 0);
  const raw = results.reduce((n, r) => n + r.marksAwarded, 0);
  const score = Math.max(0, Math.round(raw * 100) / 100);
  const percent = maxScore ? Math.round((score / maxScore) * 1000) / 10 : 0;
  return { results, score, maxScore, percent, passed: percent >= (quiz.passPercent ?? 0) };
}

/** Whether correct answers and explanations may be shown for a submitted attempt. */
export function canRevealAnswers(quiz: Pick<QuizDoc, "showAnswers" | "dueDate">, attempt: Pick<QuizAttemptDoc, "status">) {
  if (attempt.status !== "submitted") return false;
  if (quiz.showAnswers === "never") return false;
  if (quiz.showAnswers === "after_due") return !quiz.dueDate || Date.now() > new Date(quiz.dueDate).getTime();
  return true;
}

/** Student-safe question (no correct answers), with options in this attempt's order. */
export function toClientQuestion(q: Question, optionOrder?: string[]) {
  const options = q.options.map((o) => ({ id: String((o as { _id: Types.ObjectId })._id), text: o.text }));
  const ordered = optionOrder?.length ? optionOrder.map((id) => options.find((o) => o.id === id)).filter((o): o is { id: string; text: string } => !!o) : options;
  return { id: String(q._id), type: q.type, text: q.text, imageUrl: q.imageUrl ?? "", marks: q.marks ?? 1, options: ordered };
}

export type ClientQuestion = ReturnType<typeof toClientQuestion>;

/** Opens a new attempt (or resumes the open one), enforcing availability and the attempt limit. */
export async function startAttempt(userId: string, quizId: string) {
  const quiz = await Quiz.findById(quizId);
  if (!quiz) throw Errors.notFound("Test not found");
  if (!quiz.questions.length) throw Errors.badRequest("This test has no questions yet");
  const now = Date.now();
  if (quiz.availableFrom && now < quiz.availableFrom.getTime()) {
    throw new ApiError(403, `This test opens on ${quiz.availableFrom.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`, "NOT_OPEN");
  }

  const open = await QuizAttempt.findOne({ quiz: quiz._id, user: userId, status: "in_progress" });
  if (open) {
    const finalized = await expireIfNeeded(open, quiz);
    if (!finalized) return open;
  }

  if (quiz.kind === "exam" && quiz.dueDate && now > quiz.dueDate.getTime()) {
    throw new ApiError(403, "This test's due date has passed", "CLOSED");
  }
  const used = await QuizAttempt.countDocuments({ quiz: quiz._id, user: userId });
  if (quiz.attemptsAllowed && used >= quiz.attemptsAllowed) {
    throw new ApiError(403, `You've used all ${quiz.attemptsAllowed} attempt${quiz.attemptsAllowed === 1 ? "" : "s"}`, "NO_ATTEMPTS_LEFT");
  }

  const questions = quiz.questions as Question[];
  const order = quiz.shuffleQuestions ? shuffle(questions) : questions;
  const optionOrder: Record<string, string[]> = {};
  for (const q of questions) {
    const ids = q.options.map((o) => String((o as { _id: Types.ObjectId })._id));
    optionOrder[String(q._id)] = quiz.shuffleOptions && q.type !== "true_false" ? shuffle(ids) : ids;
  }

  try {
    return await QuizAttempt.create({
      quiz: quiz._id,
      user: userId,
      course: quiz.course,
      lesson: quiz.lesson,
      attemptNumber: used + 1,
      status: "in_progress",
      startedAt: new Date(now),
      deadlineAt: quiz.timeLimitMinutes ? new Date(now + quiz.timeLimitMinutes * 60_000) : undefined,
      questionOrder: order.map((q) => q._id),
      optionOrder,
    });
  } catch (err) {
    // Double-click race on attemptNumber: return the attempt that won.
    if ((err as { code?: number }).code === 11000) {
      const existing = await QuizAttempt.findOne({ quiz: quiz._id, user: userId, status: "in_progress" });
      if (existing) return existing;
    }
    throw err;
  }
}

/** Auto-submits a timed attempt whose deadline (plus grace) has passed. Returns true if it was finalized. */
export async function expireIfNeeded(attempt: InstanceType<typeof QuizAttempt>, quiz?: InstanceType<typeof Quiz> | null) {
  if (attempt.status !== "in_progress" || !attempt.deadlineAt) return false;
  if (Date.now() <= attempt.deadlineAt.getTime() + GRACE_MS) return false;
  await finalizeAttempt(String(attempt._id), { auto: true, quiz: quiz ?? undefined });
  return true;
}

/**
 * Grades and closes an attempt exactly once (atomic status flip), then awards XP
 * for improvement over the learner's previous best, completes the lesson
 * (quiz: when passed; exam: on submission) and evaluates badges.
 */
export async function finalizeAttempt(attemptId: string, opts: { auto?: boolean; quiz?: InstanceType<typeof Quiz> } = {}) {
  const claimed = await QuizAttempt.findOneAndUpdate(
    { _id: attemptId, status: "in_progress" },
    { $set: { status: "submitted", submittedAt: new Date(), autoSubmitted: Boolean(opts.auto) } },
    { new: true },
  );
  if (!claimed) {
    const existing = await QuizAttempt.findById(attemptId);
    if (!existing) throw Errors.notFound("Attempt not found");
    return { attempt: existing, xpGained: 0, badges: [] as { key: string; name: string; description: string }[], certificateNumber: null as string | null };
  }

  const quiz = opts.quiz ?? (await Quiz.findById(claimed.quiz));
  if (!quiz) throw Errors.notFound("Test not found");
  const lesson = await Lesson.findById(claimed.lesson).select("course topics xpReward type").lean();
  const graded = gradeAnswers(quiz, claimed.answers as Answer[], lesson?.topics ?? []);

  const previousBest = await QuizAttempt.findOne({ quiz: quiz._id, user: claimed.user, status: "submitted", _id: { $ne: claimed._id } })
    .sort({ percent: -1 })
    .select("percent")
    .lean();
  const xpReward = lesson?.xpReward ?? 20;
  const xpFor = (p: number) => Math.round((xpReward * 2 * p) / 100);
  const xpGained = Math.max(0, xpFor(graded.percent) - xpFor(previousBest?.percent ?? 0));

  claimed.set({
    results: graded.results,
    score: graded.score,
    maxScore: graded.maxScore,
    percent: graded.percent,
    passed: graded.passed,
    xpAwarded: xpGained,
  });
  await claimed.save();

  if (xpGained > 0) await awardXp(claimed.user, xpGained);
  if (lesson && (quiz.kind === "exam" || graded.passed)) await completeLesson(claimed.user, lesson);
  // Passing the course's final test earns the certificate of completion.
  const certificate = graded.passed ? await issueCertificateForAttempt(claimed).catch(() => null) : null;
  const badges = await evaluateBadges(claimed.user);
  await audit({
    action: opts.auto ? "test.auto_submitted" : "test.submitted",
    actor: claimed.user,
    actorRole: "STUDENT",
    entityType: "QuizAttempt",
    entityId: claimed._id,
    meta: { quiz: String(quiz._id), percent: graded.percent, passed: graded.passed },
  });
  return { attempt: claimed, xpGained, badges, certificateNumber: certificate?.number ?? null };
}

/** Converts stored answers into the client shape. */
export function answersToClient(answers: Answer[]) {
  return answers.map((a) => ({ questionId: String(a.question), optionIds: a.optionIds.map(String), text: a.text ?? "" }));
}

/** Validates that submitted answers reference this quiz's questions/options; returns DB-shaped answers. */
export function sanitizeAnswers(quiz: QuizDoc, input: { questionId: string; optionIds: string[]; text: string }[]): Answer[] {
  const questions = new Map((quiz.questions as Question[]).map((q) => [String(q._id), q]));
  const out: Answer[] = [];
  for (const a of input) {
    const q = questions.get(a.questionId);
    if (!q) continue;
    const valid = new Set(q.options.map((o) => String((o as { _id: Types.ObjectId })._id)));
    const optionIds = [...new Set(a.optionIds)].filter((id) => valid.has(id));
    const single = q.type === "single" || q.type === "true_false";
    out.push({
      question: q._id,
      optionIds: (single ? optionIds.slice(0, 1) : optionIds).map((id) => new Types.ObjectId(id)),
      text: q.type === "short_text" || q.type === "numeric" ? a.text.slice(0, 2000) : "",
    });
  }
  return out;
}
