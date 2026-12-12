import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck2, CalendarClock, ChevronRight, ClipboardList, Flame, Sparkles, Trophy } from "lucide-react";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { XpBar } from "@/components/ui/gamification";
import { EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { levelFromXp } from "@/lib/levels";
import { getStudentAssignments, getStudentCourses } from "@/lib/queries/student";
import { cn, formatDate } from "@/lib/utils";
import { User } from "@/models";

export const metadata: Metadata = { title: "Home" };

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function StudentHome() {
  const user = await requirePageUser(["STUDENT"]);
  const [profile, courses, assignments] = await Promise.all([User.findById(user.id).select("xp streak").lean(), getStudentCourses(user.id), getStudentAssignments(user.id)]);
  const xp = profile?.xp ?? 0;
  const { level } = levelFromXp(xp);
  const streak = profile?.streak?.current ?? 0;
  const resume = courses.find((c) => !c.completed && c.lastAccessedAt) ?? courses.find((c) => !c.completed) ?? courses[0];
  const pending = assignments.filter((a) => a.status === "pending");
  const dueSoon = [...pending].sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9")).slice(0, 5);
  const others = courses.filter((c) => c.courseId !== resume?.courseId).slice(0, 5);

  return (
    <>
      <div className="mb-6 animate-fade-up">
        <h1 className="t-page">
          {greeting()}, {user.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-muted">{resume ? "Pick up where you left off." : "Welcome to Lucous."}</p>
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
        <>
          {/* ── Continue learning ───────────────────────────────────── */}
          {resume && (
            <Link
              href={`/lms/student/learn/${resume.courseId}`}
              className="group flex animate-fade-up flex-col gap-4 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft via-surface to-surface p-4 shadow-card transition-shadow hover:shadow-lift sm:flex-row sm:items-center sm:gap-6 sm:p-5"
            >
              <CourseThumbnail title={resume.title} category={resume.category} src={resume.thumbnailUrl} className="w-full shrink-0 rounded-xl sm:w-56" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">{resume.progressPercent > 0 ? "Continue learning" : "Start learning"}</p>
                <h2 className="mt-1 text-lg font-semibold leading-snug sm:text-xl">{resume.title}</h2>
                <div className="mt-3 flex max-w-md items-center gap-3">
                  <Progress value={resume.progressPercent} className="flex-1" size="sm" />
                  <span className="text-xs font-medium tabular-nums text-muted">{resume.progressPercent}%</span>
                </div>
                <p className="mt-1.5 text-xs text-muted">{resume.lessonCount} lessons</p>
              </div>
              <span className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-fg shadow-soft transition-transform group-hover:translate-x-0.5">
                {resume.progressPercent > 0 ? "Continue" : "Start"} <ArrowRight className="size-4" aria-hidden />
              </span>
            </Link>
          )}

          {/* ── Stats ───────────────────────────────────────────────── */}
          <Card className="mt-4 grid grid-cols-2 divide-border p-0 sm:mt-6 sm:grid-cols-4 sm:divide-x">
            <Stat icon={<Trophy />} label="Level" value={level}>
              <XpBar xp={xp} compact className="mt-1.5" />
            </Stat>
            <Stat icon={<Sparkles />} label="XP earned" value={xp.toLocaleString("en-IN")} />
            <Stat icon={<Flame />} label="Day streak" value={streak} />
            <Stat icon={<ClipboardList />} label="Assignments due" value={pending.length} />
          </Card>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[1.5fr_1fr]">
            {/* ── My courses ──────────────────────────────────────── */}
            <Card className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="my-courses" className="t-section">
                  My courses
                </h2>
                <Link href="/lms/student/courses" className="text-[13px] font-medium text-primary hover:underline">
                  View all ({courses.length})
                </Link>
              </div>
              {others.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">This is your only course.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border" aria-labelledby="my-courses">
                  {others.map((c) => (
                    <li key={c.courseId}>
                      <Link href={`/lms/student/learn/${c.courseId}`} className="group flex items-center gap-3 py-2.5">
                        <CourseThumbnail title={c.title} category={c.category} src={c.thumbnailUrl} className="w-16 shrink-0 rounded-lg" compact />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold group-hover:text-primary">{c.title}</p>
                          <div className="mt-1.5 flex items-center gap-3">
                            <Progress value={c.progressPercent} className="max-w-[220px] flex-1" size="sm" />
                            <span className="text-xs tabular-nums text-muted">{c.progressPercent}%</span>
                          </div>
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* ── Due soon ────────────────────────────────────────── */}
            <Card className="p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="due" className="t-section">
                  Due soon
                </h2>
                <Link href="/lms/student/assignments" className="text-[13px] font-medium text-primary hover:underline">
                  All assignments
                </Link>
              </div>
              {dueSoon.length === 0 ? (
                <div className="flex flex-col items-center rounded-xl bg-success-soft/50 px-4 py-8 text-center">
                  <CalendarCheck2 className="size-6 text-success" aria-hidden />
                  <p className="mt-2 text-sm font-semibold">You&rsquo;re all caught up</p>
                  <p className="mt-0.5 text-xs text-muted">No assignments to submit right now.</p>
                </div>
              ) : (
                <ul className="flex flex-col divide-y divide-border" aria-labelledby="due">
                  {dueSoon.map((a) => (
                    <li key={a.id}>
                      <Link href={`/lms/student/assignments?open=${a.id}`} className="group flex items-center gap-3 py-2.5">
                        <span
                          className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", a.overdue ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary")}
                        >
                          <CalendarClock className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold group-hover:text-primary">{a.title}</span>
                          <span className={cn("block truncate text-xs", a.overdue ? "font-medium text-danger" : "text-muted")}>
                            {a.dueDate ? `${a.overdue ? "Overdue" : "Due"} ${formatDate(a.dueDate, { day: "numeric", month: "short" })} · ` : ""}
                            {a.courseTitle}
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
      )}
    </>
  );
}

function Stat({ icon, label, value, children }: { icon: React.ReactNode; label: string; value: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 p-4 sm:p-5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary [&_svg]:size-4">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="text-xl font-bold tabular-nums tracking-tight">{value}</p>
        {children}
      </div>
    </div>
  );
}
