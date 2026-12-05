"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock, ExternalLink, Pin, Search, StickyNote, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api } from "@/lib/client/api";
import { formatVideoTime, NOTE_STYLES, type NoteView } from "@/lib/notes";
import { cn, formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui/misc";

export type NoteGroup = { courseId: string; courseTitle: string; notes: (NoteView & { lessonTitle: string })[] };

export function NotesBoard({ groups: initial }: { groups: NoteGroup[] }) {
  const [groups, setGroups] = useState(initial);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return groups
      .map((g) => ({
        ...g,
        notes: g.notes
          .filter((n) => !term || n.text.toLowerCase().includes(term) || n.lessonTitle.toLowerCase().includes(term))
          .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)),
      }))
      .filter((g) => g.notes.length);
  }, [groups, q]);

  async function remove(id: string) {
    const prev = groups;
    setGroups((gs) => gs.map((g) => ({ ...g, notes: g.notes.filter((n) => n.id !== id) })));
    try {
      await api(`/api/student/notes/${id}`, { method: "DELETE" });
    } catch {
      setGroups(prev);
      toast.error("Couldn't delete the note");
    }
  }

  if (!groups.some((g) => g.notes.length)) {
    return <EmptyState icon={<StickyNote />} title="No notes yet" description="Open any lesson and use the Notes button to start taking sticky notes." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search notes"
          aria-label="Search notes"
          className="h-11 w-full rounded-full border border-border bg-surface pl-11 pr-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
        />
      </div>
      {filtered.map((g) => (
        <section key={g.courseId} aria-label={g.courseTitle}>
          <h2 className="mb-4 text-lg font-bold">
            {g.courseTitle} <span className="text-sm font-normal text-muted">({g.notes.length})</span>
          </h2>
          <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
            {g.notes.map((n) => (
              <article key={n.id} className={cn("mb-4 break-inside-avoid rounded-2xl border p-4 shadow-soft", NOTE_STYLES[n.color] ?? NOTE_STYLES.violet)}>
                <div className="mb-2 flex items-center gap-2 text-xs opacity-80">
                  {n.pinned && <Pin className="size-3" aria-label="Pinned" />}
                  <Link
                    href={`/lms/student/learn/${g.courseId}?lesson=${n.lessonId}`}
                    className="inline-flex min-w-0 items-center gap-1 truncate font-semibold hover:underline"
                  >
                    {n.lessonTitle} <ExternalLink className="size-3 shrink-0" aria-hidden />
                  </Link>
                  {n.videoTime != null && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/10 px-2 py-0.5 font-mono">
                      <Clock className="size-3" aria-hidden /> {formatVideoTime(n.videoTime)}
                    </span>
                  )}
                  <button type="button" onClick={() => void remove(n.id)} className="ml-auto rounded p-1 hover:bg-black/10" aria-label="Delete note">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{n.text}</p>
                <p className="mt-3 text-[11px] opacity-60">{formatDate(n.updatedAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
