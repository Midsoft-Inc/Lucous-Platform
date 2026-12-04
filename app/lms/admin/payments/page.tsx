import type { Metadata } from "next";
import { PaymentsTable } from "@/components/admin/payments-admin";
import { FilterBar, Pager } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { listCourseOptions, listPayments } from "@/lib/queries/admin";
import { isLiveMode } from "@/lib/razorpay";
import { formatPaise } from "@/lib/utils";

export const metadata: Metadata = { title: "Payments" };

type SP = Promise<{ q?: string; status?: string; course?: string; from?: string; to?: string; page?: string }>;

function safeLiveMode() {
  try {
    return isLiveMode();
  } catch {
    return false;
  }
}

export default async function AdminPaymentsPage({ searchParams }: { searchParams: SP }) {
  await requirePageUser(["ADMIN"]);
  const [data, courses] = await Promise.all([listPayments(await searchParams), listCourseOptions()]);
  const live = safeLiveMode();
  const sum = (k: string) => data.summary[k] ?? { amount: 0, count: 0 };

  return (
    <>
      <PageHeader
        title="Payments"
        description={
          <>
            Razorpay is in <strong className={live ? "text-success" : "text-warning"}>{live ? "live" : "test"} mode</strong>. Use Sync to reconcile stuck orders.
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Paid" value={formatPaise(sum("paid").amount)} hint={`${sum("paid").count} payments (filtered)`} />
        <StatCard label="Refunded" value={formatPaise(sum("refunded").amount)} hint={`${sum("refunded").count} payments`} />
        <StatCard label="Created (unpaid)" value={sum("created").count} />
        <StatCard label="Failed" value={sum("failed").count} />
      </div>
      <FilterBar
        fields={[
          { name: "q", type: "search", label: "Search", placeholder: "Email, name, phone, order/payment ID or invoice" },
          {
            name: "status",
            type: "select",
            label: "Status",
            options: [
              { value: "paid", label: "Paid" },
              { value: "created", label: "Created" },
              { value: "failed", label: "Failed" },
              { value: "refunded", label: "Refunded" },
            ],
          },
          { name: "course", type: "select", label: "Course", options: courses },
          { name: "from", type: "date", label: "From" },
          { name: "to", type: "date", label: "To" },
        ]}
      />
      <PaymentsTable rows={data.rows} />
      <Pager page={data.page} pages={data.pages} />
    </>
  );
}
