import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, BookOpen, CalendarDays, ChevronRight, FileCheck2, ListChecks, Users, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { Course, Enrollment, Submission } from "@/models";

export const metadata: Metadata = { title: "Teacher" };

const ACTIONS: { href: string; icon: LucideIcon; title: string; body: string }[] = [
  { href: "/lms/teacher/courses", icon: BookOpen, title: "Build courses", body: "Add chapters, videos, games, simulations and assignments." },
  { href: "/lms/teacher/tests", icon: ListChecks, title: "Quizzes and tests", body: "Write questions, set timers and review results." },
  { href: "/lms/teacher/grading", icon: FileCheck2, title: "Grade submissions", body: "Mark worksheets and leave feedback for learners." },
  { href: "/lms/teacher/students", icon: Users, title: "Your students", body: "See progress, scores and weak topics per learner." },
  { href: "/lms/teacher/calendar", icon: CalendarDays, title: "Calendar", body: "Schedule classes, events and deadlines." },
  { href: "/lms/teacher/analytics", icon: BarChart3, title: "Analytics", body: "Course completion, scores and engagement trends." },
];

export default async function TeacherHome() {
  const user = await requirePageUser(["TEACHER"]);
  const courses = await Course.find({ teacher: user.id }).select("_id status").lean();
  const courseIds = courses.map((c) => c._id);
  const [students, pending] = await Promise.all([
    Enrollment.distinct("user", { course: { $in: courseIds }, status: "ACTIVE" }),
    Submission.countDocuments({ course: { $in: courseIds }, status: "SUBMITTED" }),
  ]);
  const published = courses.filter((c) => c.status === "PUBLISHED").length;

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Your classroom at a glance." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Your courses" value={courses.length} icon={<BookOpen />} hint={`${published} published`} />
        <StatCard label="Students" value={students.length} icon={<Users />} hint="Active enrolments" />
        <StatCard label="To grade" value={pending} icon={<FileCheck2 />} hint={pending ? "Submissions waiting" : "All graded"} />
        <StatCard label="Drafts" value={courses.length - published} icon={<ListChecks />} hint="Not yet visible to learners" />
      </div>

      <Card className="mt-6 p-5">
        <h2 className="t-section">Quick actions</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACTIONS.map((a) => (
            <li key={a.href}>
              <Link
                href={a.href}
                className="group flex h-full items-start gap-3 rounded-xl border border-border p-4 transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/25 hover:bg-surface-2/50 hover:shadow-soft"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <a.icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold group-hover:text-primary">{a.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{a.body}</span>
                </span>
                <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
