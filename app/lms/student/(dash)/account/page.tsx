import type { Metadata } from "next";
import Link from "next/link";
import { FileText, KeyRound, Receipt } from "lucide-react";
import { ProfileCard } from "@/components/account/profile-card";
import { InviteParentCard } from "@/components/parent/invite-parent-card";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { getStudentCourses, getStudentPayments } from "@/lib/queries/student";
import { formatDate, formatPaise } from "@/lib/utils";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requirePageUser(["STUDENT"]);
  const [courses, payments] = await Promise.all([getStudentCourses(user.id), getStudentPayments(user.id)]);

  return (
    <>
      <PageHeader
        title="My account"
        actions={
          <Button asChild variant="secondary">
            <Link href="/lms/change-password">
              <KeyRound /> Change password
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-6">
        <ProfileCard name={user.name} email={user.email} phone={user.phone} learnerId={user.learnerId} avatarUrl={user.avatarUrl} />
        <InviteParentCard />

        <section aria-labelledby="acc-courses" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
          <h2 id="acc-courses" className="t-section">Courses</h2>
          {courses.length === 0 ? (
            <p className="mt-3 text-sm text-muted">You aren&rsquo;t enrolled in any courses yet.</p>
          ) : (
            <ul className="mt-4 flex flex-col divide-y divide-border">
              {courses.map((c) => (
                <li key={c.courseId} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-6">
                  <Link href={`/lms/student/learn/${c.courseId}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
                    {c.title}
                  </Link>
                  <div className="flex items-center gap-3 sm:w-56">
                    <Progress value={c.progressPercent} size="sm" className="flex-1" />
                    <span className="w-10 text-right text-xs tabular-nums text-muted">{c.progressPercent}%</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="acc-payments" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
          <h2 id="acc-payments" className="t-section">Payment history</h2>
          {payments.length === 0 ? (
            <EmptyState className="mt-4" icon={<Receipt />} title="No payments yet" />
          ) : (
            <div className="mt-4">
              <Table>
                <THead>
                  <tr>
                    <TH>Date</TH>
                    <TH>Course</TH>
                    <TH>Invoice</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Amount</TH>
                    <TH className="text-right">
                      <span className="sr-only">Actions</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {payments.map((p) => (
                    <TR key={p.id}>
                      <TD className="whitespace-nowrap text-muted">{p.paidAt ? formatDate(p.paidAt) : "—"}</TD>
                      <TD className="font-medium">{p.courseTitle}</TD>
                      <TD className="whitespace-nowrap font-mono text-xs">{p.invoiceNumber ?? "—"}</TD>
                      <TD>{p.status === "paid" ? <Badge variant="success">Paid</Badge> : <Badge variant="neutral">Refunded</Badge>}</TD>
                      <TD className="whitespace-nowrap text-right tabular-nums">{formatPaise(p.amount)}</TD>
                      <TD className="text-right">
                        {p.invoiceNumber && (
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/lms/student/invoice/${p.id}`} target="_blank">
                              <FileText /> Invoice
                            </Link>
                          </Button>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
