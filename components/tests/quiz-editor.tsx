"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  Circle,
  Copy,
  ListChecks,
  Plus,
  Save,
  Settings2,
  Square,
  SquareCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { QuizEditorData, QuizResults } from "@/lib/queries/quiz";
import { api, ClientApiError } from "@/lib/client/api";
import { questionInputSchema, type QuestionInput } from "@/lib/schemas/quiz";
import { cn, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { EmptyState, StatCard, Table, TBody, TD, TH, THead, TR } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TagInput, toLocalInput } from "@/components/ui/tag-input";

type Q = QuestionInput & { key: string };
type QType = QuestionInput["type"];

const TYPE_LABEL: Record<QType, string> = {
  single: "Multiple choice (one answer)",
  multiple: "Multiple choice (many answers)",
  true_false: "True / False",
  short_text: "Short answer",
  numeric: "Numeric",
};

let keySeq = 0;
const newKey = () => `q${Date.now().toString(36)}${(keySeq++).toString(36)}`;

function blank(type: QType): Q {
  const base = { key: newKey(), type, text: "", imageUrl: "", marks: 1, explanation: "", topics: [], acceptedAnswers: [], numericAnswer: null, tolerance: 0 };
  if (type === "true_false") return { ...base, options: [{ text: "True" }, { text: "False" }], correct: [0] };
  if (type === "single" || type === "multiple") return { ...base, options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }], correct: [] };
  return { ...base, options: [], correct: [] };
}

type Props = { data: QuizEditorData; results: QuizResults; backHref: string };

export function QuizEditor({ data, results, backHref }: Props) {
  const router = useRouter();
  const [settings, setSettings] = useState({
    ...data.settings,
    availableFrom: toLocalInput(data.settings.availableFrom),
    dueDate: toLocalInput(data.settings.dueDate),
  });
  const [questions, setQuestions] = useState<Q[]>(() => data.questions.map((q) => ({ ...q, key: q.id })));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const exam = data.kind === "exam";

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const errors = useMemo(
    () =>
      Object.fromEntries(
        questions.map((q) => {
          const r = questionInputSchema.safeParse(q);
          return [q.key, r.success ? null : (r.error.issues[0]?.message ?? "Invalid question")];
        }),
      ) as Record<string, string | null>,
    [questions],
  );
  const invalidCount = Object.values(errors).filter(Boolean).length;
  const totalMarks = questions.reduce((n, q) => n + Number(q.marks || 0), 0);

  const update = (key: string, patch: Partial<Q>) => {
    setQuestions((qs) => qs.map((q) => (q.key === key ? { ...q, ...patch } : q)));
    setDirty(true);
  };
  const setS = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K]) => {
    setSettings((s) => ({ ...s, [k]: v }));
    setDirty(true);
  };
  const add = (type: QType) => {
    setQuestions((qs) => [...qs, blank(type)]);
    setDirty(true);
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 50);
  };
  const move = (i: number, dir: -1 | 1) => {
    setQuestions((qs) => {
      const next = qs.slice();
      const j = i + dir;
      if (j < 0 || j >= next.length) return qs;
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });
    setDirty(true);
  };

  async function save() {
    if (invalidCount) return toast.error(`Fix ${invalidCount} question${invalidCount === 1 ? "" : "s"} before saving`);
    setSaving(true);
    try {
      await api(`/api/teacher/quizzes/${data.id}`, {
        method: "PUT",
        json: {
          settings: {
            ...settings,
            availableFrom: settings.availableFrom ? new Date(settings.availableFrom).toISOString() : null,
            dueDate: settings.dueDate ? new Date(settings.dueDate).toISOString() : null,
          },
          questions: questions.map((q) => { const { key, ...rest } = q; void key; return rest; }),
        },
      });
      setDirty(false);
      toast.success("Test saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save the test");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Link href={backHref} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> Back to course builder
      </Link>

      <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-[#C2410C] to-[#F97316] p-6 text-white shadow-lift sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Badge className="bg-white/20 text-white">{exam ? "Test / Exam" : "Practice quiz"}</Badge>
          <h1 className="t-page mt-2">{settings.title}</h1>
          <p className="mt-1 text-sm text-white/80">
            {data.courseTitle} · {questions.length} questions · {totalMarks} marks
            {settings.timeLimitMinutes ? ` · ${settings.timeLimitMinutes} min` : " · untimed"}
          </p>
        </div>
        <Button onClick={() => void save()} loading={saving} className="bg-white text-[#C2410C] hover:bg-white/90" disabled={!dirty && !saving}>
          <Save /> {dirty ? "Save changes" : "Saved"}
        </Button>
      </div>

      {data.attemptCount > 0 && (
        <p className="mb-6 flex items-start gap-2 rounded-2xl border border-warning/40 bg-warning-soft/60 px-4 py-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          {data.attemptCount} attempt{data.attemptCount === 1 ? " has" : "s have"} already been made. Edits apply to future attempts; past scores are kept as they were.
        </p>
      )}

      <Tabs defaultValue="questions">
        <TabsList>
          <TabsTrigger value="questions"><ListChecks /> Questions ({questions.length})</TabsTrigger>
          <TabsTrigger value="settings"><Settings2 /> Settings</TabsTrigger>
          <TabsTrigger value="results"><BarChart3 /> Results ({results.stats.attempts})</TabsTrigger>
        </TabsList>

        {/* ── Questions ─────────────────────────────────────────────── */}
        <TabsContent value="questions">
          {questions.length === 0 && <EmptyState icon={<ListChecks />} title="No questions yet" description="Add your first question below." className="mb-6" />}
          <ol className="flex flex-col gap-4">
            {questions.map((q, i) => (
              <li key={q.key}>
                <QuestionCard
                  q={q}
                  index={i}
                  count={questions.length}
                  error={errors[q.key] ?? null}
                  onChange={(patch) => update(q.key, patch)}
                  onMove={(dir) => move(i, dir)}
                  onDuplicate={() => {
                    setQuestions((qs) => [...qs.slice(0, i + 1), { ...q, id: undefined, key: newKey(), options: (q.options ?? []).map((o) => ({ text: o.text })) }, ...qs.slice(i + 1)]);
                    setDirty(true);
                  }}
                  onDelete={() => {
                    setQuestions((qs) => qs.filter((x) => x.key !== q.key));
                    setDirty(true);
                  }}
                />
              </li>
            ))}
          </ol>

          <div className="mt-6 rounded-2xl border-2 border-dashed border-primary/30 bg-primary-soft/30 p-5">
            <p className="mb-3 text-sm font-semibold">Add a question</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(TYPE_LABEL) as QType[]).map((t) => (
                <Button key={t} variant="secondary" size="sm" onClick={() => add(t)}>
                  <Plus /> {TYPE_LABEL[t]}
                </Button>
              ))}
            </div>
          </div>

          <div className="sticky bottom-4 z-10 mt-6 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 p-3 shadow-lift backdrop-blur">
            <p className="pl-2 text-sm text-muted">
              {questions.length} questions · {totalMarks} marks
              {invalidCount > 0 && <span className="ml-2 font-semibold text-danger">· {invalidCount} need attention</span>}
            </p>
            <Button onClick={() => void save()} loading={saving} disabled={!dirty && !saving}>
              <Save /> {dirty ? "Save changes" : "Saved"}
            </Button>
          </div>
        </TabsContent>

        {/* ── Settings ──────────────────────────────────────────────── */}
        <TabsContent value="settings">
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <h2 className="text-lg font-bold">General</h2>
              <Field label="Title" htmlFor="qs-title" required>
                <Input id="qs-title" value={settings.title} onChange={(e) => setS("title", e.target.value)} />
              </Field>
              <Field label="Instructions" htmlFor="qs-ins" hint="Shown before the learner starts.">
                <Textarea id="qs-ins" value={settings.instructions} onChange={(e) => setS("instructions", e.target.value)} className="min-h-[120px]" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Opens (optional)" htmlFor="qs-from">
                  <Input id="qs-from" type="datetime-local" value={settings.availableFrom} onChange={(e) => setS("availableFrom", e.target.value)} />
                </Field>
                <Field label="Due date (optional)" htmlFor="qs-due" hint={exam ? "Exams close at the due date." : "Shown on calendars."}>
                  <Input id="qs-due" type="datetime-local" value={settings.dueDate} onChange={(e) => setS("dueDate", e.target.value)} />
                </Field>
              </div>
            </section>
            <section className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <h2 className="text-lg font-bold">Rules &amp; grading</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Time limit (minutes)" htmlFor="qs-time" hint="0 = untimed">
                  <Input id="qs-time" type="number" min={0} max={600} value={settings.timeLimitMinutes} onChange={(e) => setS("timeLimitMinutes", Number(e.target.value))} />
                </Field>
                <Field label="Attempts allowed" htmlFor="qs-att" hint="0 = unlimited">
                  <Input id="qs-att" type="number" min={0} max={50} value={settings.attemptsAllowed} onChange={(e) => setS("attemptsAllowed", Number(e.target.value))} />
                </Field>
                <Field label="Pass mark (%)" htmlFor="qs-pass">
                  <Input id="qs-pass" type="number" min={0} max={100} value={settings.passPercent} onChange={(e) => setS("passPercent", Number(e.target.value))} />
                </Field>
                <Field label="Negative marks per wrong answer" htmlFor="qs-neg" hint="e.g. 0.25. Unanswered = 0.">
                  <Input id="qs-neg" type="number" min={0} max={10} step="0.25" value={settings.negativeMarks} onChange={(e) => setS("negativeMarks", Number(e.target.value))} />
                </Field>
              </div>
              <Field label="Show correct answers & explanations" htmlFor="qs-show">
                <Select id="qs-show" value={settings.showAnswers} onChange={(e) => setS("showAnswers", e.target.value as typeof settings.showAnswers)}>
                  <option value="immediately">Right after each attempt</option>
                  <option value="after_submit">After submission</option>
                  <option value="after_due">After the due date</option>
                  <option value="never">Never (score only)</option>
                </Select>
              </Field>
              <label className="flex items-center gap-3 text-sm">
                <Checkbox checked={settings.shuffleQuestions} onCheckedChange={(v) => setS("shuffleQuestions", v === true)} /> Shuffle question order for each learner
              </label>
              <label className="flex items-center gap-3 text-sm">
                <Checkbox checked={settings.shuffleOptions} onCheckedChange={(v) => setS("shuffleOptions", v === true)} /> Shuffle answer options
              </label>
              <Button onClick={() => void save()} loading={saving} disabled={!dirty && !saving} className="self-start">
                <Save /> Save settings
              </Button>
            </section>
          </div>
        </TabsContent>

        {/* ── Results ───────────────────────────────────────────────── */}
        <TabsContent value="results">
          <ResultsView results={results} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function QuestionCard({
  q,
  index,
  count,
  error,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
}: {
  q: Q;
  index: number;
  count: number;
  error: string | null;
  onChange: (patch: Partial<Q>) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const choice = q.type === "single" || q.type === "multiple" || q.type === "true_false";
  const options = q.options ?? [];
  const correct = q.correct ?? [];

  const toggleCorrect = (i: number) => {
    if (q.type === "multiple") onChange({ correct: correct.includes(i) ? correct.filter((x) => x !== i) : [...correct, i].sort() });
    else onChange({ correct: [i] });
  };
  const changeType = (type: QType) => {
    const fresh = blank(type);
    onChange({ type, options: choice && (type === "single" || type === "multiple") ? options : fresh.options, correct: type === "multiple" ? correct : fresh.correct });
  };

  return (
    <article className={cn("rounded-2xl border bg-surface shadow-soft", error ? "border-danger/40" : "border-border")}>
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-fg">{index + 1}</span>
        <Select value={q.type} onChange={(e) => changeType(e.target.value as QType)} className="h-9 w-auto rounded-full text-sm" aria-label="Question type">
          {(Object.keys(TYPE_LABEL) as QType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-muted">
          Marks
          <Input type="number" min={0} max={100} step="0.5" value={q.marks} onChange={(e) => onChange({ marks: Number(e.target.value) })} className="h-9 w-20" />
        </label>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up"><ArrowUp /></Button>
          <Button variant="ghost" size="icon-sm" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move down"><ArrowDown /></Button>
          <Button variant="ghost" size="icon-sm" onClick={onDuplicate} aria-label="Duplicate"><Copy /></Button>
          <Button variant="ghost" size="icon-sm" onClick={onDelete} aria-label="Delete question"><Trash2 /></Button>
        </div>
      </header>

      <div className="flex flex-col gap-4 p-5">
        <Textarea value={q.text} onChange={(e) => onChange({ text: e.target.value })} placeholder="Type the question…" className="min-h-[80px]" aria-label={`Question ${index + 1} text`} />

        {choice && (
          <div className="flex flex-col gap-2">
            <Label>Options — click the {q.type === "multiple" ? "boxes" : "circle"} to mark the correct answer{q.type === "multiple" ? "s" : ""}</Label>
            {options.map((o, oi) => {
              const isCorrect = correct.includes(oi);
              const Icon = q.type === "multiple" ? (isCorrect ? SquareCheck : Square) : isCorrect ? CheckCircle2 : Circle;
              return (
                <div key={oi} className={cn("flex items-center gap-2 rounded-xl border p-1.5 pl-2", isCorrect ? "border-success bg-success-soft/60" : "border-border")}>
                  <button type="button" onClick={() => toggleCorrect(oi)} aria-pressed={isCorrect} aria-label={`Mark option ${oi + 1} correct`} className={cn("rounded-md p-1", isCorrect ? "text-success" : "text-muted hover:text-text")}>
                    <Icon className="size-5" />
                  </button>
                  <span className="w-5 text-sm font-semibold text-muted">{String.fromCharCode(65 + oi)}</span>
                  <input
                    value={o.text}
                    onChange={(e) => onChange({ options: options.map((x, xi) => (xi === oi ? { ...x, text: e.target.value } : x)) })}
                    disabled={q.type === "true_false"}
                    placeholder={`Option ${oi + 1}`}
                    aria-label={`Option ${oi + 1}`}
                    className="h-9 flex-1 bg-transparent text-sm outline-none disabled:opacity-80"
                  />
                  {q.type !== "true_false" && options.length > 2 && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove option ${oi + 1}`}
                      onClick={() =>
                        onChange({
                          options: options.filter((_, xi) => xi !== oi),
                          correct: correct.filter((x) => x !== oi).map((x) => (x > oi ? x - 1 : x)),
                        })
                      }
                    >
                      <X />
                    </Button>
                  )}
                </div>
              );
            })}
            {q.type !== "true_false" && options.length < 10 && (
              <Button variant="ghost" size="sm" className="self-start" onClick={() => onChange({ options: [...options, { text: "" }] })}>
                <Plus /> Add option
              </Button>
            )}
          </div>
        )}

        {q.type === "short_text" && (
          <Field label="Accepted answers" htmlFor={`acc-${q.key}`} hint="Matching ignores capital letters and extra spaces. Press Enter after each answer.">
            <TagInput id={`acc-${q.key}`} value={q.acceptedAnswers ?? []} onChange={(v) => onChange({ acceptedAnswers: v })} max={20} placeholder="e.g. photosynthesis" />
          </Field>
        )}

        {q.type === "numeric" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Correct answer" htmlFor={`num-${q.key}`}>
              <Input id={`num-${q.key}`} type="number" step="any" value={q.numericAnswer ?? ""} onChange={(e) => onChange({ numericAnswer: e.target.value === "" ? null : Number(e.target.value) })} />
            </Field>
            <Field label="Tolerance (±)" htmlFor={`tol-${q.key}`} hint="0 = exact match">
              <Input id={`tol-${q.key}`} type="number" min={0} step="any" value={q.tolerance ?? 0} onChange={(e) => onChange({ tolerance: Number(e.target.value) })} />
            </Field>
          </div>
        )}

        <details className="rounded-xl bg-surface-2/60 p-3">
          <summary className="cursor-pointer text-sm font-medium text-muted">Explanation, topics &amp; image</summary>
          <div className="mt-3 flex flex-col gap-4">
            <Field label="Explanation (shown when answers are revealed)" htmlFor={`exp-${q.key}`}>
              <Textarea id={`exp-${q.key}`} value={q.explanation ?? ""} onChange={(e) => onChange({ explanation: e.target.value })} className="min-h-[70px]" />
            </Field>
            <Field label="Topic tags (feed weak-topic analysis)" htmlFor={`top-${q.key}`} hint="Leave empty to use the lesson's topics.">
              <TagInput id={`top-${q.key}`} value={q.topics ?? []} onChange={(v) => onChange({ topics: v })} />
            </Field>
            <Field label="Image URL (optional, https)" htmlFor={`img-${q.key}`}>
              <Input id={`img-${q.key}`} value={q.imageUrl ?? ""} onChange={(e) => onChange({ imageUrl: e.target.value })} placeholder="https://…" />
            </Field>
          </div>
        </details>

        {error && (
          <p className="flex items-center gap-2 text-sm text-danger" role="alert">
            <AlertTriangle className="size-4" aria-hidden /> {error}
          </p>
        )}
      </div>
    </article>
  );
}

function ResultsView({ results }: { results: QuizResults }) {
  const s = results.stats;
  if (!results.attempts.length) return <EmptyState icon={<BarChart3 />} title="No attempts yet" description="Results appear here as soon as learners submit." />;
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <StatCard label="Submitted attempts" value={s.attempts} />
        <StatCard label="Learners" value={s.learners} />
        <StatCard label="Average" value={s.average != null ? `${s.average}%` : "—"} />
        <StatCard label="Pass rate" value={s.passRate != null ? `${s.passRate}%` : "—"} />
        <StatCard label="Highest" value={s.highest != null ? `${s.highest}%` : "—"} />
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card" aria-labelledby="qa">
        <h2 id="qa" className="mb-1 text-lg font-bold">Question analysis</h2>
        <p className="mb-4 text-sm text-muted">Share of submitted attempts that answered each question correctly. Low numbers point to tricky questions or topics to reteach.</p>
        <ul className="flex flex-col gap-3">
          {results.questions.map((q) => (
            <li key={q.id} className="grid gap-2 sm:grid-cols-[1fr_220px] sm:items-center">
              <span className="truncate text-sm">{q.text}</span>
              <span className="flex items-center gap-2">
                <Progress value={q.correctRate ?? 0} size="sm" tone={q.correctRate != null && q.correctRate < 40 ? "accent" : "brand"} />
                <span className="w-10 text-right text-xs font-semibold tabular-nums">{q.correctRate != null ? `${q.correctRate}%` : "—"}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-card" aria-labelledby="att">
        <h2 id="att" className="mb-4 text-lg font-bold">Attempts</h2>
        <Table>
          <THead>
            <tr>
              <TH>Learner</TH>
              <TH>Attempt</TH>
              <TH>Score</TH>
              <TH>Result</TH>
              <TH>Time taken</TH>
              <TH>Submitted</TH>
            </tr>
          </THead>
          <TBody>
            {results.attempts.map((a) => (
              <TR key={a.id}>
                <TD>
                  <p className="font-medium">{a.student.name}</p>
                  <p className="font-mono text-xs text-muted">{a.student.learnerId}</p>
                </TD>
                <TD>#{a.attemptNumber}</TD>
                <TD className="tabular-nums">{a.status === "submitted" ? `${a.score}/${a.maxScore} (${a.percent}%)` : "—"}</TD>
                <TD>
                  {a.status === "in_progress" ? (
                    <Badge variant="warning">In progress</Badge>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={a.passed ? "success" : "danger"}>{a.passed ? "Passed" : "Not passed"}</Badge>
                      {a.autoSubmitted && <Badge variant="outline">Auto-submitted</Badge>}
                    </div>
                  )}
                </TD>
                <TD className="tabular-nums text-muted">{a.durationMinutes != null ? `${a.durationMinutes} min` : "—"}</TD>
                <TD className="whitespace-nowrap text-muted">{a.submittedAt ? formatDate(a.submittedAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—"}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </section>
    </div>
  );
}
