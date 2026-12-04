import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarClock } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LevelRing, StreakFlame, XpBar } from "@/components/ui/gamification";
import { EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentAssignments, getStudentCourses } from "@/lib/queries/student";
import { formatDate } from "@/lib/utils";
import { User } from "@/models";

export const metadata: Metadata = { title: "My learning" };

export default async function StudentHome() {
  const user = await requirePageUser(["STUDENT"]);
  const [profile, courses, assignments] = await Promise.all([
    User.findById(user.id).select("xp streak").lean(),
    getStudentCourses(user.id),
    getStudentAssignments(user.id),
  ]);
  const continueCourse = courses.find((c) => !c.completed) ?? courses[0];
  const upcoming = assignments.filter((a) => a.status === "pending").slice(0, 4);

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name.split(" ")[0]}`}
        description={
          <>
            Learner ID <span className="font-mono text-text">{user.learnerId}</span>
          </>
        }
        actions={
          continueCourse && (
            <Button asChild>
              <Link href={`/lms/student/learn/${continueCourse.courseId}`}>
                Continue learning <ArrowRight />
              </Link>
            </Button>
          )
        }
      />

      <Card className="mb-8 grid gap-6 p-6 sm:grid-cols-[auto_1fr_auto] sm:items-center">
        <LevelRing xp={profile?.xp ?? 0} />
        <XpBar xp={profile?.xp ?? 0} />
        <StreakFlame days={profile?.streak?.current ?? 0} />
      </Card>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="my-courses">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="my-courses" className="text-2xl">My courses</h2>
            {courses.length > 2 && (
              <Link href="/lms/student/courses" className="text-sm text-muted hover:text-text">
                View all
              </Link>
            )}
          </div>
          {courses.length === 0 ? (
            <EmptyState
              icon={<BookOpen />}
              title="No courses yet"
              description="Courses you enrol in will appear here."
              action={
                <Button asChild size="sm">
                  <Link href="/courses">Browse courses</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {courses.slice(0, 4).map((c) => (
                <Link
                  key={c.courseId}
                  href={`/lms/student/learn/${c.courseId}`}
                  className="group rounded-2xl border border-border bg-surface p-3 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} />
                  <div className="p-2 pt-4">
                    <Badge variant="accent">{c.category}</Badge>
                    <h3 className="mt-2 text-xl leading-tight">{c.title}</h3>
                    <div className="mt-3 flex items-center gap-3">
                      <Progress value={c.progressPercent} className="flex-1" size="sm" />
                      <span className="text-xs tabular-nums text-muted">{c.progressPercent}%</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="upcoming">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="upcoming" className="text-2xl">Coming up</h2>
            <Link href="/lms/student/calendar" className="text-sm text-muted hover:text-text">
              Calendar
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <Card className="p-6 text-sm text-muted">No pending assignments. Enjoy the calm! ✨</Card>
          ) : (
            <ul className="flex flex-col gap-3">
              {upcoming.map((a) => (
                <li key={a.id}>
                  <Link
                    href="/lms/student/assignments"
                    className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-soft transition-colors hover:bg-surface-2"
                  >
                    <CalendarClock className={a.overdue ? "mt-0.5 size-5 text-danger" : "mt-0.5 size-5 text-primary"} aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{a.title}</span>
                      <span className="block text-xs text-muted">
                        {a.courseTitle} · {a.overdue ? "Overdue" : "Due"} {formatDate(a.dueDate, { day: "numeric", month: "short" })}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
