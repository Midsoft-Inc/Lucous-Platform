"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileQuestion, Play, RotateCcw, Timer } from "lucide-react";
import type { StudentTestSummary } from "@/lib/queries/quiz";
import { lessonTitle } from "@/lib/lesson-meta";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";

const PAGE = 20;
type Tab = "todo" | "done";

export function TestsBoard({ tests }: { tests: StudentTestSummary[] }) {
  const [tab, setTab] = useState<Tab>("todo");
  const [course, setCourse] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const isDone = (t: StudentTestSummary) => Boolean(t.best) && !t.inProgressAttemptId;

  const courses = useMemo(() => {
    const m = new Map<string, { id: string; title: string; todo: number }>();
    for (const t of tests) {
      const c = m.get(t.courseId) ?? { id: t.courseId, title: t.courseTitle, todo: 0 };
      if (!isDone(t)) c.todo++;
      m.set(t.courseId, c);
    }
    return [...m.values()].sort((x, y) => x.title.localeCompare(y.title, undefined, { numeric: true }));
  }, [tests]);

  const inCourse = tests.filter((t) => course === "all" || t.courseId === course);
  const todo = inCourse.filter((t) => !isDone(t));
  const done = inCourse.filter(isDone);
  // In-progress tests first, then final tests, then quizzes in course order.
  todo.sort((a, b) => Number(Boolean(b.inProgressAttemptId)) - Number(Boolean(a.inProgressAttemptId)));
  const list = tab === "todo" ? todo : done;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-full rounded-xl bg-surface-2 p-1 sm:w-auto" role="tablist" aria-label="Test status">
          {(
            [
              ["todo", "To do", todo.length],
              ["done", "Done", done.length],
            ] as const
          ).map(([value, label, n]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => {
                setTab(value);
                setLimit(PAGE);
              }}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors sm:flex-none",
                tab === value ? "bg-surface text-text shadow-soft" : "text-muted hover:text-text",
              )}
            >
              {label}
              <span className="rounded-full bg-text/5 px-1.5 text-xs tabular-nums">{n}</span>
            </button>
          ))}
        </div>
        {courses.length > 1 && (
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Course</span>
            <select
              value={course}
              onChange={(e) => {
                setCourse(e.target.value);
                setLimit(PAGE);
              }}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 sm:w-72"
            >
              <option value="all">All courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                  {c.todo ? ` (${c.todo} to do)` : ""}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<FileQuestion />} title={tab === "todo" ? "No tests to take. Nice work!" : "No finished tests yet."} />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          {list.slice(0, limit).map((t) => {
            const href = t.inProgressAttemptId ? `/lms/student/test/${t.inProgressAttemptId}` : `/lms/student/learn/${t.courseId}?lesson=${t.lessonId}`;
            const exam = t.kind === "exam";
            return (
              <li key={t.quizId} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", exam ? "bg-accent-soft text-accent" : "bg-primary-soft text-primary")}>
                  {exam ? <Timer className="size-4" aria-hidden /> : <FileQuestion className="size-4" aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold">{lessonTitle(t.title)}</span>
                    {exam && <Badge variant="primary">Final test</Badge>}
                    {t.inProgressAttemptId && <Badge variant="warning">In progress</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {course === "all" && `${t.courseTitle} · `}
                    {t.questionCount} questions{t.timeLimitMinutes ? ` · ${t.timeLimitMinutes} min` : ""}
                  </p>
                </div>
                {t.best && (
                  <span
                    className={cn("hidden text-sm font-bold tabular-nums sm:block", t.best.passed ? "text-success" : "text-danger")}
                    title={t.best.passed ? "Passed" : "Not passed yet"}
                  >
                    {t.best.percent}%
                  </span>
                )}
                <Button asChild size="sm" variant={t.best && !t.inProgressAttemptId ? "secondary" : "primary"}>
                  <Link href={href}>
                    {t.inProgressAttemptId ? (
                      <>
                        <Play /> Resume
                      </>
                    ) : t.best ? (
                      <>
                        <RotateCcw /> Review
                      </>
                    ) : (
                      <>
                        <Play /> Start
                      </>
                    )}
                  </Link>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > limit && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE)}>
            Show more ({list.length - limit} left)
          </Button>
        </div>
      )}
    </div>
  );
}
