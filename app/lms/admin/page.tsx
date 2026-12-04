import type { Metadata } from "next";
import Link from "next/link";
import { Activity, AlertTriangle, BookOpen, GraduationCap, IndianRupee, Users } from "lucide-react";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { getAdminDashboard } from "@/lib/queries/admin";
import { formatINR } from "@/lib/utils";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHome() {
  const user = await requirePageUser(["ADMIN"]);
  const data = await getAdminDashboard();
  const t = data.totals;

  return (
    <>
      <PageHeader title={`Namaste, ${user.name.split(" ")[0]}`} description="Here's how Lucous is doing." />
      {t.pendingPayments > 0 && (
        <Link
          href="/lms/admin/payments?status=created"
          className="mb-6 flex animate-fade-up items-center gap-3 rounded-xl border border-warning/40 bg-warning-soft/60 px-4 py-3 text-sm transition-colors hover:bg-warning-soft"
        >
          <AlertTriangle className="size-5 shrink-0 text-warning" aria-hidden />
          <span>
            <strong>{t.pendingPayments}</strong> order{t.pendingPayments === 1 ? " is" : "s are"} still “created” after 15 minutes. The reconcile cron will retry, or open Payments to sync manually.
          </span>
        </Link>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <StatCard label="Total revenue" value={formatINR(t.revenue)} icon={<IndianRupee />} hint={`${formatINR(t.revenue30)} in the last 30 days`} />
        <StatCard label="Active students" value={t.students.toLocaleString("en-IN")} icon={<Users />} />
        <StatCard label="Active users (7 days)" value={t.activeUsers7.toLocaleString("en-IN")} icon={<Activity />} />
        <StatCard label="Active enrolments" value={t.enrollments.toLocaleString("en-IN")} icon={<GraduationCap />} />
        <StatCard label="Published courses" value={t.courses} icon={<BookOpen />} />
      </div>
      <DashboardCharts data={data} />
    </>
  );
}
