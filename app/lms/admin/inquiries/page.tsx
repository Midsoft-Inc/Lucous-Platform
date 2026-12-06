import type { Metadata } from "next";
import { Inbox, MailCheck, MailOpen, Archive } from "lucide-react";
import { InquiriesTable } from "@/components/admin/inquiries-admin";
import { FilterBar, Pager } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { listInquiries } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Inquiries" };

type SP = Promise<{ q?: string; kind?: string; status?: string; from?: string; to?: string; page?: string }>;

export default async function AdminInquiriesPage({ searchParams }: { searchParams: SP }) {
  await requirePageUser(["ADMIN"]);
  const data = await listInquiries(await searchParams);
  const n = (k: "new" | "contacted" | "closed") => data.counts[k] ?? 0;

  return (
    <>
      <PageHeader title="Inquiries" description="Responses from the school demo, partnership and contact forms on the website." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="New" value={n("new")} icon={<Inbox />} hint="Waiting for a reply" />
        <StatCard label="Contacted" value={n("contacted")} icon={<MailOpen />} />
        <StatCard label="Closed" value={n("closed")} icon={<Archive />} />
        <StatCard label="All responses" value={n("new") + n("contacted") + n("closed")} icon={<MailCheck />} />
      </div>
      <FilterBar
        fields={[
          { name: "q", type: "search", label: "Search", placeholder: "Name, email, phone, school or city" },
          {
            name: "kind",
            type: "select",
            label: "Form",
            options: [
              { value: "demo", label: "School demo" },
              { value: "partner", label: "Partnership" },
              { value: "contact", label: "Contact" },
            ],
          },
          {
            name: "status",
            type: "select",
            label: "Status",
            options: [
              { value: "new", label: "New" },
              { value: "contacted", label: "Contacted" },
              { value: "closed", label: "Closed" },
            ],
          },
          { name: "from", type: "date", label: "From" },
          { name: "to", type: "date", label: "To" },
        ]}
      />
      <InquiriesTable rows={data.rows} />
      <Pager page={data.page} pages={data.pages} />
    </>
  );
}
