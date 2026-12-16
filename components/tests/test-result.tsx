"use client";

import Link from "next/link";
import { ArrowLeft, Award, CheckCircle2, Clock, Download, Lightbulb, MinusCircle, XCircle } from "lucide-react";
import type { AttemptView } from "@/lib/queries/quiz";
import { cn, formatDate } from "@/lib/utils";
import { LogoMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function ScoreRing({ percent, passed }: { percent: number; passed: boolean }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36">
      <svg viewBox="0 0 128 128" className="size-full -rotate-90" aria-hidden>
        <circle cx="64" cy="64" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-white/20" />
        <circle cx="64" cy="64" r={r} fill="none" stroke={passed ? "#4ADE80" : "#FCA5A5"} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold">{percent}%</span>
        <span className="text-xs opacity-80">{passed ? "Passed" : "Not passed"}</span>
      </div>
    </div>
  );
}

/** Result + answer review for a submitted attempt. Solutions appear only when the teacher allows it. */
/** `certificateNumber` is set when passing this test earned the course certificate. */
export function TestResult({ attempt, certificateNumber }: { attempt: AttemptView; certificateNumber?: string | null }) {
  const r = attempt.result!;
  const per = new Map(r.perQuestion.map((p) => [p.questionId, p]));
  const sol = new Map(r.solutions.map((s) => [s.questionId, s]));
  const mine = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const correct = r.perQuestion.filter((p) => p.correct).length;
  const wrong = r.perQuestion.filter((p) => p.answered && !p.correct).length;
  const skipped = r.perQuestion.filter((p) => !p.answered).length;
  const backHref = `/lms/student/learn/${attempt.courseId}?lesson=${attempt.lessonId}`;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-3 px-4 sm:px-6">
          <LogoMark />
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{attempt.title} — Result</p>
          <Button asChild variant="secondary" size="sm">
            <Link href={backHref}>
              <ArrowLeft /> Back to lesson
            </Link>
          </Button>
        </div>
      </header>

      <main id="main" className="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 py-8 sm:px-6">
        {certificateNumber && (
          <section className="relative overflow-hidden rounded-2xl border-2 border-[#B8892B] bg-[#FFFDF6] p-5 text-[#1C1917] shadow-lift sm:p-6">
            <span aria-hidden className="absolute -right-10 -top-10 size-32 rotate-45 bg-[#027F6D]/90" />
            <div className="relative flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-[#027F6D] text-white shadow-lg ring-4 ring-[#E9D9A6]">
                <Award className="size-8" />
              </span>
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#B8892B]">Course complete</p>
                <h2 className="mt-1 text-xl font-bold text-[#027F6D]">You earned your certificate of completion!</h2>
                <p className="mt-1 text-sm text-[#57534E]">Certificate No. {certificateNumber}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <a href={`/api/certificates/${certificateNumber}/pdf`} download>
                    <Download /> Download
                  </a>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/lms/student/certificates">My certificates</Link>
                </Button>
              </div>
            </div>
          </section>
        )}
        <section className="flex flex-col items-center gap-6 rounded-2xl bg-gradient-to-br from-[#F97316] to-[#C2410C] p-6 text-white shadow-lift sm:flex-row">
          <ScoreRing percent={r.percent} passed={r.passed} />
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm uppercase tracking-widest opacity-80">Attempt {attempt.attemptNumber}</p>
            <h1 className="mt-1 text-2xl font-bold">
              {r.score} <span className="text-xl font-medium opacity-80">/ {r.maxScore} marks</span>
            </h1>
            <p className="mt-2 text-sm opacity-90">
              Pass mark {r.passPercent}% · submitted {r.submittedAt ? formatDate(r.submittedAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : ""}
              {r.autoSubmitted && " · auto-submitted when time ran out"}
            </p>
          </div>
          {r.reveal && (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-white/15 px-4 py-3"><p className="text-2xl font-bold">{correct}</p><p className="text-xs opacity-80">Correct</p></div>
              <div className="rounded-2xl bg-white/15 px-4 py-3"><p className="text-2xl font-bold">{wrong}</p><p className="text-xs opacity-80">Wrong</p></div>
              <div className="rounded-2xl bg-white/15 px-4 py-3"><p className="text-2xl font-bold">{skipped}</p><p className="text-xs opacity-80">Skipped</p></div>
            </div>
          )}
        </section>

        {!r.reveal ? (
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-5 text-sm text-muted shadow-soft">
            <Clock className="size-5 text-primary" aria-hidden />
            Detailed answers will be available once your teacher releases them (usually after the due date).
          </div>
        ) : (
          <section aria-labelledby="review" className="flex flex-col gap-4">
            <h2 id="review" className="text-xl font-bold">Answer review</h2>
            {attempt.questions.map((q, i) => {
              const p = per.get(q.id);
              const s = sol.get(q.id);
              const a = mine.get(q.id);
              const state = !p?.answered ? "skipped" : p.correct ? "correct" : "wrong";
              return (
                <article
                  key={q.id}
                  className={cn(
                    "rounded-2xl border bg-surface p-5 shadow-soft",
                    state === "correct" ? "border-success/40" : state === "wrong" ? "border-danger/40" : "border-border",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="font-semibold">
                      <span className="text-primary">Q{i + 1}.</span> <span className="whitespace-pre-wrap">{q.text}</span>
                    </p>
                    <Badge variant={state === "correct" ? "success" : state === "wrong" ? "danger" : "neutral"}>
                      {state === "correct" ? <CheckCircle2 /> : state === "wrong" ? <XCircle /> : <MinusCircle />}
                      {p ? `${p.marksAwarded > 0 ? "+" : ""}${p.marksAwarded} / ${p.maxMarks}` : ""}
                    </Badge>
                  </div>
                  {q.options.length > 0 ? (
                    <ul className="mt-4 flex flex-col gap-2">
                      {q.options.map((o, oi) => {
                        const isCorrect = s?.correctOptionIds.includes(o.id);
                        const picked = a?.optionIds.includes(o.id);
                        return (
                          <li
                            key={o.id}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm",
                              isCorrect ? "border-success bg-success-soft" : picked ? "border-danger bg-danger-soft" : "border-border",
                            )}
                          >
                            <span className="font-semibold">{String.fromCharCode(65 + oi)}.</span>
                            <span className="flex-1">{o.text}</span>
                            {picked && <Badge variant={isCorrect ? "success" : "danger"}>Your answer</Badge>}
                            {isCorrect && !picked && <Badge variant="success">Correct</Badge>}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                      <p className={cn("rounded-xl border px-4 py-2.5", state === "correct" ? "border-success bg-success-soft" : "border-danger bg-danger-soft")}>
                        <span className="text-muted">Your answer: </span>
                        <strong>{a?.text || "—"}</strong>
                      </p>
                      <p className="rounded-xl border border-success bg-success-soft px-4 py-2.5">
                        <span className="text-muted">Correct: </span>
                        <strong>
                          {q.type === "numeric"
                            ? `${s?.numericAnswer}${s?.tolerance ? ` (± ${s.tolerance})` : ""}`
                            : s?.acceptedAnswers.join(" / ")}
                        </strong>
                      </p>
                    </div>
                  )}
                  {s?.explanation && (
                    <p className="mt-4 flex gap-2 rounded-xl bg-primary-soft/60 px-4 py-3 text-sm">
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <span className="whitespace-pre-wrap">{s.explanation}</span>
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        )}

        <div className="flex justify-center">
          <Button asChild size="lg">
            <Link href={backHref}>Back to course</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
