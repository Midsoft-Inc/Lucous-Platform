"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { EventClickArg, EventInput, EventSourceFuncArg } from "@fullcalendar/core";
import { CalendarClock, ExternalLink, MapPin } from "lucide-react";
import type { CalendarItem } from "@/lib/queries/calendar";
import { api } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const COLORS = {
  event: { bg: "rgb(var(--accent-soft))", fg: "rgb(var(--accent))" },
  pending: { bg: "rgb(var(--primary-soft))", fg: "rgb(var(--primary))" },
  submitted: { bg: "rgb(var(--accent-soft))", fg: "rgb(var(--accent))" },
  graded: { bg: "rgb(var(--success-soft))", fg: "rgb(var(--success))" },
  neutral: { bg: "rgb(var(--surface-2))", fg: "rgb(var(--text))" },
};

function colorFor(item: CalendarItem) {
  if (item.kind === "event") return COLORS.event;
  return item.status ? COLORS[item.status] : COLORS.neutral;
}

const STATUS_BADGE = {
  pending: { label: "Pending", variant: "warning" },
  submitted: { label: "Submitted", variant: "accent" },
  graded: { label: "Graded", variant: "success" },
} as const;

type Props = {
  /** API returning { items: CalendarItem[] } for ?start&end. */
  endpoint: string;
  /** Where assignment links should point (students: their assignments page). */
  assignmentHref?: (item: CalendarItem) => string | null;
};

export function LearningCalendar({ endpoint, assignmentHref }: Props) {
  const [selected, setSelected] = useState<CalendarItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setCompact(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const fetchEvents = useCallback(
    async (info: EventSourceFuncArg): Promise<EventInput[]> => {
      setError(null);
      try {
        const sep = endpoint.includes("?") ? "&" : "?";
        const { items } = await api<{ items: CalendarItem[] }>(
          `${endpoint}${sep}start=${encodeURIComponent(info.start.toISOString())}&end=${encodeURIComponent(info.end.toISOString())}`,
        );
        return items.map((item) => {
          const c = colorFor(item);
          return {
            id: item.id,
            title: item.title,
            start: item.start,
            end: item.end ?? undefined,
            allDay: item.allDay,
            backgroundColor: c.bg,
            borderColor: c.bg,
            textColor: c.fg,
            extendedProps: { item },
          };
        });
      } catch (err) {
        setError((err as Error).message);
        return [];
      }
    },
    [endpoint],
  );

  const onClick = (arg: EventClickArg) => {
    arg.jsEvent.preventDefault();
    setSelected(arg.event.extendedProps.item as CalendarItem);
  };

  const link = selected && assignmentHref ? assignmentHref(selected) : null;
  const meetingUrl = selected?.meetingUrl && /^https?:\/\//i.test(selected.meetingUrl) ? selected.meetingUrl : null;

  return (
    <div className="lucous-calendar rounded-2xl border border-border bg-surface p-3 shadow-soft sm:p-5">
      {error && (
        <p role="alert" className="mb-3 rounded-xl bg-danger-soft px-4 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView={compact ? "timeGridDay" : "dayGridMonth"}
        key={compact ? "compact" : "full"}
        headerToolbar={{
          left: compact ? "prev,next" : "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay",
        }}
        buttonText={{ today: "Today", month: "Month", week: "Week", day: "Day" }}
        events={fetchEvents}
        eventClick={onClick}
        height="auto"
        dayMaxEvents={3}
        nowIndicator
        firstDay={1}
        locale="en-IN"
        eventTimeFormat={{ hour: "numeric", minute: "2-digit", meridiem: "short" }}
        slotMinTime="06:00:00"
        slotMaxTime="23:00:00"
      />

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted" aria-label="Legend">
        {[
          ["Class / event", COLORS.event],
          ["Assignment due", COLORS.pending],
          ["Submitted", COLORS.submitted],
          ["Graded", COLORS.graded],
        ].map(([label, c]) => (
          <span key={label as string} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: (c as { fg: string }).fg }} aria-hidden /> {label as string}
          </span>
        ))}
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={selected.kind === "event" ? "accent" : "primary"}>
                    {selected.kind === "event"
                      ? (selected.eventType ?? "Event").toLowerCase().replace(/^./, (c) => c.toUpperCase())
                      : selected.kind === "test"
                        ? selected.quizKind === "exam"
                          ? "Test / Exam"
                          : "Quiz"
                        : "Assignment"}
                  </Badge>
                  {selected.status && <Badge variant={STATUS_BADGE[selected.status].variant}>{STATUS_BADGE[selected.status].label}</Badge>}
                </div>
                <DialogTitle className="pt-2">{selected.title.replace(/^(Due|Test|Quiz): /, "")}</DialogTitle>
                <DialogDescription>{selected.courseTitle}</DialogDescription>
              </DialogHeader>
              <ul className="flex flex-col gap-2 text-sm">
                <li className="flex items-center gap-2">
                  <CalendarClock className="size-4 text-muted" aria-hidden />
                  {selected.kind !== "event" ? "Due " : ""}
                  {formatDate(selected.start, { weekday: "short", day: "numeric", month: "short", hour: selected.allDay ? undefined : "numeric", minute: selected.allDay ? undefined : "2-digit" })}
                  {selected.end && !selected.allDay && ` – ${formatDate(selected.end, { hour: "numeric", minute: "2-digit" })}`}
                </li>
                {selected.location && (
                  <li className="flex items-center gap-2">
                    <MapPin className="size-4 text-muted" aria-hidden /> {selected.location}
                  </li>
                )}
                {selected.maxMarks != null && <li className="text-muted">Max marks: {selected.maxMarks}</li>}
              </ul>
              {selected.description && <p className="whitespace-pre-line text-sm leading-relaxed text-text/80">{selected.description}</p>}
              <div className="flex flex-wrap gap-2">
                {meetingUrl && (
                  <Button asChild size="sm">
                    <a href={meetingUrl} target="_blank" rel="noopener noreferrer">
                      Join class <ExternalLink />
                    </a>
                  </Button>
                )}
                {link && (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={link}>Open assignment</Link>
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
