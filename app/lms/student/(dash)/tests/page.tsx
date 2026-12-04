import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, FileQuestion, Play, Timer, XCircle } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentTests, type StudentTestSummary } from "@/lib/queries/quiz";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Tests" };

function TestCard({ t }: { t: StudentTestSummary }) {
  const href = t.inProgressAttemptId ? `/lms/student/test/${t.inProgressAttemptId}` : `/lms/student/learn/${t.courseId}?lesson=${t.lessonId}`;
  const overdue = t.dueDate && new Date(t.dueDate) < new Date() && !t.best;
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5 transition-all hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={t.kind === "exam" ? "primary" : "accent"}>{t.kind === "exam" ? "Test / Exam" : "Quiz"}</Badge>
        {t.inProgressAttemptId && <Badge variant="warning">In progress</Badge>}
        {t.best && (t.best.passed ? <Badge variant="success"><CheckCircle2 /> Passed</Badge> : <Badge variant="danger"><XCircle /> Not passed</Badge>)}
        {overdue && <Badge variant="danger">Overdue</Badge>}
      </div>
      <h3 className="mt-2.5 text-base font-bold leading-snug sm:mt-3 sm:text-lg">{t.title}</h3>
      <p className="mt-0.5 text-xs text-muted">{t.courseTitle}</p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted sm:mt-4">
        <li className="inline-flex items-center gap-1"><FileQuestion className="size-3.5" aria-hidden /> {t.questionCount} questions</li>
        <li className="inline-flex items-center gap-1"><Timer className="size-3.5" aria-hidden /> {t.timeLimitMinutes ? `${t.timeLimitMinutes} min` : "Untimed"}</li>
        {t.dueDate && <li className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden /> Due {formatDate(t.dueDate, { day: "numeric", month: "short" })}</li>}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-3 pt-3 sm:pt-5">
        <div>
          <p className="text-xs text-muted">Best score</p>
          <p className="text-xl font-bold tabular-nums text-primary">{t.best ? `${t.best.percent}%` : "—"}</p>
        </div>
        <Button asChild size="sm">
          <Link href={href}>
            {t.inProgressAttemptId ? <><Play /> Resume</> : t.attemptsUsed ? <>Open <ArrowRight /></> : <><Play /> Start</>}
          </Link>
        </Button>
      </div>
    </article>
  );
}

export default async function StudentTestsPage() {
  const user = await requirePageUser(["STUDENT"]);
  const tests = await getStudentTests(user.id);
  const todo = tests.filter((t) => !t.best || t.inProgressAttemptId);
  const done = tests.filter((t) => t.best && !t.inProgressAttemptId);

  return (
    <>
      <PageHeader title="Tests & quizzes" description="Practise with quizzes and take your course tests. Your best score counts towards your performance." />
      {tests.length === 0 ? (
        <EmptyState icon={<FileQuestion />} title="No tests yet" description="Quizzes and tests your teachers add will appear here." />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="todo">
            <h2 id="todo" className="mb-4 text-lg font-bold">To do <span className="text-muted">({todo.length})</span></h2>
            {todo.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{todo.map((t) => <TestCard key={t.quizId} t={t} />)}</div>
            ) : (
              <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">You&rsquo;re all caught up.</p>
            )}
          </section>
          {done.length > 0 && (
            <section aria-labelledby="done">
              <h2 id="done" className="mb-4 text-lg font-bold">Completed <span className="text-muted">({done.length})</span></h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{done.map((t) => <TestCard key={t.quizId} t={t} />)}</div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
