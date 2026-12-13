"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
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
  ListTree,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  MessageCircleQuestion,
  StickyNote,
  X,
} from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AssignmentView, PlayerData } from "@/lib/queries/student";
import type { StudentTestSummary } from "@/lib/queries/quiz";
import { api, ClientApiError } from "@/lib/client/api";
import { celebrateBadges } from "@/lib/client/celebrate";
import { LESSON_META, STUDENT_LESSON_LABEL, lessonTitle, moduleParts } from "@/lib/lesson-meta";
import { cn } from "@/lib/utils";
import { AssignmentCard } from "@/components/assignments/assignment-card";
import { LogoMark } from "@/components/brand/logo";
import { TestPanel } from "@/components/tests/test-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { ActivityPlayer } from "./activity-player";
import { GamePlayer } from "./game-player";
import { NotesPanel } from "./notes-panel";
import { QuestionsPanel } from "./questions-panel";
import { YouTubePlayer, type PlayerControl, type WatchReport } from "./youtube-player";

type Badge_ = { key: string; name: string; description: string };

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
  const [askOpen, setAskOpen] = useState(false);
  const [noteCount, setNoteCount] = useState<number | null>(null);
  const [toggling, setToggling] = useState(false);
  const control = useRef<PlayerControl | null>(null);

  const lessonHref = useCallback((id: string) => `/lms/student/learn/${course.id}?lesson=${id}`, [course.id]);
  const isDone = completed.has(current.id);
  const isFlagged = review.has(current.id);
  const meta = LESSON_META[current.type];
  const index = allLessons.findIndex((l) => l.id === current.id);
  const next = data.nextId ? allLessons.find((l) => l.id === data.nextId) : undefined;
  const chapter = moduleParts(data.modules.find((m) => m.id === current.moduleId)?.title ?? "");
  const lessonTitles = useMemo(() => Object.fromEntries(allLessons.map((l) => [l.id, lessonTitle(l.title)])), [allLessons]);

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
      const nextSet = new Set(prev);
      if (done) nextSet.add(id);
      else nextSet.delete(id);
      return nextSet;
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
      const nextSet = new Set(prev);
      if (marked) nextSet.add(current.id);
      else nextSet.delete(current.id);
      return nextSet;
    });
    try {
      await api(`/api/student/lessons/${current.id}/review`, { method: "POST", json: { marked } });
      toast.success(marked ? "Saved for revision" : "Removed from revision");
    } catch {
      setReview((prev) => {
        const nextSet = new Set(prev);
        if (marked) nextSet.delete(current.id);
        else nextSet.add(current.id);
        return nextSet;
      });
      toast.error("Couldn't update. Please try again.");
    }
  }

  const reportWatch = useCallback(
    (r: WatchReport) => {
      void api<{ completed: boolean; courseProgress: number | null; xp: { gained: number; leveledUp: boolean } | null; badges: Badge_[] }>("/api/student/progress", {
        method: "POST",
        json: { lessonId: current.id, ...r },
        keepalive: true,
      })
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

  const map = (
    <CourseMap modules={data.modules} currentId={current.id} completed={completed} review={review} total={allLessons.length} progress={progress} lessonHref={lessonHref} />
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-surface/95 px-3 backdrop-blur-xl sm:px-4">
        <Button asChild variant="ghost" size="icon-sm" aria-label="Back to my courses">
          <Link href="/lms/student/courses">
            <ArrowLeft />
          </Link>
        </Button>
        <Link href="/lms/student" className="hidden items-center sm:flex" aria-label="Lucous home">
          <LogoMark />
        </Link>
        <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
        <Button
          variant="ghost"
          size="icon-sm"
          className="hidden lg:inline-flex"
          onClick={() => setMapOpen((o) => !o)}
          aria-label={mapOpen ? "Hide lessons" : "Show lessons"}
          aria-pressed={mapOpen}
        >
          {mapOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight">{course.title}</p>
          <div className="mt-1 flex items-center gap-2">
            <Progress value={progress} size="sm" className="h-1.5 max-w-[160px]" />
            <span className="text-xs tabular-nums text-muted">{progress}% complete</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant={askOpen ? "soft" : "ghost"}
            size="sm"
            onClick={() => {
              setAskOpen((o) => !o);
              setNotesOpen(false);
            }}
            aria-pressed={askOpen}
            aria-label="Ask teacher"
          >
            <MessageCircleQuestion /> <span className="hidden sm:inline">Ask teacher</span>
          </Button>
          <Button
            variant={notesOpen ? "soft" : "ghost"}
            size="sm"
            onClick={() => {
              setNotesOpen((o) => !o);
              setAskOpen(false);
            }}
            aria-pressed={notesOpen}
            aria-label="Notes"
          >
            <StickyNote /> <span className="hidden sm:inline">Notes</span>
            {noteCount ? <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-fg">{noteCount}</span> : null}
          </Button>
          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setMobileMap(true)} aria-label="Lessons">
            <ListTree /> <span className="hidden sm:inline">Lessons</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── Lessons (left) ────────────────────────────────────────── */}
        {mapOpen && (
          <aside
            className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-[300px] shrink-0 overflow-y-auto border-r border-border bg-surface scrollbar-thin lg:block"
            aria-label="Lessons"
          >
            {map}
          </aside>
        )}
        {mobileMap && (
          <>
            <div className="fixed inset-0 z-40 animate-in fade-in-0 bg-[rgb(28_25_23/0.45)] backdrop-blur-[3px] lg:hidden" onClick={() => setMobileMap(false)} aria-hidden />
            <aside
              className="fixed inset-y-0 left-0 z-50 w-[320px] max-w-[88vw] animate-in slide-in-from-left duration-300 overflow-y-auto bg-surface shadow-pop lg:hidden"
              aria-label="Lessons"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="font-semibold">Lessons</p>
                <Button variant="ghost" size="icon-sm" onClick={() => setMobileMap(false)} aria-label="Close lessons">
                  <X />
                </Button>
              </div>
              {map}
            </aside>
          </>
        )}

        {/* ── Lesson (right) ────────────────────────────────────────── */}
        <main id="main" className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1040px] px-4 py-5 sm:px-6 lg:py-7">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-muted">
                  <span className="inline-flex items-center gap-1.5 text-primary">
                    <meta.icon className="size-3.5" aria-hidden /> {STUDENT_LESSON_LABEL[current.type]}
                  </span>
                  {chapter.label && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{chapter.label}</span>
                    </>
                  )}
                  <span aria-hidden>·</span>
                  <span>
                    Lesson {index + 1} of {allLessons.length}
                  </span>
                </p>
                <h1 className="mt-1 text-xl font-semibold leading-tight tracking-[-0.01em] sm:text-2xl">{lessonTitle(current.title)}</h1>
              </div>
              <div className="flex items-center gap-2">
                {isDone && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-xs font-semibold text-success">
                    <CheckCircle2 className="size-3.5" aria-hidden /> Completed
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void toggleReview()}
                  aria-pressed={isFlagged}
                  aria-label={isFlagged ? "Remove from revision list" : "Save for revision"}
                  title={isFlagged ? "Saved for revision" : "Save for revision"}
                >
                  {isFlagged ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
                </Button>
                {current.type === "video" && !isDone && (
                  <Button variant="secondary" size="sm" onClick={() => void setComplete(true)} loading={toggling}>
                    <Circle /> Mark as watched
                  </Button>
                )}
              </div>
            </div>

            {current.type === "video" &&
              (current.youtubeId ? (
                <YouTubePlayer
                  key={current.id}
                  videoId={current.youtubeId}
                  title={lessonTitle(current.title)}
                  startAt={current.lastPositionSeconds > 5 ? current.lastPositionSeconds - 3 : 0}
                  onReport={reportWatch}
                  onNext={goNext}
                  controlRef={control}
                />
              ) : (
                <EmptyState title="Video coming soon" description="The video for this lesson will be added shortly." />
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
                  title={lessonTitle(current.title)}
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
                <EmptyState icon={<Gamepad2 />} title="Coming soon" description="This activity will be added shortly." />
              ))}

            {(current.type === "quiz" || current.type === "exam") &&
              (test && test.questionCount > 0 ? <TestPanel test={test} /> : <EmptyState title="Coming soon" description="The questions for this test will be added shortly." />)}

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

            {/* ── Up next ─────────────────────────────────────────────── */}
            <nav className="mt-8 flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between" aria-label="Lesson navigation">
              {data.prevId ? (
                <Button asChild variant="ghost" size="sm" className="self-start">
                  <Link href={lessonHref(data.prevId)}>
                    <ChevronLeft /> Previous
                  </Link>
                </Button>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={lessonHref(next.id)}
                  className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 pr-4 shadow-card transition-[border-color,box-shadow] hover:border-primary/30 hover:shadow-lift sm:min-w-[340px]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    {(() => {
                      const Icon = LESSON_META[next.type].icon;
                      return <Icon className="size-5" aria-hidden />;
                    })()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-muted">Up next · {STUDENT_LESSON_LABEL[next.type]}</span>
                    <span className="block truncate text-sm font-semibold group-hover:text-primary">{lessonTitle(next.title)}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                </Link>
              ) : (
                <Button asChild>
                  <Link href="/lms/student/courses">
                    Back to my courses <ChevronRight />
                  </Link>
                </Button>
              )}
            </nav>
          </div>
        </main>

        {/* ── Notes (right) ───────────────────────────────────────────── */}
        {askOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/30 xl:hidden" onClick={() => setAskOpen(false)} aria-hidden />
            <aside
              className="fixed inset-y-0 right-0 z-50 w-[380px] max-w-[92vw] border-l border-border bg-surface shadow-lift xl:sticky xl:top-14 xl:z-0 xl:h-[calc(100dvh-3.5rem)] xl:shadow-none"
              aria-label="Ask teacher"
            >
              <QuestionsPanel
                key={current.id}
                courseId={course.id}
                lessonId={current.id}
                lessonTitle={lessonTitle(current.title)}
                topics={current.topics}
                onClose={() => setAskOpen(false)}
                onOpenLesson={(id) => router.push(lessonHref(id))}
              />
            </aside>
          </>
        )}
        {notesOpen && !askOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/30 xl:hidden" onClick={() => setNotesOpen(false)} aria-hidden />
            <aside
              className="fixed inset-y-0 right-0 z-50 w-[360px] max-w-[92vw] border-l border-border bg-surface shadow-lift xl:sticky xl:top-14 xl:z-0 xl:h-[calc(100dvh-3.5rem)] xl:shadow-none"
              aria-label="Notes"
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

// ── Lesson list ─────────────────────────────────────────────────────────
function CourseMap({
  modules,
  currentId,
  completed,
  review,
  total,
  progress,
  lessonHref,
}: {
  modules: PlayerData["modules"];
  currentId: string;
  completed: Set<string>;
  review: Set<string>;
  total: number;
  progress: number;
  lessonHref: (id: string) => string;
}) {
  const currentModule = modules.find((m) => m.lessons.some((l) => l.id === currentId))?.id;
  const [open, setOpen] = useState<Set<string>>(() => new Set(currentModule ? [currentModule] : modules.slice(0, 1).map((m) => m.id)));

  useEffect(() => {
    if (currentModule) setOpen((o) => new Set(o).add(currentModule));
  }, [currentModule]);

  return (
    <div className="flex flex-col">
      <div className="border-b border-border px-4 py-4">
        <p className="text-sm font-semibold">Course content</p>
        <div className="mt-2 flex items-center gap-3">
          <Progress value={progress} size="sm" className="flex-1" />
          <span className="text-xs tabular-nums text-muted">
            {completed.size}/{total}
          </span>
        </div>
      </div>

      <ol className="flex flex-col">
        {modules.map((m, mi) => {
          const done = m.lessons.filter((l) => completed.has(l.id)).length;
          const allDone = m.lessons.length > 0 && done === m.lessons.length;
          const isOpen = open.has(m.id);
          const parts = moduleParts(m.title);
          return (
            <li key={m.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                onClick={() =>
                  setOpen((o) => {
                    const nextSet = new Set(o);
                    if (nextSet.has(m.id)) nextSet.delete(m.id);
                    else nextSet.add(m.id);
                    return nextSet;
                  })
                }
                aria-expanded={isOpen}
                className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface-2"
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold",
                    allDone ? "bg-success text-white" : "bg-surface-2 text-muted",
                  )}
                >
                  {allDone ? <CheckCircle2 className="size-3.5" /> : mi + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold leading-snug">{parts.name}</span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {parts.label ? `${parts.label} · ` : ""}
                    {done}/{m.lessons.length} done
                  </span>
                </span>
                <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted transition-transform", isOpen && "rotate-180")} aria-hidden />
              </button>
              {isOpen && (
                <ol className="relative mb-2 ml-7 mr-2 border-l-2 border-border/80">
                  {m.lessons.map((l) => {
                    const active = l.id === currentId;
                    const isDone = completed.has(l.id);
                    const Icon = LESSON_META[l.type].icon;
                    return (
                      <li key={l.id} className="relative">
                        {/* Branch tick from the chapter's guide line to the lesson. */}
                        <span className={cn("absolute left-0 top-1/2 h-0.5 w-3", isDone ? "bg-success/50" : active ? "bg-primary" : "bg-border/80")} aria-hidden />
                        <Link
                          href={lessonHref(l.id)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "ml-3 flex items-center gap-2.5 rounded-lg py-1.5 pl-2.5 pr-2 text-[13px] transition-colors",
                            active ? "bg-primary-soft font-semibold text-primary" : "hover:bg-surface-2",
                          )}
                        >
                          {isDone ? (
                            <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Completed" />
                          ) : active ? (
                            <PlayCircle className="size-4 shrink-0 text-primary" aria-label="Current" />
                          ) : (
                            <Icon className="size-4 shrink-0 text-muted" aria-label={STUDENT_LESSON_LABEL[l.type]} />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className={cn("block truncate leading-snug", !active && "text-text")}>{lessonTitle(l.title)}</span>
                            <span className="block text-[11px] font-normal text-muted">
                              {STUDENT_LESSON_LABEL[l.type]}
                              {l.durationMinutes > 0 && ` · ${l.durationMinutes} min`}
                            </span>
                          </span>
                          {review.has(l.id) && <Flag className="size-3 shrink-0 fill-warning text-warning" aria-label="Saved for revision" />}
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
