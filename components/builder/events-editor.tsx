"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, MapPin, Pencil, Trash2, Video } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { BuilderData } from "@/lib/queries/teacher";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState } from "@/components/ui/misc";
import { toLocalInput } from "@/components/ui/tag-input";

type Event = BuilderData["events"][number];

export function EventsEditor({ courseId, events }: { courseId: string; events: Event[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Event | "new" | null>(null);
  const upcoming = events.filter((e) => new Date(e.end ?? e.start) >= new Date());
  const past = events.filter((e) => new Date(e.end ?? e.start) < new Date());

  async function remove(id: string) {
    try {
      await api(`/api/teacher/events/${id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete");
      return false;
    }
  }

  const row = (e: Event) => (
    <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4 shadow-soft">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent">{e.type.charAt(0) + e.type.slice(1).toLowerCase()}</Badge>
          <p className="font-medium">{e.title}</p>
        </div>
        <p className="mt-1 text-sm text-muted">
          {formatDate(e.start, { weekday: "short", day: "numeric", month: "short", ...(e.allDay ? {} : { hour: "numeric", minute: "2-digit" }) })}
          {e.end && !e.allDay && ` – ${formatDate(e.end, { hour: "numeric", minute: "2-digit" })}`}
        </p>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
          {e.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3" /> {e.location}</span>}
          {e.meetingUrl && <span className="inline-flex items-center gap-1"><Video className="size-3" /> Online</span>}
        </div>
      </div>
      <Button variant="ghost" size="icon-sm" onClick={() => setEditing(e)} aria-label={`Edit ${e.title}`}>
        <Pencil />
      </Button>
      <ConfirmButton variant="ghost" size="icon-sm" aria-label={`Delete ${e.title}`} title={`Delete “${e.title}”?`} confirmLabel="Delete event" onConfirm={() => remove(e.id)}>
        <Trash2 />
      </ConfirmButton>
    </li>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Events appear on enrolled students&rsquo; and parents&rsquo; calendars. Assignment due dates are added automatically.</p>
        <Button onClick={() => setEditing("new")}>
          <CalendarPlus /> New event
        </Button>
      </div>
      {events.length === 0 ? (
        <EmptyState icon={<CalendarPlus />} title="No events yet" description="Schedule live classes, doubt sessions or exams." />
      ) : (
        <>
          {upcoming.length > 0 && <ul className="flex flex-col gap-3">{upcoming.map(row)}</ul>}
          {past.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm text-muted">Past events ({past.length})</summary>
              <ul className="mt-3 flex flex-col gap-3 opacity-80">{past.map(row)}</ul>
            </details>
          )}
        </>
      )}
      {editing && <EventDialog courseId={courseId} event={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function EventDialog({ courseId, event, onClose }: { courseId: string; event: Event | null; onClose: () => void }) {
  const router = useRouter();
  const defaultStart = new Date(Date.now() + 86_400_000);
  defaultStart.setHours(17, 0, 0, 0);
  const [form, setForm] = useState({
    title: event?.title ?? "",
    description: event?.description ?? "",
    type: event?.type ?? "CLASS",
    start: toLocalInput(event?.start ?? defaultStart.toISOString()),
    end: toLocalInput(event?.end ?? new Date(defaultStart.getTime() + 3_600_000).toISOString()),
    allDay: event?.allDay ?? false,
    location: event?.location ?? "",
    meetingUrl: event?.meetingUrl ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const json = {
      ...form,
      start: new Date(form.start).toISOString(),
      end: form.end ? new Date(form.end).toISOString() : null,
    };
    try {
      await api(event ? `/api/teacher/events/${event.id}` : `/api/teacher/courses/${courseId}/events`, { method: event ? "PATCH" : "POST", json });
      toast.success(event ? "Event updated" : "Event created");
      router.refresh();
      onClose();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't save the event");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{event ? "Edit event" : "New event"}</DialogTitle>
          </DialogHeader>
          <Field label="Title" htmlFor="ev-title" required>
            <Input id="ev-title" value={form.title} onChange={(e) => set("title", e.target.value)} required autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="ev-type">
              <Select id="ev-type" value={form.type} onChange={(e) => set("type", e.target.value)}>
                <option value="CLASS">Live class</option>
                <option value="EVENT">Event</option>
                <option value="DEADLINE">Deadline</option>
                <option value="EXAM">Exam</option>
              </Select>
            </Field>
            <label htmlFor="ev-allday" className="flex items-center gap-3 text-sm sm:pt-7">
              <Checkbox id="ev-allday" checked={form.allDay} onCheckedChange={(v) => set("allDay", v === true)} /> All day
            </label>
            <Field label="Starts" htmlFor="ev-start" required>
              <Input id="ev-start" type="datetime-local" value={form.start} onChange={(e) => set("start", e.target.value)} required />
            </Field>
            <Field label="Ends" htmlFor="ev-end">
              <Input id="ev-end" type="datetime-local" value={form.end} onChange={(e) => set("end", e.target.value)} />
            </Field>
            <Field label="Location" htmlFor="ev-loc">
              <Input id="ev-loc" value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="Online / Room 4" />
            </Field>
            <Field label="Meeting link" htmlFor="ev-url">
              <Input id="ev-url" type="url" value={form.meetingUrl} onChange={(e) => set("meetingUrl", e.target.value)} placeholder="https://meet…" />
            </Field>
          </div>
          <Field label="Description" htmlFor="ev-desc">
            <Textarea id="ev-desc" value={form.description} onChange={(e) => set("description", e.target.value)} className="min-h-[80px]" />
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
            <Button type="submit" loading={saving}>
              Save event
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
