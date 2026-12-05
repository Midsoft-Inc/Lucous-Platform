"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, FileUp, ListChecks, Upload } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { BuilderLesson } from "@/lib/queries/teacher";
import { api, ClientApiError } from "@/lib/client/api";
import { ACTIVITIES, getActivity } from "@/lib/activities";
import { LESSON_META, LESSON_TYPE_LIST } from "@/lib/lesson-meta";
import { cn } from "@/lib/utils";
import { extractYouTubeId } from "@/lib/youtube";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { TagInput, toLocalInput } from "@/components/ui/tag-input";
import { ActivityPlayer } from "@/components/player/activity-player";

type LessonType = BuilderLesson["type"];
const TYPES = LESSON_TYPE_LIST.map((value) => ({ value, ...LESSON_META[value] }));

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moduleId: string;
  modules: { id: string; title: string }[];
  /** Existing lesson to edit; omit to create. */
  lesson?: BuilderLesson | null;
  /** Where the test question editor lives (teacher or admin area). */
  testsBasePath: string;
};

export function LessonDialog({ open, onOpenChange, moduleId, modules, lesson, testsBasePath }: Props) {
  const router = useRouter();
  const editing = Boolean(lesson);
  const [type, setType] = useState<LessonType>(lesson?.type ?? "video");
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [summary, setSummary] = useState(lesson?.summary ?? "");
  const [topics, setTopics] = useState<string[]>(lesson?.topics ?? []);
  const [duration, setDuration] = useState(String(lesson?.durationMinutes ?? 10));
  const [xp, setXp] = useState(String(lesson?.xpReward ?? 10));
  const [preview, setPreview] = useState(lesson?.isPreview ?? false);
  const [youtubeUrl, setYoutubeUrl] = useState(lesson?.youtubeId ? `https://youtu.be/${lesson.youtubeId}` : "");
  const [targetModule, setTargetModule] = useState(lesson?.moduleId ?? moduleId);
  const [instructions, setInstructions] = useState(lesson?.assignment?.instructions ?? "");
  const [dueDate, setDueDate] = useState(toLocalInput(lesson?.assignment?.dueDate ?? new Date(Date.now() + 7 * 86_400_000).toISOString()));
  const [maxMarks, setMaxMarks] = useState(String(lesson?.assignment?.maxMarks ?? 20));
  const [activityKey, setActivityKey] = useState(lesson?.activityKey ?? "");
  const [gameFile, setGameFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [gamePreview, setGamePreview] = useState<string | null>(lesson?.gamePreviewUrl ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gameRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && !lesson) {
      setType("video");
      setTitle("");
      setSummary("");
      setTopics([]);
      setYoutubeUrl("");
      setActivityKey("");
      setGameFile(null);
      setPdfFile(null);
      setGamePreview(null);
      setError(null);
    }
  }, [open, lesson]);

  const ytId = type === "video" ? extractYouTubeId(youtubeUrl) : null;

  const htmlLesson = type === "game" || type === "simulation";
  const activity = htmlLesson ? getActivity(activityKey) : null;
  const activityOptions = ACTIVITIES.filter((a) => a.kind === type);

  async function uploadFiles(lessonId: string, assignmentId: string | null) {
    if (htmlLesson && gameFile && !activity) {
      const body = new FormData();
      body.set("file", gameFile);
      const res = await api<{ previewUrl: string; fileCount: number; skipped: string[] }>(`/api/teacher/lessons/${lessonId}/game`, { method: "POST", body });
      setGamePreview(res.previewUrl);
      setGameFile(null);
      toast.success(`Game imported (${res.fileCount} file${res.fileCount === 1 ? "" : "s"})`, {
        description: res.skipped.length ? `Skipped unsupported files: ${res.skipped.slice(0, 3).join(", ")}${res.skipped.length > 3 ? "…" : ""}` : undefined,
      });
    }
    if (type === "assignment" && pdfFile && assignmentId) {
      const body = new FormData();
      body.set("file", pdfFile);
      await api(`/api/teacher/assignments/${assignmentId}/pdf`, { method: "POST", body });
      setPdfFile(null);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (type === "video" && !ytId) return setError("Paste a valid YouTube link");
    setSaving(true);
    const common = {
      title,
      summary,
      topics,
      durationMinutes: Number(duration || 0),
      isPreview: preview,
      xpReward: Number(xp || 0),
    };
    const assignmentFields =
      type === "assignment" ? { instructions, dueDate: new Date(dueDate).toISOString(), maxMarks: Number(maxMarks || 1) } : {};
    try {
      if (editing && lesson) {
        await api(`/api/teacher/lessons/${lesson.id}`, {
          method: "PATCH",
          json: {
            ...common,
            ...assignmentFields,
            ...(type === "video" ? { youtubeUrl } : {}),
            ...(htmlLesson ? { activityKey: activity ? activityKey : "" } : {}),
            ...(targetModule !== lesson.moduleId ? { moduleId: targetModule } : {}),
          },
        });
        await uploadFiles(lesson.id, lesson.assignment?.id ?? null);
        toast.success("Lesson saved");
      } else {
        const res = await api<{ id: string; assignmentId: string | null; quizId: string | null }>(`/api/teacher/modules/${moduleId}/lessons`, {
          method: "POST",
          json: {
            type,
            ...common,
            ...assignmentFields,
            ...(type === "video" ? { youtubeUrl } : {}),
            ...(htmlLesson && activity ? { activityKey } : {}),
          },
        });
        await uploadFiles(res.id, res.assignmentId);
        if (res.quizId) {
          toast.success(`${LESSON_META[type].label} created. Now add your questions.`);
          onOpenChange(false);
          router.push(`${testsBasePath}/${res.quizId}`);
          return;
        }
        toast.success("Lesson added");
      }
      router.refresh();
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't save the lesson");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit lesson" : "Add a lesson"}</DialogTitle>
            <DialogDescription>Topic tags power each learner&rsquo;s weak-topic analysis.</DialogDescription>
          </DialogHeader>

          {!editing && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Lesson type">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={type === t.value}
                  onClick={() => {
                    setType(t.value);
                    setActivityKey("");
                  }}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-colors",
                    type === t.value ? "border-primary bg-primary-soft/60" : "border-border hover:bg-surface-2",
                  )}
                >
                  <t.icon className={cn("size-5", type === t.value ? "text-primary" : "text-muted")} aria-hidden />
                  <span className="text-sm font-medium">{t.label}</span>
                  <span className="hidden text-xs text-muted sm:block">{t.hint}</span>
                </button>
              ))}
            </div>
          )}

          <Field label="Title" htmlFor="l-title" required>
            <Input id="l-title" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
          </Field>

          {type === "video" && (
            <div className="flex flex-col gap-3">
              <Field label="YouTube link" htmlFor="l-yt" hint="Any format: watch, youtu.be, shorts or embed." error={youtubeUrl && !ytId ? "That doesn't look like a YouTube link" : undefined}>
                <Input id="l-yt" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://youtu.be/…" />
              </Field>
              {ytId && (
                <div className="overflow-hidden rounded-2xl bg-[#0B0B0C]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`}
                    title="Video preview"
                    className="aspect-video w-full"
                    allow="encrypted-media; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              )}
            </div>
          )}

          {(type === "quiz" || type === "exam") && (
            <div className="rounded-2xl border border-primary/20 bg-primary-soft/50 p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-primary">
                <ListChecks className="size-4" aria-hidden /> {type === "exam" ? "Timed test / exam" : "Practice quiz"}
              </p>
              <p className="mt-1 text-muted">
                {type === "exam"
                  ? "Defaults: 30-minute timer, 1 attempt, answers released after the due date. You'll set questions, marks, negative marking and the schedule next."
                  : "Defaults: untimed, unlimited attempts, answers shown after each attempt. You'll add questions next."}
              </p>
              {editing && lesson?.quiz && (
                <Button asChild size="sm" className="mt-3">
                  <Link href={`${testsBasePath}/${lesson.quiz.id}`}>
                    <ListChecks /> Open question editor ({lesson.quiz.questions} questions)
                  </Link>
                </Button>
              )}
            </div>
          )}

          {htmlLesson && (
            <Field label="Content" htmlFor="l-activity" hint="Use a ready-made Lucous activity, or upload your own HTML.">
              <Select id="l-activity" value={activity ? activityKey : ""} onChange={(e) => setActivityKey(e.target.value)}>
                <option value="">Upload my own HTML {type}</option>
                {activityOptions.map((a) => (
                  <option key={a.key} value={a.key}>
                    Lucous {type}: {a.title}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          {htmlLesson && activity && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-primary/20 bg-primary-soft/50 p-4 text-sm">
                <p className="font-semibold text-primary">{activity.title}</p>
                <p className="mt-1 text-muted">{activity.blurb}</p>
                <p className="mt-2 text-xs text-muted">Topics: {activity.topics.join(", ")}</p>
              </div>
              <ActivityPlayer key={activity.key} lessonId={lesson?.id ?? "preview"} activityKey={activity.key} initialBest={null} initialAttempts={0} preview />
            </div>
          )}

          {htmlLesson && !activity && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Import HTML {type === "simulation" ? "simulation" : "game"}</Label>
                <a
                  href={`/api/teacher/templates/${type}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft/70"
                >
                  <Download className="size-3.5" aria-hidden /> Download starter template
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-border p-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => gameRef.current?.click()}>
                  <Upload /> {gameFile ? "Change file" : lesson?.hasGame ? "Replace game" : "Choose .html or .zip"}
                </Button>
                <span className="text-sm text-muted">{gameFile ? `${gameFile.name} · ${(gameFile.size / 1024 / 1024).toFixed(1)} MB` : "Max 25 MB. Zips need an index.html."}</span>
                <input
                  ref={gameRef}
                  type="file"
                  accept=".html,.htm,.zip,text/html,application/zip"
                  className="sr-only"
                  aria-label="Choose game file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f && f.size > 25 * 1024 * 1024) toast.error("Game files must be under 25 MB");
                    else if (f) setGameFile(f);
                    e.target.value = "";
                  }}
                />
              </div>
              <p className="text-xs text-muted">
                {type === "simulation"
                  ? "Simulations can mark the lesson complete by posting { type: \"LUCOUS_COMPLETE\" } to the parent window, and can also report a challenge score."
                  : "Games report scores by posting { type: \"LUCOUS_SCORE\", score, maxScore } to the parent window."}{" "}
                The starter template shows exactly how.
              </p>
              {gamePreview && !gameFile && (
                <div className="overflow-hidden rounded-2xl bg-[#0B0B0C]">
                  <iframe src={gamePreview} title="Game preview" sandbox="allow-scripts" referrerPolicy="no-referrer" className="aspect-video w-full bg-white" />
                </div>
              )}
            </div>
          )}

          {type === "assignment" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Instructions" htmlFor="l-ins" className="sm:col-span-2">
                <Textarea id="l-ins" value={instructions} onChange={(e) => setInstructions(e.target.value)} className="min-h-[100px]" />
              </Field>
              <Field label="Due date" htmlFor="l-due" required>
                <Input id="l-due" type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
              </Field>
              <Field label="Max marks" htmlFor="l-marks" required>
                <Input id="l-marks" type="number" min={1} max={1000} value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} required />
              </Field>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => pdfRef.current?.click()}>
                  <FileUp /> {pdfFile ? "Change PDF" : lesson?.assignment?.hasPdf ? "Replace PDF" : "Upload PDF"}
                </Button>
                <span className="text-sm text-muted">
                  {pdfFile ? pdfFile.name : lesson?.assignment?.hasPdf ? "A PDF is attached." : "Optional worksheet, max 15 MB."}
                </span>
                {lesson?.assignment?.hasPdf && !pdfFile && (
                  <a href={`/api/files/assignments/${lesson.assignment.id}?inline=1`} target="_blank" rel="noopener" className="text-sm text-primary hover:underline">
                    View current
                  </a>
                )}
                <input
                  ref={pdfRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  aria-label="Choose assignment PDF"
                  onChange={(e) => {
                    setPdfFile(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>
          )}

          <Field label="Summary" htmlFor="l-sum">
            <Textarea id="l-sum" value={summary} onChange={(e) => setSummary(e.target.value)} className="min-h-[70px]" />
          </Field>
          <Field label="Topic tags" htmlFor="l-topics" hint="e.g. Fractions, Percentages">
            <TagInput id="l-topics" value={topics} onChange={setTopics} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Duration (min)" htmlFor="l-dur">
              <Input id="l-dur" type="number" min={0} max={600} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
            <Field label="XP reward" htmlFor="l-xp">
              <Input id="l-xp" type="number" min={0} max={500} value={xp} onChange={(e) => setXp(e.target.value)} />
            </Field>
            {editing && modules.length > 1 ? (
              <Field label="Level" htmlFor="l-mod">
                <Select id="l-mod" value={targetModule} onChange={(e) => setTargetModule(e.target.value)}>
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div />
            )}
          </div>
          <label htmlFor="l-preview" className="flex items-center gap-3 text-sm">
            <Checkbox id="l-preview" checked={preview} onCheckedChange={(v) => setPreview(v === true)} />
            Mark as a free preview on the course page
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save lesson" : "Add lesson"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
