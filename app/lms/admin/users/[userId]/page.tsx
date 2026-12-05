import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CreditCard, Mail, Phone, UserRound } from "lucide-react";
import { StudentPerformanceViewer } from "@/components/performance/student-performance-viewer";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, StatCard, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { requirePageUser } from "@/lib/auth/session";
import { formatDate, formatPaise } from "@/lib/utils";
import { isObjectId } from "@/lib/validators";
import { Course, Enrollment, Payment, User } from "@/models";
import { getPerformance } from "@/services/performance";

export const metadata: Metadata = { title: "Student" };

const PAYMENT_BADGE: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  paid: "success",
  created: "warning",
  failed: "danger",
  refunded: "neutral",
};

/** Admin view of one student: profile, purchases, enrolments and performance. */
export default async function AdminStudentPage({ params }: { params: Promise<{ userId: string }> }) {
  await requirePageUser(["ADMIN"]);
  const { userId } = await params;
  if (!isObjectId(userId)) notFound();
  const student = await User.findOne({ _id: userId, role: "STUDENT" })
    .select("name email phone learnerId avatarUrl isActive createdAt lastLoginAt xp streak")
    .lean();
  if (!student) notFound();

  const [enrollments, payments, parents, performance] = await Promise.all([
    Enrollment.find({ user: userId }).sort({ createdAt: -1 }).populate({ path: "course", select: "title", model: Course }).lean(),
    Payment.find({ $or: [{ user: userId }, { email: student.email }] })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate({ path: "course", select: "title", model: Course })
      .lean(),
    User.find({ role: "PARENT", parentOf: userId }).select("name username phone").lean(),
    getPerformance(userId),
  ]);

  const paid = payments.filter((p) => p.status === "paid");
  const totalPaid = paid.reduce((s, p) => s + (p.amount ?? 0) - (p.refundAmount ?? 0), 0);
  const courseTitle = (c: unknown) => (c && typeof c === "object" && "title" in c ? String((c as { title: string }).title) : "Deleted course");

  return (
    <>
      <Link href="/lms/admin/users?role=STUDENT" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> Students
      </Link>

      {/* Profile */}
      <Card className="mb-4 flex animate-fade-up flex-col gap-4 p-4 sm:mb-6 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={student.name} src={student.avatarUrl} size="xl" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="t-page">{student.name}</h1>
              {student.isActive === false ? <Badge variant="danger">Deactivated</Badge> : <Badge variant="success">Active</Badge>}
            </div>
            <p className="mt-0.5 font-mono text-sm text-muted">{student.learnerId}</p>
          </div>
        </div>
        <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:ml-auto sm:text-right">
          <div className="flex items-center gap-2 sm:justify-end">
            <Mail className="size-4 text-muted" aria-hidden />
            <dt className="sr-only">Email</dt>
            <dd className="break-all">{student.email}</dd>
          </div>
          {student.phone && (
            <div className="flex items-center gap-2 sm:justify-end">
              <Phone className="size-4 text-muted" aria-hidden />
              <dt className="sr-only">Phone</dt>
              <dd>{student.phone}</dd>
            </div>
          )}
          <div className="text-xs text-muted">
            Joined {formatDate(student.createdAt as Date)}
            {student.lastLoginAt ? ` · Last sign-in ${formatDate(student.lastLoginAt as Date)}` : " · Never signed in"}
          </div>
        </dl>
      </Card>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:mb-6 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Courses" value={enrollments.filter((e) => e.status === "ACTIVE").length} icon={<BookOpen />} hint={`${enrollments.length} enrolment${enrollments.length === 1 ? "" : "s"} in total`} />
        <StatCard label="Total paid" value={formatPaise(totalPaid)} icon={<CreditCard />} hint={`${paid.length} successful payment${paid.length === 1 ? "" : "s"}`} />
        <StatCard label="XP" value={(student.xp ?? 0).toLocaleString("en-IN")} icon={<UserRound />} hint={`Streak ${student.streak?.current ?? 0} days`} />
        <StatCard
          label="Parents linked"
          value={parents.length}
          icon={<UserRound />}
          hint={parents.length ? parents.map((p) => p.name).join(", ") : "None yet"}
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:mb-6 sm:gap-6 xl:grid-cols-2">
        {/* Purchases */}
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="t-section">Purchases</h2>
            <Link href={`/lms/admin/payments?q=${encodeURIComponent(student.email ?? "")}`} className="text-[13px] font-medium text-primary hover:underline">
              Open in Payments
            </Link>
          </div>
          {payments.length === 0 ? (
            <EmptyState title="No purchases" description="This student has no payment records." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Course</TH>
                  <TH>Date</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Amount</TH>
                </TR>
              </THead>
              <TBody>
                {payments.map((p) => (
                  <TR key={String(p._id)}>
                    <TD>
                      <p className="font-medium">{courseTitle(p.course)}</p>
                      <p className="font-mono text-[11px] text-muted">{p.invoiceNumber ?? p.razorpayOrderId}</p>
                    </TD>
                    <TD className="whitespace-nowrap text-muted">{formatDate((p.paidAt ?? p.createdAt) as Date, { day: "numeric", month: "short", year: "numeric" })}</TD>
                    <TD>
                      <Badge variant={PAYMENT_BADGE[p.status] ?? "neutral"}>{p.status}</Badge>
                    </TD>
                    <TD className="whitespace-nowrap text-right font-medium tabular-nums">{formatPaise(p.amount)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>

        {/* Enrolments */}
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="t-section">Enrolments</h2>
            <Link href={`/lms/admin/enrollments?q=${encodeURIComponent(student.email ?? "")}`} className="text-[13px] font-medium text-primary hover:underline">
              Manage
            </Link>
          </div>
          {enrollments.length === 0 ? (
            <EmptyState title="No enrolments" description="Enrol this student from the Enrolments page." />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {enrollments.map((e) => (
                <li key={String(e._id)} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 font-medium">{courseTitle(e.course)}</p>
                    <div className="flex gap-1.5">
                      <Badge variant={e.status === "ACTIVE" ? "success" : "danger"}>{e.status.toLowerCase().replace("_", " ")}</Badge>
                      <Badge variant="outline">{(e.source ?? "PURCHASE").toLowerCase()}</Badge>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <Progress value={e.progressPercent ?? 0} size="sm" className="flex-1" />
                    <span className="w-9 text-right text-xs tabular-nums text-muted">{e.progressPercent ?? 0}%</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Enrolled {formatDate(e.createdAt as Date)}
                    {e.lastAccessedAt ? ` · Last opened ${formatDate(e.lastAccessedAt as Date)}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <h2 className="t-section mb-3">Performance</h2>
      <StudentPerformanceViewer data={performance} />
    </>
  );
}
