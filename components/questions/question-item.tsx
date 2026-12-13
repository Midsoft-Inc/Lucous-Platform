import type { ReactNode } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import type { QuestionView } from "@/lib/questions";
import { cn, formatDate } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";

const when = (iso: string) => formatDate(iso, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** One question with its answer. `context` shows where it was asked (course, chapter, lesson). */
export function QuestionItem({ q, context, actions, children }: { q: QuestionView; context?: boolean; actions?: ReactNode; children?: ReactNode }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-4">
      <header className="flex items-start gap-3">
        <Avatar name={q.student.name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm">
            <span className="font-semibold">{q.mine ? "You" : q.student.name}</span>
            <span className="text-xs text-muted">{when(q.createdAt)}</span>
          </p>
          {context && (
            <p className="mt-0.5 truncate text-xs text-muted">
              {q.course.title}
              {q.chapter && ` · ${q.chapter.split(" · ")[0]}`} · {q.lesson.title}
            </p>
          )}
          {q.topic && <span className="mt-1.5 inline-block rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">Topic: {q.topic}</span>}
        </div>
        {actions}
      </header>
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{q.text}</p>
      {q.answer ? (
        <div className="mt-3 rounded-xl border border-success/20 bg-success-soft/50 p-3">
          <p className="flex flex-wrap items-center gap-x-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-success">
              <CheckCircle2 className="size-3.5" aria-hidden /> {q.answer.by} answered
            </span>
            <span className="text-muted">{when(q.answer.at)}</span>
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">{q.answer.text}</p>
        </div>
      ) : (
        <p className={cn("mt-3 inline-flex items-center gap-1.5 text-xs text-muted")}>
          <Clock className="size-3.5" aria-hidden /> Waiting for the teacher&rsquo;s answer
        </p>
      )}
      {children}
    </article>
  );
}
