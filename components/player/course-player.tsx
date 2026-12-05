"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardList,
  Flag,
  Gamepad2,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Search,
  StickyNote,
  X,
} from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AssignmentView, PlayerData, PlayerLesson } from "@/lib/queries/student";
import type { StudentTestSummary } from "@/lib/queries/quiz";
import { api, ClientApiError } from "@/lib/client/api";
import { celebrateBadges } from "@/lib/client/celebrate";
import { LESSON_META } from "@/lib/lesson-meta";
import { cn } from "@/lib/utils";
import { AssignmentCard } from "@/components/assignments/assignment-card";
import { LogoMark } from "@/components/brand/logo";
import { TestPanel } from "@/components/tests/test-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { ActivityPlayer } from "./activity-player";
import { GamePlayer } from "./game-player";
import { NotesPanel } from "./notes-panel";
import { YouTubePlayer, type PlayerControl, type WatchReport } from "./youtube-player";

type Badge_ = { key: string; name: string; description: string };
type Filter = "all" | "todo" | "review";

type Props = { data: PlayerData; assignment: AssignmentView | null; test: StudentTestSummary | null };

export function CoursePlayer({ data, assignment: initialAssignment, test }: Props) {
  const router = useRouter();
  const { course, current } = data;
  const allLessons = useMemo(() => data.modules.flatMap((m) => m.lessons), [data.modules]);
  const [completed, setCompleted] = useState(() => new Set(allLessons.filter((l) => l.completed).map((l) => l.id)));
  const [review, setReview] = useState(() => new Set(allLessons.filter((l) => l.markedForReview).map((l) => l.id)));
  const [progress, setProgress] = useState(data.progressPercent);
  const [assignment, setAssignment] = useState(initialAssignment);
  const [mapOpen, setMapOpen] = useState(true);
  const [mobileMap, setMobileMap] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteCount, setNoteCount] = useState<number | null>(null);
  const [toggling, setToggling] = useState(false);
  const control = useRef<PlayerControl | null>(null);

  const lessonHref = useCallback((id: string) => `/lms/student/learn/${course.id}?lesson=${id}`, [course.id]);
  const isDone = completed.has(current.id);
  const isFlagged = review.has(current.id);
  const meta = LESSON_META[current.type];
  const canManuallyComplete = current.type === "video" || current.type === "game" || current.type === "simulation";
  const lessonTitles = useMemo(() => Object.fromEntries(allLessons.map((l) => [l.id, l.title])), [allLessons]);

  useEffect(() => setMobileMap(false), [current.id]);
  // Remember map/notes preference.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("lucous:player") ?? "{}") as { map?: boolean; notes?: boolean };
      if (typeof saved.map === "boolean") setMapOpen(saved.map);
      if (typeof saved.notes === "boolean") setNotesOpen(saved.notes);
    } catch {
      /* storage unavailable */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("lucous:player", JSON.stringify({ map: mapOpen, notes: notesOpen }));
    } catch {
      /* storage unavailable */
    }
  }, [mapOpen, notesOpen]);

  const markLocal = useCallback((id: string, done: boolean, courseProgress: number | null) => {
    setCompleted((prev) => {
      const next = new Set(prev);
      if (done) next.add(id);
      else next.delete(id);
      return next;
    });
    if (courseProgress != null) setProgress(courseProgress);
  }, []);

  const celebrate = (xp: { gained: number; leveledUp: boolean } | null | undefined, badges?: Badge_[]) => {
    if (xp?.gained) toast.success(`+${xp.gained} XP`, { description: xp.leveledUp ? "You levelled up!" : "Lesson complete." });
    celebrateBadges(badges);
  };

  async function setComplete(done: boolean) {
    setToggling(true);
    try {
      const res = await api<{ completed: boolean; courseProgress: number; xp: { gained: number; leveledUp: boolean } | null; badges: Badge_[] }>(
        `/api/student/lessons/${current.id}/complete`,
        { method: "POST", json: { completed: done } },
      );
      markLocal(current.id, res.completed, res.courseProgress);
      celebrate(res.xp, res.badges);
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't update the lesson.");
    } finally {
      setToggling(false);
    }
  }

  async function toggleReview() {
    const marked = !isFlagged;
    setReview((prev) => {
      const next = new Set(prev);
      if (marked) next.add(current.id);
      else next.delete(current.id);
      return next;
    });
    try {
      await api(`/api/student/lessons/${current.id}/review`, { method: "POST", json: { marked } });
      toast.success(marked ? "Marked for review" : "Removed from review");
    } catch {
      setReview((prev) => {
        const next = new Set(prev);
        if (marked) next.delete(current.id);
        else next.add(current.id);
        return next;
      });
      toast.error("Couldn't update review flag");
    }
  }

  const reportWatch = useCallback(
    (r: WatchReport) => {
      void api<{ completed: boolean; courseProgress: number | null; xp: { gained: number; leveledUp: boolean } | null; badges: Badge_[] }>(
        "/api/student/progress",
        { method: "POST", json: { lessonId: current.id, ...r }, keepalive: true },
      )
        .then((res) => {
          if (res.completed && !completed.has(current.id)) {
            markLocal(current.id, true, res.courseProgress);
            if (res.xp?.gained) toast.success(`+${res.xp.gained} XP`, { description: "Video complete." });
          }
          celebrateBadges(res.badges);
        })
        .catch(() => undefined);
    },
    [current.id, completed, markLocal],
  );

  const goNext = data.nextId ? () => router.push(lessonHref(data.nextId!)) : undefined;
  const doneCount = completed.size;

  const map = (
    <CourseMap
      modules={data.modules}
      currentId={current.id}
      completed={completed}
      review={review}
      doneCount={doneCount}
      total={allLessons.length}
      progress={progress}
      lessonHref={lessonHref}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur-xl sm:px-4">
        <Button asChild variant="ghost" size="icon-sm" aria-label="Back to my courses">
          <Link href="/lms/student/courses">
            <ArrowLeft />
          </Link>
        </Button>
        <Link href="/lms/student" className="hidden items-center gap-2 sm:flex" aria-label="Lucous dashboard">
          <LogoMark />
        </Link>
        <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
        <Button
          variant="ghost"
          size="icon-sm"
          className="hidden lg:inline-flex"
          onClick={() => setMapOpen((o) => !o)}
          aria-label={mapOpen ? "Hide course map" : "Show course map"}
          aria-pressed={mapOpen}
        >
          {mapOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight">{course.title}</p>
          <div className="mt-1 flex items-center gap-2">
            <Progress value={progress} size="sm" className="h-1.5 max-w-[200px]" />
            <span className="text-xs tabular-nums text-muted">{progress}%</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button asChild variant="secondary" size="sm" className={cn("hidden md:inline-flex", !data.prevId && "pointer-events-none opacity-40")}>
            <Link href={data.prevId ? lessonHref(data.prevId) : "#"} aria-disabled={!data.prevId}>
              <ChevronLeft /> Prev
            </Link>
          </Button>
          <Button asChild size="sm" className={cn("hidden md:inline-flex", !data.nextId && "pointer-events-none opacity-40")}>
            <Link href={data.nextId ? lessonHref(data.nextId) : "#"} aria-disabled={!data.nextId}>
              Next <ChevronRight />
            </Link>
          </Button>
          <Button
            variant={notesOpen ? "soft" : "ghost"}
            size="sm"
            onClick={() => setNotesOpen((o) => !o)}
            aria-pressed={notesOpen}
            aria-label="Sticky notes"
            className="relative"
          >
            <StickyNote /> <span className="hidden sm:inline">Notes</span>
            {noteCount ? <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-fg">{noteCount}</span> : null}
          </Button>
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setMobileMap(true)} aria-label="Course map">
            <ClipboardList /> <span className="hidden sm:inline">Lessons</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── Course map (left) ─────────────────────────────────────── */}
        {mapOpen && (
          <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-[320px] shrink-0 animate-fade-up overflow-y-auto border-r border-border bg-surface scrollbar-thin lg:block" aria-label="Course map">
            {map}
          </aside>
        )}
        {mobileMap && (
          <>
            <div className="fixed inset-0 z-40 animate-in fade-in-0 bg-[rgb(28_25_23/0.45)] backdrop-blur-[3px] lg:hidden" onClick={() => setMobileMap(false)} aria-hidden />
            <aside className="fixed inset-y-0 left-0 z-50 w-[320px] max-w-[88vw] animate-in slide-in-from-left duration-300 overflow-y-auto bg-surface shadow-pop lg:hidden" aria-label="Course map">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="font-semibold">Course map</p>
                <Button variant="ghost" size="icon-sm" onClick={() => setMobileMap(false)} aria-label="Close course map">
                  <X />
                </Button>
              </div>
              {map}
            </aside>
          </>
        )}

        {/* ── Content (right) ───────────────────────────────────────── */}
        <main id="main" className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1040px] animate-fade-up px-4 py-5 sm:px-6 lg:py-6">
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{data.modules.find((m) => m.id === current.moduleId)?.title}</span>
              <ChevronRight className="size-3" aria-hidden />
              <span className="font-medium text-text">{current.title}</span>
            </div>

            {current.type === "video" &&
              (current.youtubeId ? (
                <YouTubePlayer
                  key={current.id}
                  videoId={current.youtubeId}
                  title={current.title}
                  startAt={current.lastPositionSeconds > 5 ? current.lastPositionSeconds - 3 : 0}
                  onReport={reportWatch}
                  onNext={goNext}
                  controlRef={control}
                />
              ) : (
                <EmptyState title="Video coming soon" description="Your teacher hasn't added the video for this lesson yet." />
              ))}

            {(current.type === "game" || current.type === "simulation") &&
              (current.activityKey ? (
                <ActivityPlayer
                  key={current.id}
                  lessonId={current.id}
                  activityKey={current.activityKey}
                  initialBest={data.game?.best ?? null}
                  initialAttempts={data.game?.attempts ?? 0}
                  onResult={(r) => {
                    if (r.completed) markLocal(current.id, true, r.courseProgress);
                  }}
                  onComplete={() => {
                    if (!completed.has(current.id)) void setComplete(true);
                  }}
                />
              ) : current.gameUrl ? (
                <GamePlayer
                  key={current.id}
                  lessonId={current.id}
                  src={current.gameUrl}
                  title={current.title}
                  initialBest={data.game?.best ?? null}
                  initialAttempts={data.game?.attempts ?? 0}
                  onResult={(r) => {
                    if (r.completed) markLocal(current.id, true, r.courseProgress);
                  }}
                  onComplete={() => {
                    if (!completed.has(current.id)) void setComplete(true);
                  }}
                />
              ) : (
                <EmptyState icon={<Gamepad2 />} title={`${meta.label} coming soon`} description="Your teacher hasn't uploaded it yet." />
              ))}

            {(current.type === "quiz" || current.type === "exam") &&
              (test && test.questionCount > 0 ? <TestPanel test={test} /> : <EmptyState title="Test coming soon" description="Your teacher is still adding questions." />)}

            {current.type === "assignment" &&
              (assignment ? (
                <AssignmentCard
                  assignment={assignment}
                  compact
                  onChange={(a) => {
                    setAssignment(a);
                    if (!completed.has(current.id)) {
                      markLocal(current.id, true, null);
                      router.refresh();
                    }
                  }}
                />
              ) : (
                <EmptyState icon={<ClipboardList />} title="Assignment not available" />
              ))}

            {/* Lesson header + actions */}
            <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">
                    <meta.icon /> {meta.label}
                  </Badge>
                  {current.durationMinutes > 0 && <Badge variant="outline">{current.durationMinutes} min</Badge>}
                  {isDone && (
                    <Badge variant="success">
                      <CheckCircle2 /> Completed
                    </Badge>
                  )}
                </div>
                <h1 className="mt-1.5 text-xl font-semibold leading-tight tracking-[-0.01em]">{current.title}</h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant={isFlagged ? "soft" : "secondary"} onClick={() => void toggleReview()} aria-pressed={isFlagged}>
                  {isFlagged ? <BookmarkCheck /> : <Bookmark />} {isFlagged ? "Marked for review" : "Mark for review"}
                </Button>
                {canManuallyComplete && (
                  <Button variant={isDone ? "secondary" : "primary"} onClick={() => void setComplete(!isDone)} loading={toggling}>
                    {isDone ? <CheckCircle2 /> : <Circle />} {isDone ? "Completed" : "Mark complete"}
                  </Button>
                )}
              </div>
            </div>

            {(current.summary || current.topics.length > 0) && (
              <section className="mt-4 rounded-2xl border border-border bg-surface p-5 shadow-card" aria-labelledby="about-lesson">
                <h2 id="about-lesson" className="text-base font-semibold">About this lesson</h2>
                {current.summary && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{current.summary}</p>}
                {current.topics.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {current.topics.map((t) => (
                      <Badge key={t} variant="accent">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </section>
            )}

            <nav className="mt-6 flex items-center justify-between gap-3" aria-label="Lesson navigation">
              {data.prevId ? (
                <Button asChild variant="secondary">
                  <Link href={lessonHref(data.prevId)}>
                    <ChevronLeft /> Previous lesson
                  </Link>
                </Button>
              ) : (
                <span />
              )}
              {data.nextId && (
                <Button asChild>
                  <Link href={lessonHref(data.nextId)}>
                    Next lesson <ChevronRight />
                  </Link>
                </Button>
              )}
            </nav>
          </div>
        </main>

        {/* ── Sticky notes (right) ─────────────────────────────────── */}
        {notesOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/30 xl:hidden" onClick={() => setNotesOpen(false)} aria-hidden />
            <aside
              className="fixed inset-y-0 right-0 z-50 w-[360px] max-w-[92vw] border-l border-border bg-surface shadow-lift xl:sticky xl:top-16 xl:z-0 xl:h-[calc(100dvh-4rem)] xl:shadow-none"
              aria-label="Sticky notes"
            >
              <NotesPanel
                key={current.id}
                courseId={course.id}
                lessonId={current.id}
                lessonTitles={lessonTitles}
                isVideo={current.type === "video"}
                control={control}
                onClose={() => setNotesOpen(false)}
                onCountChange={setNoteCount}
                onOpenLesson={(id) => router.push(lessonHref(id))}
              />
            </aside>
          </>
        )}
      </div>
    </div>
  );
}

// ── Course map ──────────────────────────────────────────────────────────
function CourseMap({
  modules,
  currentId,
  completed,
  review,
  doneCount,
  total,
  progress,
  lessonHref,
}: {
  modules: PlayerData["modules"];
  currentId: string;
  completed: Set<string>;
  review: Set<string>;
  doneCount: number;
  total: number;
  progress: number;
  lessonHref: (id: string) => string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const currentModule = modules.find((m) => m.lessons.some((l) => l.id === currentId))?.id;
  const [open, setOpen] = useState<Set<string>>(() => new Set(currentModule ? [currentModule] : modules.slice(0, 1).map((m) => m.id)));

  useEffect(() => {
    if (currentModule) setOpen((o) => new Set(o).add(currentModule));
  }, [currentModule]);

  const q = query.trim().toLowerCase();
  const visible = (l: PlayerLesson) =>
    (!q || l.title.toLowerCase().includes(q) || l.topics.some((t) => t.toLowerCase().includes(q))) &&
    (filter === "all" || (filter === "todo" && !completed.has(l.id)) || (filter === "review" && review.has(l.id)));
  const searching = Boolean(q) || filter !== "all";

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-10 border-b border-border bg-surface p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-semibold">Course content</p>
          <p className="text-xs text-muted">
            {doneCount} / {total} done
          </p>
        </div>
        <Progress value={progress} size="sm" className="mt-2" />
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons or topics"
            aria-label="Search lessons"
            className="h-9 w-full rounded-full border border-border bg-surface-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </div>
        <div className="mt-3 flex gap-1" role="tablist" aria-label="Filter lessons">
          {(
            [
              ["all", "All"],
              ["todo", "To do"],
              ["review", `Review (${review.size})`],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "flex-1 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors",
                filter === value ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted hover:text-text",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ol className="flex flex-col">
        {modules.map((m, mi) => {
          const lessons = m.lessons.filter(visible);
          if (searching && lessons.length === 0) return null;
          const done = m.lessons.filter((l) => completed.has(l.id)).length;
          const isOpen = searching || open.has(m.id);
          return (
            <li key={m.id} className="border-b border-border">
              <button
                type="button"
                onClick={() =>
                  setOpen((o) => {
                    const next = new Set(o);
                    if (next.has(m.id)) next.delete(m.id);
                    else next.add(m.id);
                    return next;
                  })
                }
                aria-expanded={isOpen}
                className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-surface-2"
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                    done === m.lessons.length && m.lessons.length ? "bg-success text-white" : "bg-primary-soft text-primary",
                  )}
                >
                  {done === m.lessons.length && m.lessons.length ? <CheckCircle2 className="size-4" /> : mi + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug">{m.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {done}/{m.lessons.length} lessons
                  </span>
                </span>
                <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted transition-transform", isOpen && "rotate-180")} aria-hidden />
              </button>
              {isOpen && (
                <ol className="pb-2">
                  {lessons.map((l) => {
                    const active = l.id === currentId;
                    const isDone = completed.has(l.id);
                    const Icon = LESSON_META[l.type].icon;
                    return (
                      <li key={l.id}>
                        <Link
                          href={lessonHref(l.id)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative flex items-start gap-3 py-2.5 pl-5 pr-4 text-sm transition-colors",
                            active ? "bg-primary-soft font-semibold text-primary" : "hover:bg-surface-2",
                          )}
                        >
                          {active && <span className="absolute inset-y-1 left-0 w-1 rounded-r-full bg-primary" aria-hidden />}
                          {isDone ? (
                            <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-success" aria-label="Completed" />
                          ) : active ? (
                            <PlayCircle className="mt-0.5 size-[18px] shrink-0 text-primary" aria-label="Current" />
                          ) : (
                            <Circle className="mt-0.5 size-[18px] shrink-0 text-border" aria-label="Not started" />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className={cn("block leading-snug", !active && "text-text")}>{l.title}</span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-xs font-normal text-muted">
                              <Icon className="size-3" aria-hidden /> {LESSON_META[l.type].label}
                              {l.durationMinutes > 0 && <> · {l.durationMinutes} min</>}
                            </span>
                          </span>
                          {review.has(l.id) && <Flag className="mt-0.5 size-3.5 shrink-0 fill-warning text-warning" aria-label="Marked for review" />}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
