"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, FileText, MessageSquareText, PenLine, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { GradingRow } from "@/lib/queries/teacher";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState } from "@/components/ui/misc";

const when = (iso: string) => formatDate(iso, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function GradingBoard({ rows, canDelete = false }: { rows: GradingRow[]; canDelete?: boolean }) {
  const router = useRouter();
  const [grading, setGrading] = useState<GradingRow | null>(null);

  async function remove(id: string) {
    try {
      await api(`/api/admin/submissions/${id}`, { method: "DELETE" });
      toast.success("Submission deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete");
      return false;
    }
  }

  if (rows.length === 0) return <EmptyState icon={<FileText />} title="Nothing here" description="No submissions match these filters." />;

  return (
    <>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="min-w-0 flex-1">
              <p className="text-xs uppercase tracking-widest text-muted">{r.courseTitle}</p>
              <p className="mt-1 font-medium">
                {r.assignment.title} <span className="font-normal text-muted">· attempt {r.attempt}</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                {r.student.name} <span className="font-mono text-xs">({r.student.learnerId})</span> · submitted {when(r.submittedAt)}
              </p>
              {r.note && (
                <p className="mt-2 flex gap-2 text-sm">
                  <MessageSquareText className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden /> {r.note}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {r.isLate && <Badge variant="danger">Late</Badge>}
              {r.status === "GRADED" ? (
                <Badge variant="success">
                  {r.marks} / {r.assignment.maxMarks}
                </Badge>
              ) : (
                <Badge variant="warning">Needs grading</Badge>
              )}
              <Button asChild variant="ghost" size="sm">
                <a href={`/api/files/submissions/${r.id}?inline=1`} target="_blank" rel="noopener">
                  <ExternalLink /> View
                </a>
              </Button>
              <Button asChild variant="ghost" size="icon-sm" aria-label="Download submission">
                <a href={`/api/files/submissions/${r.id}`} download>
                  <Download />
                </a>
              </Button>
              <Button size="sm" variant={r.status === "GRADED" ? "secondary" : "primary"} onClick={() => setGrading(r)}>
                <PenLine /> {r.status === "GRADED" ? "Edit grade" : "Grade"}
              </Button>
              {canDelete && (
                <ConfirmButton variant="ghost" size="icon-sm" aria-label="Delete submission" title="Delete this submission?" description="The file will be removed permanently." confirmLabel="Delete" onConfirm={() => remove(r.id)}>
                  <Trash2 />
                </ConfirmButton>
              )}
            </div>
          </li>
        ))}
      </ul>
      {grading && <GradeDialog row={grading} onClose={() => setGrading(null)} />}
    </>
  );
}

function GradeDialog({ row, onClose }: { row: GradingRow; onClose: () => void }) {
  const router = useRouter();
  const [marks, setMarks] = useState(row.marks != null ? String(row.marks) : "");
  const [feedback, setFeedback] = useState(row.feedback);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api(`/api/teacher/submissions/${row.id}/grade`, { method: "PATCH", json: { marks: Number(marks), feedback } });
      toast.success(`Graded ${row.student.name}`);
      router.refresh();
      onClose();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't save the grade");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Grade submission</DialogTitle>
            <DialogDescription>
              {row.student.name} · {row.assignment.title} · due {when(row.assignment.dueDate)}
              {row.isLate ? " · submitted late" : ""}
            </DialogDescription>
          </DialogHeader>
          <Button asChild variant="secondary" size="sm" className="self-start">
            <a href={`/api/files/submissions/${row.id}?inline=1`} target="_blank" rel="noopener">
              <ExternalLink /> Open {row.fileName || "submission"}
            </a>
          </Button>
          <Field label={`Marks (out of ${row.assignment.maxMarks})`} htmlFor="g-marks" required>
            <Input id="g-marks" type="number" min={0} max={row.assignment.maxMarks} step="0.5" value={marks} onChange={(e) => setMarks(e.target.value)} required autoFocus />
          </Field>
          <Field label="Feedback" htmlFor="g-feedback">
            <Textarea id="g-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What went well, and what to work on next…" />
          </Field>
          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={marks === ""}>
              Save grade
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
