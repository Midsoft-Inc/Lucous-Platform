"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarClock, ChevronDown, Download, ExternalLink, FileText, History, MessageSquareText } from "lucide-react";
import type { AssignmentView } from "@/lib/queries/student";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { SubmissionUploader } from "./submission-uploader";

/** Saves the worksheet as a Markdown file, built in the browser so it always works. */
function downloadMarkdown(a: AssignmentView) {
  const text = `# ${a.title}

${a.courseTitle} · Due ${formatDate(a.dueDate, { day: "numeric", month: "short", year: "numeric" })} · Max marks ${a.maxMarks}

${a.instructions}
`;
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${
    a.title
      .replace(/[^\w\s-]+/g, "")
      .trim()
      .replace(/\s+/g, "-") || "worksheet"
  }.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const dateTime = (iso: string) => formatDate(iso, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

function dueLabel(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const days = Math.round(diff / 86_400_000);
  if (diff < 0) return days === 0 ? "Due earlier today" : `Due ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`;
  if (diff < 86_400_000) return `Due in ${Math.max(1, Math.round(diff / 3_600_000))}h`;
  return `Due in ${days} day${days === 1 ? "" : "s"}`;
}

type Props = {
  assignment: AssignmentView;
  onChange: (a: AssignmentView) => void;
  /** Hide the course link when shown inside the course player. */
  compact?: boolean;
};

export function AssignmentCard({ assignment: a, onChange, compact }: Props) {
  const [showHistory, setShowHistory] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const graded = a.status === "graded";

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {!compact && <p className="text-xs uppercase tracking-widest text-muted">{a.courseTitle}</p>}
          <h3 className="mt-1 text-base font-semibold leading-snug">{a.title}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {a.status === "pending" && (a.overdue ? <Badge variant="danger">Overdue</Badge> : <Badge variant="warning">Pending</Badge>)}
          {a.status === "submitted" && <Badge variant="accent">Submitted</Badge>}
          {graded && <Badge variant="success">Graded</Badge>}
          {a.latest?.isLate && <Badge variant="danger">Late</Badge>}
        </div>
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm sm:mt-4">
        <div className="flex items-center gap-1.5">
          <CalendarClock className="size-4 text-muted" aria-hidden />
          <dt className="sr-only">Due</dt>
          <dd>
            {dateTime(a.dueDate)} <span className="text-muted">· {dueLabel(a.dueDate)}</span>
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="text-muted">Max marks</dt>
          <dd className="font-medium tabular-nums">{a.maxMarks}</dd>
        </div>
      </dl>

      {a.instructions && (
        <div className="mt-4 rounded-xl border border-border bg-surface-2/40 p-4 sm:p-5">
          <div className={cn("relative", !showAll && "max-h-72 overflow-hidden sm:max-h-none")}>
            <Markdown source={a.instructions} />
            {!showAll && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent sm:hidden" aria-hidden />}
          </div>
          {a.instructions.length > 400 && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 text-[13px] font-medium text-primary sm:hidden">
              {showAll ? "Show less" : "Read the full worksheet"}
            </button>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 sm:mt-5">
        {a.instructions && (
          <Button variant="secondary" size="sm" onClick={() => downloadMarkdown(a)}>
            <Download /> Download worksheet
          </Button>
        )}
        {a.hasPdf && (
          <>
            <Button asChild variant="secondary" size="sm">
              <a href={`/api/files/assignments/${a.id}`} download>
                <FileText /> PDF
              </a>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href={`/api/files/assignments/${a.id}?inline=1`} target="_blank" rel="noopener">
                <ExternalLink /> Open
              </a>
            </Button>
          </>
        )}
        {!compact && a.lessonId && (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/lms/student/learn/${a.courseId}?lesson=${a.lessonId}`}>Go to lesson</Link>
          </Button>
        )}
      </div>

      {graded && a.latest && (
        <div className="mt-5 rounded-2xl bg-success-soft/60 p-4">
          <p className="text-sm text-muted">Your marks</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {a.latest.marks ?? "—"}
            <span className="text-xl text-muted"> / {a.maxMarks}</span>
          </p>
          {a.latest.feedback && (
            <p className="mt-3 flex gap-2 text-sm leading-relaxed">
              <MessageSquareText className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <span className="whitespace-pre-line">{a.latest.feedback}</span>
            </p>
          )}
        </div>
      )}

      {a.latest && !graded && (
        <p className="mt-5 flex items-center gap-2 text-sm text-muted">
          <FileText className="size-4" aria-hidden />
          Submitted {dateTime(a.latest.submittedAt)} — waiting for your teacher to grade it.
        </p>
      )}

      {!graded && (
        <div className="mt-5">
          <SubmissionUploader assignmentId={a.id} resubmit={Boolean(a.latest)} onUploaded={onChange} />
        </div>
      )}

      {a.history.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <button type="button" onClick={() => setShowHistory((s) => !s)} className="inline-flex items-center gap-2 text-sm text-muted hover:text-text" aria-expanded={showHistory}>
            <History className="size-4" aria-hidden /> Submission history ({a.history.length})
            <ChevronDown className={cn("size-4 transition-transform", showHistory && "rotate-180")} aria-hidden />
          </button>
          {showHistory && (
            <ol className="mt-3 flex flex-col gap-2">
              {a.history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-surface-2/70 px-3 py-2 text-sm">
                  <span className="font-medium">Attempt {h.attempt}</span>
                  <span className="text-muted">{dateTime(h.submittedAt)}</span>
                  {h.isLate && <Badge variant="danger">Late</Badge>}
                  {h.status === "GRADED" && (
                    <Badge variant="success">
                      {h.marks ?? "—"} / {a.maxMarks}
                    </Badge>
                  )}
                  <a href={`/api/files/submissions/${h.id}?inline=1`} target="_blank" rel="noopener" className="ml-auto text-primary hover:underline">
                    View file
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </article>
  );
}
