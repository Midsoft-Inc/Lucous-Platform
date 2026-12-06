"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Inbox, Mail, Phone, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AdminInquiryRow } from "@/lib/queries/admin";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";

const KIND = {
  demo: <Badge variant="primary">School demo</Badge>,
  partner: <Badge variant="accent">Partnership</Badge>,
  contact: <Badge variant="outline">Contact</Badge>,
};

const STATUS = {
  new: <Badge variant="warning">New</Badge>,
  contacted: <Badge variant="success">Contacted</Badge>,
  closed: <Badge>Closed</Badge>,
};

const when = (iso: string) => formatDate(iso, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export function InquiriesTable({ rows }: { rows: AdminInquiryRow[] }) {
  const [open, setOpen] = useState<AdminInquiryRow | null>(null);

  if (rows.length === 0) return <EmptyState icon={<Inbox />} title="No responses yet" description="Form responses from the website will appear here." />;

  return (
    <>
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
        <Table>
          <THead>
            <tr>
              <TH>Received</TH>
              <TH>Form</TH>
              <TH>From</TH>
              <TH>Organisation</TH>
              <TH>Status</TH>
              <TH className="text-right">
                <span className="sr-only">Actions</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((r) => (
              <TR key={r.id} className="cursor-pointer" onClick={() => setOpen(r)}>
                <TD className="whitespace-nowrap text-muted">{when(r.createdAt)}</TD>
                <TD>{KIND[r.kind]}</TD>
                <TD>
                  <p className="font-medium">{r.name}</p>
                  <p className="text-xs text-muted">
                    {r.email}
                    {r.phone && ` · ${r.phone}`}
                  </p>
                </TD>
                <TD className="max-w-[220px]">
                  <p className="truncate">{r.organisation || "—"}</p>
                  {r.city && <p className="truncate text-xs text-muted">{r.city}</p>}
                </TD>
                <TD>{STATUS[r.status]}</TD>
                <TD className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(r);
                    }}
                  >
                    <Eye /> View
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
      {open && <InquiryDialog key={open.id} row={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function InquiryDialog({ row, onClose }: { row: AdminInquiryRow; onClose: () => void }) {
  const router = useRouter();
  const [status, setStatus] = useState(row.status);
  const [note, setNote] = useState(row.adminNote);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const details: [string, string][] = [
    ["Organisation", row.organisation],
    ["Role", row.role],
    ["Partnership type", row.partnerType],
    ["School size", row.size],
    ["City", row.city],
  ].filter((d): d is [string, string] => Boolean(d[1]));

  async function save() {
    setSaving(true);
    try {
      await api(`/api/admin/inquiries/${row.id}`, { method: "PATCH", json: { status, adminNote: note } });
      toast.success("Response updated");
      router.refresh();
      onClose();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await api(`/api/admin/inquiries/${row.id}`, { method: "DELETE" });
      toast.success("Response deleted");
      router.refresh();
      onClose();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete");
      setDeleting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {row.name} {KIND[row.kind]}
          </DialogTitle>
          <DialogDescription>Received {when(row.createdAt)}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <a href={`mailto:${row.email}`}>
              <Mail /> {row.email}
            </a>
          </Button>
          {row.phone && (
            <Button asChild variant="secondary" size="sm">
              <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}>
                <Phone /> {row.phone}
              </a>
            </Button>
          )}
        </div>

        {details.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-border bg-surface-2/50 p-3 text-sm">
            {details.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {row.message && <p className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border p-3 text-sm leading-relaxed">{row.message}</p>}

        <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
          <Field label="Status" htmlFor="iq-status">
            <Select id="iq-status" value={status} onChange={(e) => setStatus(e.target.value as AdminInquiryRow["status"])}>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="closed">Closed</option>
            </Select>
          </Field>
          <Field label="Internal note" htmlFor="iq-note">
            <Textarea id="iq-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={2000} className="min-h-[72px]" placeholder="e.g. Demo fixed for Monday 11 am" />
          </Field>
        </div>

        <DialogFooter className="sm:justify-between">
          {confirmDelete ? (
            <Button type="button" variant="danger" onClick={() => void remove()} loading={deleting}>
              <Trash2 /> Confirm delete
            </Button>
          ) : (
            <Button type="button" variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Delete
            </Button>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void save()} loading={saving}>
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
