import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck2, CalendarClock, ChevronRight, ClipboardList, Flame, Sparkles, Trophy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { XpBar } from "@/components/ui/gamification";
import { EmptyState, StatCard } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { levelFromXp } from "@/lib/levels";
import { getStudentAssignments, getStudentCourses } from "@/lib/queries/student";
import { cn, formatDate } from "@/lib/utils";
import { User } from "@/models";

export const metadata: Metadata = { title: "My learning" };

export default async function StudentHome() {
  const user = await requirePageUser(["STUDENT"]);
  const [profile, courses, assignments] = await Promise.all([
    User.findById(user.id).select("xp streak").lean(),
    getStudentCourses(user.id),
    getStudentAssignments(user.id),
  ]);
  const xp = profile?.xp ?? 0;
  const { level } = levelFromXp(xp);
  const streak = profile?.streak?.current ?? 0;
  const continueCourse = courses.find((c) => !c.completed) ?? courses[0];
  const pending = assignments.filter((a) => a.status === "pending");
  const upcoming = pending.slice(0, 5);

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description={
          <>
            Learner ID <span className="font-mono font-medium text-text">{user.learnerId}</span>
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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Level" value={level} icon={<Trophy />} hint={<XpBar xp={xp} compact className="mt-1" />} />
        <StatCard label="Total XP" value={xp.toLocaleString("en-IN")} icon={<Sparkles />} hint="Earned from lessons, games and tests" />
        <StatCard label="Day streak" value={streak} icon={<Flame />} hint={streak ? "Keep it going today" : "Learn today to start one"} />
        <StatCard label="Pending work" value={pending.length} icon={<ClipboardList />} hint={pending.length ? "Assignments to submit" : "All caught up"} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="my-courses" className="t-section">
              My courses
            </h2>
            {courses.length > 4 && (
              <Link href="/lms/student/courses" className="text-[13px] font-medium text-primary hover:underline">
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
            <ul className="flex flex-col gap-2.5" aria-labelledby="my-courses">
              {courses.slice(0, 4).map((c) => (
                <li key={c.courseId}>
                  <Link
                    href={`/lms/student/learn/${c.courseId}`}
                    className="group flex items-center gap-3 rounded-xl border border-border p-2 pr-3 sm:gap-4 sm:p-2.5 sm:pr-4 transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/25 hover:bg-surface-2/50 hover:shadow-soft"
                  >
                    <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} className="w-20 shrink-0 rounded-lg sm:w-24" compact />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-muted">{c.category}</p>
                      <p className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary sm:text-[15px]">{c.title}</p>
                      <div className="mt-2 flex items-center gap-3">
                        <Progress value={c.progressPercent} className="flex-1" size="sm" />
                        <span className="w-9 text-right text-xs font-medium tabular-nums text-muted">{c.progressPercent}%</span>
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="upcoming" className="t-section">
              Coming up
            </h2>
            <Link href="/lms/student/calendar" className="text-[13px] font-medium text-primary hover:underline">
              Calendar
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl bg-success-soft/50 px-4 py-8 text-center">
              <CalendarCheck2 className="size-6 text-success" aria-hidden />
              <p className="mt-2 text-sm font-semibold">You&rsquo;re all caught up</p>
              <p className="mt-0.5 text-xs text-muted">No pending assignments right now.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2" aria-labelledby="upcoming">
              {upcoming.map((a) => (
                <li key={a.id}>
                  <Link href="/lms/student/assignments" className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-surface-2/60">
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", a.overdue ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}>
                      <CalendarClock className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{a.title}</span>
                      <span className={cn("block text-xs", a.overdue ? "font-medium text-danger" : "text-muted")}>
                        {a.overdue ? "Overdue" : "Due"} {formatDate(a.dueDate, { day: "numeric", month: "short" })} · {a.courseTitle}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
