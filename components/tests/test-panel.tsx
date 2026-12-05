"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, FileQuestion, ListChecks, Play, RotateCcw, Target, Timer, Trophy, XCircle } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { StudentTestSummary } from "@/lib/queries/quiz";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const when = (iso: string) => formatDate(iso, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Intro card for a quiz or exam: rules, attempts, best score and history, with Start/Resume. */
export function TestPanel({ test }: { test: StudentTestSummary }) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const now = Date.now();
  const notOpen = test.availableFrom && now < new Date(test.availableFrom).getTime();
  const closed = test.kind === "exam" && test.dueDate && now > new Date(test.dueDate).getTime();
  const exhausted = test.attemptsAllowed > 0 && test.attemptsUsed >= test.attemptsAllowed && !test.inProgressAttemptId;
  const exam = test.kind === "exam";

  async function start() {
    setStarting(true);
    try {
      const res = await api<{ attemptId: string }>(`/api/student/quizzes/${test.quizId}/attempts`, { method: "POST" });
      router.push(`/lms/student/test/${res.attemptId}`);
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't start the test");
      setStarting(false);
    }
  }

  const facts = [
    { icon: FileQuestion, label: "Questions", value: test.questionCount },
    { icon: Target, label: "Total marks", value: test.totalMarks },
    { icon: Timer, label: "Time limit", value: test.timeLimitMinutes ? `${test.timeLimitMinutes} min` : "Untimed" },
    { icon: ListChecks, label: "Attempts", value: test.attemptsAllowed ? `${test.attemptsUsed} / ${test.attemptsAllowed}` : `${test.attemptsUsed} (unlimited)` },
    { icon: Trophy, label: "Pass mark", value: `${test.passPercent}%` },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
      <div className="bg-gradient-to-br from-[#EA580C] to-[#F97316] p-5 text-white sm:p-6">
        <Badge className="bg-white/20 text-white">{exam ? "Test / Exam" : "Practice quiz"}</Badge>
        <h2 className="mt-3 text-xl font-semibold">{test.title}</h2>
        {test.instructions && <p className="mt-2 max-w-2xl whitespace-pre-line text-sm text-white/85">{test.instructions}</p>}
      </div>

      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-5">
        {facts.map((f) => (
          <div key={f.label} className="bg-surface p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted">
              <f.icon className="size-3.5" aria-hidden /> {f.label}
            </p>
            <p className="mt-1 text-lg font-semibold">{f.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 p-6">
        <ul className="flex flex-col gap-2 text-sm text-muted">
          {test.dueDate && (
            <li className="flex items-center gap-2"><CalendarClock className="size-4" aria-hidden /> Due {when(test.dueDate)}</li>
          )}
          {test.availableFrom && notOpen && (
            <li className="flex items-center gap-2"><Clock className="size-4" aria-hidden /> Opens {when(test.availableFrom)}</li>
          )}
          {test.negativeMarks > 0 && (
            <li className="flex items-center gap-2 text-warning"><AlertTriangle className="size-4" aria-hidden /> Negative marking: −{test.negativeMarks} per wrong answer</li>
          )}
          {test.timeLimitMinutes > 0 && (
            <li className="flex items-center gap-2"><Timer className="size-4" aria-hidden /> The timer keeps running if you leave; the test submits automatically when time is up.</li>
          )}
        </ul>

        {test.best && (
          <div className="flex items-center gap-3 rounded-xl bg-primary-soft/60 px-4 py-3">
            {test.best.passed ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : <XCircle className="size-5 text-danger" aria-hidden />}
            <p className="text-sm">
              Best score <strong className="text-lg">{test.best.percent}%</strong> — {test.best.passed ? "passed" : "not passed yet"}
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {test.inProgressAttemptId ? (
            <Button asChild size="lg">
              <Link href={`/lms/student/test/${test.inProgressAttemptId}`}>
                <Play /> Resume attempt
              </Link>
            </Button>
          ) : (
            <Button size="lg" onClick={() => void start()} loading={starting} disabled={Boolean(notOpen || closed || exhausted || test.questionCount === 0)}>
              {test.attemptsUsed ? <RotateCcw /> : <Play />}
              {notOpen ? "Not open yet" : closed ? "Closed" : exhausted ? "No attempts left" : test.attemptsUsed ? "Retake" : exam ? "Start test" : "Start quiz"}
            </Button>
          )}
        </div>

        {test.history.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">Your attempts</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {test.history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="font-medium">Attempt {h.attemptNumber}</span>
                  {h.status === "submitted" ? (
                    <>
                      <Badge variant={h.passed ? "success" : "danger"}>{h.percent}%</Badge>
                      <span className="text-muted">{h.submittedAt ? when(h.submittedAt) : ""}</span>
                      <Link href={`/lms/student/test/${h.id}`} className="ml-auto font-medium text-primary hover:underline">
                        View result
                      </Link>
                    </>
                  ) : (
                    <Badge variant="warning">In progress</Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
