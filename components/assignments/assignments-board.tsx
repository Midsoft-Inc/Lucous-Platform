"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarClock, CheckCircle2, ChevronDown, ClipboardList, Hourglass } from "lucide-react";
import type { AssignmentView } from "@/lib/queries/student";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { AssignmentCard } from "./assignment-card";

const TABS = [
  { value: "pending", label: "To do", icon: Hourglass, empty: "Nothing to submit. You're all caught up!" },
  { value: "submitted", label: "Submitted", icon: ClipboardList, empty: "Nothing waiting to be checked." },
  { value: "graded", label: "Checked", icon: CheckCircle2, empty: "No checked work yet." },
] as const;
type Tab = (typeof TABS)[number]["value"];
const PAGE = 20;

export function AssignmentsBoard({ initial }: { initial: AssignmentView[] }) {
  const params = useSearchParams();
  const openParam = params.get("open");
  const opened = openParam ? initial.find((a) => a.id === openParam) : undefined;
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<Tab>(opened?.status ?? "pending");
  const [course, setCourse] = useState<string>("all");
  const [open, setOpen] = useState<string | null>(opened?.id ?? null);
  const [limit, setLimit] = useState(PAGE);

  const courses = useMemo(() => {
    const m = new Map<string, { id: string; title: string; pending: number }>();
    for (const a of items) {
      const c = m.get(a.courseId) ?? { id: a.courseId, title: a.courseTitle, pending: 0 };
      if (a.status === "pending") c.pending++;
      m.set(a.courseId, c);
    }
    return [...m.values()].sort((x, y) => x.title.localeCompare(y.title, undefined, { numeric: true }));
  }, [items]);

  const inCourse = useMemo(() => items.filter((a) => course === "all" || a.courseId === course), [items, course]);
  const counts = { pending: 0, submitted: 0, graded: 0 };
  for (const a of inCourse) counts[a.status]++;

  const list = useMemo(() => {
    const rows = inCourse.filter((a) => a.status === tab);
    if (tab === "graded") rows.sort((x, y) => (y.latest?.gradedAt ?? "").localeCompare(x.latest?.gradedAt ?? ""));
    else rows.sort((x, y) => x.dueDate.localeCompare(y.dueDate));
    return rows;
  }, [inCourse, tab]);

  const update = (next: AssignmentView) => setItems((all) => all.map((a) => (a.id === next.id ? next : a)));
  const current = TABS.find((t) => t.value === tab)!;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-full rounded-xl bg-surface-2 p-1 sm:w-auto" role="tablist" aria-label="Assignment status">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => {
                setTab(t.value);
                setLimit(PAGE);
              }}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none",
                tab === t.value ? "bg-surface text-text shadow-soft" : "text-muted hover:text-text",
              )}
            >
              {t.label}
              <span className="rounded-full bg-text/5 px-1.5 text-xs tabular-nums">{counts[t.value]}</span>
            </button>
          ))}
        </div>
        {courses.length > 1 && (
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Course</span>
            <select
              value={course}
              onChange={(e) => {
                setCourse(e.target.value);
                setLimit(PAGE);
              }}
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 sm:w-72"
            >
              <option value="all">All courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                  {c.pending ? ` (${c.pending} to do)` : ""}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<current.icon />} title={current.empty} />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          {list.slice(0, limit).map((a) => {
            const isOpen = open === a.id;
            return (
              <li key={a.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : a.id)}
                  aria-expanded={isOpen}
                  className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60", isOpen && "bg-surface-2/60")}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg",
                      a.overdue && a.status === "pending" ? "bg-danger-soft text-danger" : "bg-primary-soft text-primary",
                    )}
                  >
                    <CalendarClock className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{a.title}</span>
                    <span className="block truncate text-xs text-muted">
                      {course === "all" && `${a.courseTitle} · `}
                      {a.status === "graded" && a.latest?.marks != null
                        ? `${a.latest.marks}/${a.maxMarks} marks`
                        : `Due ${formatDate(a.dueDate, { day: "numeric", month: "short" })}`}
                    </span>
                  </span>
                  {a.status === "pending" && a.overdue && <Badge variant="danger">Overdue</Badge>}
                  {a.latest?.isLate && a.status !== "pending" && <Badge variant="danger">Late</Badge>}
                  <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", isOpen && "rotate-180")} aria-hidden />
                </button>
                {isOpen && (
                  <div className="border-t border-border bg-surface-2/30 p-3 sm:p-4">
                    <AssignmentCard assignment={a} onChange={update} compact={course !== "all"} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {list.length > limit && (
        <div className="flex justify-center">
          <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE)}>
            Show more ({list.length - limit} left)
          </Button>
        </div>
      )}
    </div>
  );
}
