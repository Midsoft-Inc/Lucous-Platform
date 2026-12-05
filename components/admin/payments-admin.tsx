"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, RefreshCw, Undo2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AdminPaymentRow } from "@/lib/queries/admin";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate, formatPaise } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";

const STATUS = {
  created: <Badge variant="warning">Created</Badge>,
  paid: <Badge variant="success">Paid</Badge>,
  failed: <Badge variant="danger">Failed</Badge>,
  refunded: <Badge>Refunded</Badge>,
};

export function PaymentsTable({ rows }: { rows: AdminPaymentRow[] }) {
  const router = useRouter();
  const [syncing, setSyncing] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<AdminPaymentRow | null>(null);

  async function sync(p: AdminPaymentRow) {
    setSyncing(p.id);
    try {
      const res = await api<{ before: string; after: string; action: string; razorpayStatuses: string[] }>(`/api/admin/payments/${p.id}/sync`, { method: "POST" });
      toast.success(`Synced: ${res.before} → ${res.after}`, {
        description: `${res.action.replace(/_/g, " ")} · Razorpay: ${res.razorpayStatuses.join(", ") || "no payment attempts"}`,
      });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Sync failed");
    } finally {
      setSyncing(null);
    }
  }

  if (rows.length === 0) return <EmptyState icon={<CreditCard />} title="No payments found" />;

  return (
    <>
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <Table>
          <THead>
            <tr>
              <TH>Date</TH>
              <TH>Buyer</TH>
              <TH>Course</TH>
              <TH>Razorpay IDs</TH>
              <TH>Status</TH>
              <TH className="text-right">Amount</TH>
              <TH className="text-right"><span className="sr-only">Actions</span></TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((p) => (
              <TR key={p.id}>
                <TD className="whitespace-nowrap text-muted">{formatDate(p.createdAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</TD>
                <TD>
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs text-muted">{p.email} · {p.phone}</p>
                </TD>
                <TD className="max-w-[180px] truncate">{p.courseTitle}</TD>
                <TD className="font-mono text-xs">
                  <p>{p.razorpayOrderId}</p>
                  <p className="text-muted">{p.razorpayPaymentId ?? "—"}</p>
                  {p.invoiceNumber && <p className="text-muted">{p.invoiceNumber}</p>}
                </TD>
                <TD>
                  <div className="flex flex-col items-start gap-1">
                    {STATUS[p.status]}
                    {p.status === "paid" && !p.fulfilled && <Badge variant="warning">Not fulfilled</Badge>}
                    {p.method && <span className="text-xs capitalize text-muted">{p.method}</span>}
                    {p.failureReason && <span className="max-w-[180px] truncate text-xs text-danger" title={p.failureReason}>{p.failureReason}</span>}
                  </div>
                </TD>
                <TD className="whitespace-nowrap text-right tabular-nums">
                  {formatPaise(p.amount)}
                  {p.refundAmount != null && <p className="text-xs text-muted">−{formatPaise(p.refundAmount)}</p>}
                </TD>
                <TD className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => void sync(p)} loading={syncing === p.id} title="Check status with Razorpay">
                      <RefreshCw /> Sync
                    </Button>
                    {p.status === "paid" && (
                      <Button variant="ghost" size="sm" onClick={() => setRefunding(p)}>
                        <Undo2 /> Refund
                      </Button>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
      {refunding && <RefundDialog payment={refunding} onClose={() => setRefunding(null)} />}
    </>
  );
}

function RefundDialog({ payment, onClose }: { payment: AdminPaymentRow; onClose: () => void }) {
  const router = useRouter();
  const max = payment.amount / 100;
  const [amount, setAmount] = useState(String(max));
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const value = Number(amount);
  const partial = value > 0 && value < max;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError(null);
            try {
              await api(`/api/admin/payments/${payment.id}/refund`, {
                method: "POST",
                json: { amount: value === max ? undefined : value, reason: reason || undefined },
              });
              toast.success("Refund initiated with Razorpay");
              router.refresh();
              onClose();
            } catch (err) {
              setError(err instanceof ClientApiError ? err.message : "Refund failed");
            } finally {
              setLoading(false);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Refund {payment.name}</DialogTitle>
            <DialogDescription>
              {payment.courseTitle} · paid {formatPaise(payment.amount)}. A full refund removes course access; a partial refund keeps access and flags the enrolment for review.
            </DialogDescription>
          </DialogHeader>
          <Field label="Refund amount (₹)" htmlFor="rf-amount" hint={partial ? "Partial refund" : "Full refund"}>
            <Input id="rf-amount" type="number" min={1} max={max} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Reason" htmlFor="rf-reason">
            <Input id="rf-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Requested within 7 days" maxLength={200} />
          </Field>
          {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="danger" loading={loading} disabled={!(value > 0 && value <= max)}>
              Refund {value > 0 ? formatPaise(Math.round(value * 100)) : ""}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
