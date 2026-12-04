"use client";

import { Activity, BarChart3, BookOpen, CalendarDays, ClipboardList, FileQuestion, Gamepad2, Send, Star } from "lucide-react";
import type { ActivityItem } from "@/lib/queries/activity";
import type { AssignmentView, StudentCourse } from "@/lib/queries/student";
import type { Performance } from "@/services/performance";
import { formatDate } from "@/lib/utils";
import { LearningCalendar } from "@/components/calendar/learning-calendar";
import { PerformanceView } from "@/components/performance/performance-view";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ACTIVITY_ICON = { lesson: BookOpen, game: Gamepad2, submission: Send, graded: Star, test: FileQuestion } as const;

type Props = {
  childId: string;
  courses: StudentCourse[];
  performance: Performance;
  assignments: AssignmentView[];
  activity: ActivityItem[];
};

/** Read-only view of one child for a parent. */
export function ChildTabs({ childId, courses, performance, assignments, activity }: Props) {
  return (
    <Tabs defaultValue="overview">
      <div className="overflow-x-auto pb-1">
        <TabsList>
          <TabsTrigger value="overview"><Activity /> Overview</TabsTrigger>
          <TabsTrigger value="performance"><BarChart3 /> Performance</TabsTrigger>
          <TabsTrigger value="assignments"><ClipboardList /> Assignments</TabsTrigger>
          <TabsTrigger value="calendar"><CalendarDays /> Calendar</TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="overview">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section aria-labelledby="c-courses" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <h2 id="c-courses" className="t-section">Courses</h2>
            {courses.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Not enrolled in any courses yet.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {courses.map((c) => (
                  <li key={c.courseId}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className="font-medium">{c.title}</span>
                      <span className="tabular-nums text-muted">{c.progressPercent}%</span>
                    </div>
                    <Progress value={c.progressPercent} size="sm" />
                    <p className="mt-1 text-xs text-muted">
                      {c.lastAccessedAt ? `Last active ${formatDate(c.lastAccessedAt, { day: "numeric", month: "short" })}` : "Not started"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="c-activity" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <h2 id="c-activity" className="t-section">Recent activity</h2>
            {activity.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No activity yet.</p>
            ) : (
              <ol className="mt-4 flex flex-col gap-3">
                {activity.map((a) => {
                  const Icon = ACTIVITY_ICON[a.kind];
                  return (
                    <li key={a.id} className="flex gap-3 text-sm">
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                      <div className="min-w-0">
                        <p>{a.text}</p>
                        <p className="text-xs text-muted">
                          {a.courseTitle} · {formatDate(a.at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </TabsContent>

      <TabsContent value="performance">
        <PerformanceView data={performance} />
      </TabsContent>

      <TabsContent value="assignments">
        {assignments.length === 0 ? (
          <EmptyState icon={<ClipboardList />} title="No assignments yet" />
        ) : (
          <div className="flex flex-col gap-3">
            {assignments.map((a) => (
              <article key={a.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-widest text-muted">{a.courseTitle}</p>
                  <h3 className="mt-1 text-xl">{a.title}</h3>
                  <p className="mt-1 text-sm text-muted">Due {formatDate(a.dueDate, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {a.status === "pending" && (a.overdue ? <Badge variant="danger">Overdue</Badge> : <Badge variant="warning">Pending</Badge>)}
                  {a.status === "submitted" && <Badge variant="accent">Submitted</Badge>}
                  {a.status === "graded" && <Badge variant="success">{a.latest?.marks ?? "—"} / {a.maxMarks}</Badge>}
                  {a.latest?.isLate && <Badge variant="danger">Late</Badge>}
                  {a.latest && (
                    <a href={`/api/files/submissions/${a.latest.id}?inline=1`} target="_blank" rel="noopener" className="text-sm text-primary hover:underline">
                      View work
                    </a>
                  )}
                </div>
                {a.status === "graded" && a.latest?.feedback && (
                  <p className="w-full rounded-xl bg-success-soft/50 px-4 py-3 text-sm">
                    <span className="font-medium">Teacher feedback: </span>
                    {a.latest.feedback}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="calendar">
        <LearningCalendar endpoint={`/api/parent/children/${childId}/calendar`} />
      </TabsContent>
    </Tabs>
  );
}
