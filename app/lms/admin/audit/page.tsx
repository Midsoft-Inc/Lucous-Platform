import type { Metadata } from "next";
import { FilterBar, Pager } from "@/components/dashboard/filter-bar";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { listAudit } from "@/lib/queries/admin";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };

type SP = Promise<{ q?: string; action?: string; from?: string; to?: string; page?: string }>;

const AREAS = ["auth", "payment", "user", "course", "lesson", "enrollment", "submission", "assignment", "game", "parent", "settings", "otp", "contact"];

export default async function AuditPage({ searchParams }: { searchParams: SP }) {
  await requirePageUser(["ADMIN"]);
  const data = await listAudit(await searchParams);
  return (
    <>
      <PageHeader title="Audit log" description={`${data.total.toLocaleString("en-IN")} events`} />
      <FilterBar
        fields={[
          { name: "q", type: "search", label: "Search", placeholder: "Action, entity ID or IP" },
          { name: "action", type: "select", label: "Area", options: AREAS.map((a) => ({ value: `${a}.`, label: a })) },
          { name: "from", type: "date", label: "From" },
          { name: "to", type: "date", label: "To" },
        ]}
      />
      {data.rows.length === 0 ? (
        <EmptyState title="No events" />
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
          <Table>
            <THead>
              <tr>
                <TH>When</TH>
                <TH>Action</TH>
                <TH>Actor</TH>
                <TH>Entity</TH>
                <TH>Details</TH>
              </tr>
            </THead>
            <TBody>
              {data.rows.map((r) => (
                <TR key={r.id}>
                  <TD className="whitespace-nowrap text-xs text-muted">{formatDate(r.createdAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit" })}</TD>
                  <TD>
                    <Badge variant={r.action.includes("fail") || r.action.includes("invalid") || r.action.includes("error") ? "danger" : "outline"} className="font-mono">
                      {r.action}
                    </Badge>
                  </TD>
                  <TD className="text-sm">
                    {r.actorName}
                    {r.actorRole && <span className="text-xs text-muted"> · {r.actorRole.toLowerCase()}</span>}
                    {r.ip && <p className="font-mono text-xs text-muted">{r.ip}</p>}
                  </TD>
                  <TD className="max-w-[200px] truncate font-mono text-xs text-muted" title={r.entity}>{r.entity}</TD>
                  <TD className="max-w-[320px] truncate font-mono text-xs text-muted" title={r.meta}>{r.meta}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
      <Pager page={data.page} pages={data.pages} />
    </>
  );
}
