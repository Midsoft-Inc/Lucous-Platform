"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, RotateCcw, Trash2, UserMinus } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AdminEnrollmentRow } from "@/lib/queries/admin";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";

const STATUS = {
  ACTIVE: <Badge variant="success">Active</Badge>,
  REVOKED: <Badge variant="danger">Revoked</Badge>,
  REFUND_FLAGGED: <Badge variant="warning">Refund flagged</Badge>,
};

export function EnrollmentsTable({ rows }: { rows: AdminEnrollmentRow[] }) {
  const router = useRouter();
  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Something went wrong");
      return false;
    }
  };
  if (rows.length === 0) return <EmptyState icon={<GraduationCap />} title="No enrolments found" />;
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <Table>
        <THead>
          <tr>
            <TH>Student</TH>
            <TH>Course</TH>
            <TH>Status</TH>
            <TH>Progress</TH>
            <TH>Enrolled</TH>
            <TH className="text-right"><span className="sr-only">Actions</span></TH>
          </tr>
        </THead>
        <TBody>
          {rows.map((r) => (
            <TR key={r.id}>
              <TD>
                <p className="font-medium">{r.student.name}</p>
                <p className="text-xs text-muted">{r.student.email} · <span className="font-mono">{r.student.learnerId}</span></p>
              </TD>
              <TD>{r.course.title}</TD>
              <TD>
                <div className="flex flex-wrap gap-1">
                  {STATUS[r.status]}
                  <Badge variant="outline">{r.source.toLowerCase()}</Badge>
                </div>
              </TD>
              <TD>
                <div className="flex w-28 items-center gap-2">
                  <Progress value={r.progressPercent} size="sm" />
                  <span className="text-xs tabular-nums text-muted">{r.progressPercent}%</span>
                </div>
              </TD>
              <TD className="whitespace-nowrap text-muted">{formatDate(r.createdAt)}</TD>
              <TD className="text-right">
                <div className="flex justify-end gap-1">
                  {r.status === "ACTIVE" ? (
                    <ConfirmButton
                      variant="ghost"
                      size="sm"
                      title={`Unenrol ${r.student.name}?`}
                      description={`They'll lose access to ${r.course.title}. Progress is kept if you re-enrol them later.`}
                      confirmLabel="Unenrol"
                      onConfirm={() => act(() => api(`/api/admin/enrollments/${r.id}`, { method: "PATCH", json: { status: "REVOKED" } }), "Unenrolled")}
                    >
                      <UserMinus /> Unenrol
                    </ConfirmButton>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => void act(() => api(`/api/admin/enrollments/${r.id}`, { method: "PATCH", json: { status: "ACTIVE" } }), "Access restored")}>
                      <RotateCcw /> Reactivate
                    </Button>
                  )}
                  <ConfirmButton
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete enrolment"
                    title="Delete this enrolment record?"
                    confirmLabel="Delete"
                    onConfirm={() => act(() => api(`/api/admin/enrollments/${r.id}`, { method: "DELETE" }), "Enrolment deleted")}
                  >
                    <Trash2 />
                  </ConfirmButton>
                </div>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  );
}

export function ManualEnrollDialog({ courses }: { courses: { value: string; label: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [student, setStudent] = useState("");
  const [courseId, setCourseId] = useState(courses[0]?.value ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><GraduationCap /> Enrol a student</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError(null);
            try {
              await api("/api/admin/enrollments", { method: "POST", json: { student, courseId } });
              toast.success("Student enrolled");
              setOpen(false);
              setStudent("");
              router.refresh();
            } catch (err) {
              setError(err instanceof ClientApiError ? err.message : "Couldn't enrol");
            } finally {
              setLoading(false);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Manual enrolment</DialogTitle>
            <DialogDescription>Grant course access without payment (scholarships, offline payments, support cases).</DialogDescription>
          </DialogHeader>
          <Field label="Student email or Learner ID" htmlFor="me-student" required error={error ?? undefined}>
            <Input id="me-student" value={student} onChange={(e) => setStudent(e.target.value)} required autoFocus />
          </Field>
          <Field label="Course" htmlFor="me-course">
            <Select id="me-course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              {courses.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>
          </Field>
          <DialogFooter>
            <Button type="submit" loading={loading} disabled={!student || !courseId}>Enrol</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
