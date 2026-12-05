"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Pencil, Pin, PinOff, StickyNote, Trash2, X } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { formatVideoTime, NOTE_STYLES, type NoteView } from "@/lib/notes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { PlayerControl } from "./youtube-player";

const COLORS = ["violet", "yellow", "green", "blue", "pink"] as const;
const DOT: Record<string, string> = { violet: "bg-[#F97316]", yellow: "bg-[#EAB308]", green: "bg-[#22C55E]", blue: "bg-[#0EA5E9]", pink: "bg-[#EC4899]" };

type Props = {
  courseId: string;
  lessonId: string;
  lessonTitles: Record<string, string>;
  isVideo: boolean;
  control: React.MutableRefObject<PlayerControl | null>;
  onClose: () => void;
  onCountChange?: (count: number) => void;
  onOpenLesson: (lessonId: string) => void;
};

/** Sticky-notes panel: private notes per lesson, optionally pinned to a video timestamp. */
export function NotesPanel({ courseId, lessonId, lessonTitles, isVideo, control, onClose, onCountChange, onOpenLesson }: Props) {
  const [scope, setScope] = useState<"lesson" | "course">("lesson");
  const [notes, setNotes] = useState<NoteView[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [color, setColor] = useState<(typeof COLORS)[number]>("yellow");
  const [stamp, setStamp] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const countRef = useRef(onCountChange);
  countRef.current = onCountChange;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = scope === "lesson" ? `courseId=${courseId}&lessonId=${lessonId}` : `courseId=${courseId}`;
      const data = await api<{ notes: NoteView[] }>(`/api/student/notes?${q}`);
      setNotes(data.notes);
      if (scope === "lesson") countRef.current?.(data.notes.length);
    } catch {
      toast.error("Couldn't load your notes");
    } finally {
      setLoading(false);
    }
  }, [courseId, lessonId, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  async function add() {
    if (!text.trim()) return;
    setSaving(true);
    try {
      const videoTime = isVideo && stamp && control.current ? Math.floor(control.current.getTime()) : null;
      const data = await api<{ note: NoteView }>("/api/student/notes", { method: "POST", json: { lessonId, text, color, videoTime } });
      setText("");
      if (scope === "lesson" || data.note.lessonId === lessonId) {
        const next = [data.note, ...notes];
        setNotes(next);
        if (scope === "lesson") onCountChange?.(next.length);
      }
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save the note");
    } finally {
      setSaving(false);
    }
  }

  async function patch(id: string, body: Partial<Pick<NoteView, "text" | "color" | "pinned">>) {
    const prev = notes;
    setNotes((ns) => ns.map((n) => (n.id === id ? { ...n, ...body } : n)));
    try {
      await api(`/api/student/notes/${id}`, { method: "PATCH", json: body });
    } catch {
      setNotes(prev);
      toast.error("Couldn't update the note");
    }
  }

  async function remove(id: string) {
    const prev = notes;
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    if (scope === "lesson") onCountChange?.(next.length);
    try {
      await api(`/api/student/notes/${id}`, { method: "DELETE" });
    } catch {
      setNotes(prev);
      toast.error("Couldn't delete the note");
    }
  }

  const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.videoTime ?? 1e9) - (b.videoTime ?? 1e9) || b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="flex items-center gap-2 font-semibold">
          <StickyNote className="size-4 text-primary" aria-hidden /> Sticky notes
        </p>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close notes">
          <X />
        </Button>
      </div>

      <div className="border-b border-border p-4">
        <Textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void add();
            }
          }}
          placeholder="Write a note… (Ctrl + Enter to save)"
          className="min-h-[90px] text-sm"
          maxLength={5000}
          aria-label="New note"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5" role="radiogroup" aria-label="Note colour">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={c}
                onClick={() => setColor(c)}
                className={cn("size-5 rounded-full ring-offset-2 ring-offset-surface", DOT[c], color === c && "ring-2 ring-primary")}
              />
            ))}
          </div>
          {isVideo && (
            <button
              type="button"
              onClick={() => setStamp((v) => !v)}
              aria-pressed={stamp}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium",
                stamp ? "border-primary bg-primary-soft text-primary" : "border-border text-muted",
              )}
            >
              <Clock className="size-3" aria-hidden /> Timestamp
            </button>
          )}
          <Button size="sm" className="ml-auto" onClick={() => void add()} loading={saving} disabled={!text.trim()}>
            Add note
          </Button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-border p-2" role="tablist" aria-label="Notes scope">
        {(["lesson", "course"] as const).map((sc) => (
          <button
            key={sc}
            role="tab"
            aria-selected={scope === sc}
            onClick={() => setScope(sc)}
            className={cn("flex-1 rounded-full px-3 py-1.5 text-xs font-semibold", scope === sc ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2")}
          >
            {sc === "lesson" ? "This lesson" : "Whole course"}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
        {loading ? (
          <p className="text-center text-sm text-muted">Loading…</p>
        ) : sorted.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted">
            <StickyNote className="mx-auto mb-2 size-8 text-primary/40" aria-hidden />
            No notes yet. Jot down key ideas as you learn.
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {sorted.map((n) => (
              <li key={n.id} className={cn("group rounded-xl border p-3 text-sm shadow-soft", NOTE_STYLES[n.color] ?? NOTE_STYLES.violet)}>
                <div className="mb-1.5 flex items-center gap-2 text-xs opacity-80">
                  {scope === "course" && (
                    <button type="button" className="min-w-0 truncate font-semibold hover:underline" onClick={() => onOpenLesson(n.lessonId)}>
                      {lessonTitles[n.lessonId] ?? "Lesson"}
                    </button>
                  )}
                  {n.videoTime != null && (
                    <button
                      type="button"
                      onClick={() => (n.lessonId === lessonId ? control.current?.seekTo(n.videoTime!) : onOpenLesson(n.lessonId))}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 font-mono font-semibold hover:bg-black/20 dark:bg-white/10"
                      aria-label={`Jump to ${formatVideoTime(n.videoTime)}`}
                    >
                      <Clock className="size-3" aria-hidden /> {formatVideoTime(n.videoTime)}
                    </button>
                  )}
                  <span className="ml-auto flex gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
                    <button type="button" className="rounded p-1 hover:bg-black/10" onClick={() => void patch(n.id, { pinned: !n.pinned })} aria-label={n.pinned ? "Unpin" : "Pin"}>
                      {n.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                    </button>
                    <button type="button" className="rounded p-1 hover:bg-black/10" onClick={() => setEditing({ id: n.id, text: n.text })} aria-label="Edit note">
                      <Pencil className="size-3.5" />
                    </button>
                    <button type="button" className="rounded p-1 hover:bg-black/10" onClick={() => void remove(n.id)} aria-label="Delete note">
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                </div>
                {editing?.id === n.id ? (
                  <div>
                    <textarea
                      value={editing.text}
                      onChange={(e) => setEditing({ id: n.id, text: e.target.value })}
                      className="w-full resize-y rounded-lg border border-black/10 bg-white/70 p-2 text-sm text-[#1C1917] outline-none"
                      rows={3}
                      autoFocus
                      aria-label="Edit note"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          if (editing.text.trim()) void patch(n.id, { text: editing.text.trim() });
                          setEditing(null);
                        }}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap leading-relaxed">{n.text}</p>
                )}
                {n.pinned && <Pin className="mt-2 size-3 opacity-60" aria-label="Pinned" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
