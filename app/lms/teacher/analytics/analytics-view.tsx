"use client";

import { BookOpen, ClipboardCheck, Target, TrendingUp, Users } from "lucide-react";
import type { TeacherAnalytics } from "@/lib/queries/teacher";
import { ChartCard, pct, SimpleBars, TrendArea } from "@/components/charts/charts";
import { StatCard, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";

export function AnalyticsView({ data }: { data: TeacherAnalytics }) {
  const { totals } = data;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <StatCard label="Courses" value={totals.courses} icon={<BookOpen />} />
        <StatCard label="Students" value={totals.students} icon={<Users />} />
        <StatCard label="Avg completion" value={pct(totals.avgCompletion)} icon={<TrendingUp />} />
        <StatCard label="Avg score" value={totals.avgScore != null ? pct(totals.avgScore) : "—"} icon={<Target />} />
        <StatCard label="To grade" value={totals.pendingGrading} icon={<ClipboardCheck />} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="New enrolments per week" description="Last 12 weeks" data={data.enrollmentsByWeek} valueLabel="Enrolments">
          <TrendArea data={data.enrollmentsByWeek} valueLabel="Enrolments" series={2} />
        </ChartCard>
        <ChartCard
          title="Hardest topics"
          description="Lowest average score across all learners"
          data={data.hardestTopics.map((t) => ({ label: t.topic, value: t.average, hint: `${t.courseTitle} · ${t.samples} scores` }))}
          format={pct}
          valueLabel="Average"
          empty="Topic scores appear once students play games or get graded."
        >
          <SimpleBars horizontal data={data.hardestTopics.map((t) => ({ label: t.topic, value: t.average, hint: `${t.courseTitle} · ${t.samples} scores` }))} format={pct} valueLabel="Average" domain={[0, 100]} />
        </ChartCard>
      </div>
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card" aria-labelledby="per-course">
        <h2 id="per-course" className="mb-4 font-sans text-base font-medium">By course</h2>
        <Table>
          <THead>
            <tr>
              <TH>Course</TH>
              <TH className="text-right">Students</TH>
              <TH className="text-right">Avg completion</TH>
              <TH className="text-right">Avg score</TH>
            </tr>
          </THead>
          <TBody>
            {data.courses.map((c) => (
              <TR key={c.id}>
                <TD className="font-medium">{c.title}</TD>
                <TD className="text-right tabular-nums">{c.students}</TD>
                <TD className="text-right tabular-nums">{pct(c.avgCompletion)}</TD>
                <TD className="text-right tabular-nums">{c.avgScore != null ? pct(c.avgScore) : "—"}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </section>
    </div>
  );
}
