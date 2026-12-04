import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, FileQuestion, ListChecks, Timer, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getManagedTests } from "@/lib/queries/quiz";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Tests" };

export default async function TeacherTestsPage() {
  const user = await requirePageUser(["TEACHER"]);
  const tests = await getManagedTests(user);
  return (
    <>
      <PageHeader
        title="Tests & quizzes"
        description="Create quizzes and exams from a course's Curriculum tab (Add lesson → Quiz or Test / Exam). Edit questions and see results here."
        actions={
          <Button asChild variant="secondary">
            <Link href="/lms/teacher/courses">Open courses</Link>
          </Button>
        }
      />
      {tests.length === 0 ? (
        <EmptyState icon={<FileQuestion />} title="No tests yet" description="Add a Quiz or Test / Exam lesson in any course to get started." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tests.map((t) => (
            <article key={t.id} className="flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex flex-wrap gap-2">
                <Badge variant={t.kind === "exam" ? "primary" : "accent"}>{t.kind === "exam" ? "Test / Exam" : "Quiz"}</Badge>
                {t.questions === 0 && <Badge variant="warning">No questions</Badge>}
              </div>
              <h2 className="mt-3 text-lg font-bold leading-snug">{t.title}</h2>
              <p className="text-xs text-muted">{t.courseTitle}</p>
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <li className="inline-flex items-center gap-1"><ListChecks className="size-3.5" aria-hidden /> {t.questions} questions</li>
                <li className="inline-flex items-center gap-1"><Timer className="size-3.5" aria-hidden /> {t.timeLimitMinutes ? `${t.timeLimitMinutes} min` : "Untimed"}</li>
                <li className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden /> {t.learners} learners</li>
                {t.dueDate && <li className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden /> Due {formatDate(t.dueDate, { day: "numeric", month: "short" })}</li>}
              </ul>
              <div className="mt-auto flex items-end justify-between pt-5">
                <div>
                  <p className="text-xs text-muted">Average ({t.attempts} attempts)</p>
                  <p className="text-xl font-bold tabular-nums text-primary">{t.average != null ? `${t.average}%` : "—"}</p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/lms/teacher/tests/${t.id}`}>Edit &amp; results</Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
