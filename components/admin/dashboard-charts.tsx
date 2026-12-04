"use client";

import type { AdminDashboard } from "@/lib/queries/admin";
import { formatINR } from "@/lib/utils";
import { ChartCard, SimpleBars, TrendArea } from "@/components/charts/charts";

export function DashboardCharts({ data }: { data: AdminDashboard }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Revenue" description="Paid orders, last 30 days" data={data.revenueByDay} format={formatINR} valueLabel="Revenue" empty="No payments in the last 30 days.">
        <TrendArea data={data.revenueByDay} format={formatINR} valueLabel="Revenue" />
      </ChartCard>
      <ChartCard title="Enrolments" description="New enrolments per week, last 12 weeks" data={data.enrollmentsByWeek} valueLabel="Enrolments">
        <SimpleBars data={data.enrollmentsByWeek} valueLabel="Enrolments" series={2} />
      </ChartCard>
      <ChartCard
        title="Top courses by revenue"
        className="lg:col-span-2"
        data={data.topCourses.map((c) => ({ label: c.title, value: c.revenue, hint: `${c.enrollments} active enrolments` }))}
        format={formatINR}
        valueLabel="Revenue"
        empty="No paid courses yet."
      >
        <SimpleBars horizontal data={data.topCourses.map((c) => ({ label: c.title, value: c.revenue, hint: `${c.enrollments} active enrolments` }))} format={formatINR} valueLabel="Revenue" />
      </ChartCard>
    </div>
  );
}
