"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Clock, Eraser, LayoutGrid, Loader2, Send, X } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AttemptView } from "@/lib/queries/quiz";
import { api, ClientApiError } from "@/lib/client/api";
import { celebrateBadges } from "@/lib/client/celebrate";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type Answer = { optionIds: string[]; text: string };
type Status = "answered" | "answered-marked" | "marked" | "not-answered" | "not-visited";

const STATUS_STYLE: Record<Status, string> = {
  answered: "bg-success text-white border-success",
  "answered-marked": "bg-primary text-primary-fg border-primary ring-2 ring-success ring-offset-1 ring-offset-surface",
  marked: "bg-primary text-primary-fg border-primary",
  "not-answered": "bg-danger-soft text-danger border-danger/40",
  "not-visited": "bg-surface text-muted border-border",
};
const STATUS_LABEL: Record<Status, string> = {
  answered: "Answered",
  "answered-marked": "Answered & marked",
  marked: "Marked for review",
  "not-answered": "Not answered",
  "not-visited": "Not visited",
};

function fmt(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(s).padStart(2, "0")}`;
}

/** Standard exam interface with server-timed deadline, palette, mark-for-review and autosave. */
export function TestRunner({ attempt }: { attempt: AttemptView }) {
  const router = useRouter();
  const questions = attempt.questions;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(attempt.answers.map((a) => [a.questionId, { optionIds: a.optionIds, text: a.text }])),
  );
  const [flagged, setFlagged] = useState<Set<string>>(() => new Set(attempt.flagged));
  const [visited, setVisited] = useState<Set<string>>(() => new Set([questions[0]?.id ?? "", ...attempt.answers.map((a) => a.questionId)]));
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const offset = useMemo(() => new Date(attempt.serverNow).getTime() - Date.now(), [attempt.serverNow]);
  const deadline = attempt.deadlineAt ? new Date(attempt.deadlineAt).getTime() : null;
  const [remaining, setRemaining] = useState(() => (deadline ? deadline - (Date.now() + offset) : null));
  const submittedRef = useRef(false);
  const warned = useRef<Set<number>>(new Set());

  const q = questions[index]!;
  const answerOf = (id: string): Answer => answers[id] ?? { optionIds: [], text: "" };
  const isAnswered = (id: string) => {
    const a = answerOf(id);
    return a.optionIds.length > 0 || a.text.trim() !== "";
  };
  const statusOf = useCallback(
    (id: string): Status => {
      const a = answers[id];
      const answered = !!a && (a.optionIds.length > 0 || a.text.trim() !== "");
      const marked = flagged.has(id);
      if (answered && marked) return "answered-marked";
      if (marked) return "marked";
      if (answered) return "answered";
      return visited.has(id) ? "not-answered" : "not-visited";
    },
    [answers, flagged, visited],
  );

  const payload = useCallback(
    () => ({
      answers: Object.entries(answers).map(([questionId, a]) => ({ questionId, optionIds: a.optionIds, text: a.text })),
      flagged: [...flagged],
    }),
    [answers, flagged],
  );

  // ── Autosave (debounced) ────────────────────────────────────────────
  const save = useCallback(async () => {
    if (submittedRef.current) return;
    setSaveState("saving");
    try {
      await api(`/api/student/attempts/${attempt.id}`, { method: "PATCH", json: payload() });
      setSaveState("saved");
    } catch (err) {
      if (err instanceof ClientApiError && err.code === "ATTEMPT_CLOSED") {
        submittedRef.current = true;
        toast.info(err.message);
        router.refresh();
        return;
      }
      setSaveState("error");
    }
  }, [attempt.id, payload, router]);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSaveState("dirty");
    const t = setTimeout(() => void save(), 1200);
    return () => clearTimeout(t);
  }, [answers, flagged, save]);

  // ── Submit ──────────────────────────────────────────────────────────
  const submit = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const res = await api<{ percent: number; passed: boolean; xpGained: number; badges: { key: string; name: string; description: string }[] }>(
          `/api/student/attempts/${attempt.id}/submit`,
          { method: "POST", json: payload() },
        );
        toast.success(auto ? "Time's up — your test was submitted." : "Test submitted!", {
          description: `${res.percent}% · ${res.passed ? "Passed" : "Not passed"}${res.xpGained ? ` · +${res.xpGained} XP` : ""}`,
        });
        celebrateBadges(res.badges);
        router.refresh();
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        toast.error(err instanceof ClientApiError ? err.message : "Couldn't submit. Check your connection and try again.");
      }
    },
    [attempt.id, payload, router],
  );

  // ── Timer ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!deadline) return;
    const id = window.setInterval(() => {
      const left = deadline - (Date.now() + offset);
      setRemaining(left);
      for (const mins of [5, 1]) {
        if (left <= mins * 60_000 && left > 0 && !warned.current.has(mins)) {
          warned.current.add(mins);
          toast.warning(`${mins} minute${mins === 1 ? "" : "s"} left`);
        }
      }
      if (left <= 0) {
        window.clearInterval(id);
        void submit(true);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [deadline, offset, submit]);

  // Warn before leaving mid-test.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (submittedRef.current) return;
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  // ── Navigation & answering ─────────────────────────────────────────
  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(questions.length - 1, i));
    setIndex(next);
    setVisited((v) => new Set(v).add(questions[next]!.id));
    setPaletteOpen(false);
  };
  const setAnswer = (id: string, a: Answer) => setAnswers((prev) => ({ ...prev, [id]: a }));
  const choose = (optionId: string) => {
    const a = answerOf(q.id);
    if (q.type === "multiple") {
      setAnswer(q.id, { ...a, optionIds: a.optionIds.includes(optionId) ? a.optionIds.filter((x) => x !== optionId) : [...a.optionIds, optionId] });
    } else setAnswer(q.id, { ...a, optionIds: [optionId] });
  };
  const toggleFlag = (id: string) =>
    setFlagged((f) => {
      const next = new Set(f);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Keyboard: 1–9 choose option; ← → move.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || confirmOpen) return;
      if (e.key === "ArrowRight") goTo(index + 1);
      else if (e.key === "ArrowLeft") goTo(index - 1);
      else if (/^[1-9]$/.test(e.key) && q.options.length) {
        const opt = q.options[Number(e.key) - 1];
        if (opt) choose(opt.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const counts = useMemo(() => {
    const c: Record<Status, number> = { answered: 0, "answered-marked": 0, marked: 0, "not-answered": 0, "not-visited": 0 };
    for (const x of questions) c[statusOf(x.id)] += 1;
    return c;
  }, [questions, statusOf]);
  const answeredTotal = counts.answered + counts["answered-marked"];
  const low = remaining != null && remaining <= 120_000;

  const palette = (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5">
        {questions.map((x, i) => (
          <button
            key={x.id}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Question ${i + 1}: ${STATUS_LABEL[statusOf(x.id)]}`}
            aria-current={i === index ? "step" : undefined}
            className={cn(
              "flex aspect-square items-center justify-center rounded-lg border text-sm font-semibold transition-transform hover:scale-105",
              STATUS_STYLE[statusOf(x.id)],
              i === index && "outline outline-2 outline-offset-2 outline-text",
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-1.5 text-xs">
        {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span className={cn("size-4 rounded border", STATUS_STYLE[s])} aria-hidden /> {STATUS_LABEL[s]}
            <span className="ml-auto font-semibold tabular-nums">{counts[s]}</span>
          </li>
        ))}
      </ul>
      <Button variant="brand" block onClick={() => setConfirmOpen(true)} disabled={submitting}>
        <Send /> Submit test
      </Button>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 sm:px-6">
          <LogoMark />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{attempt.title}</p>
            <p className="text-xs text-muted">
              Attempt {attempt.attemptNumber} · {answeredTotal}/{questions.length} answered ·{" "}
              {saveState === "saving" ? (
                <span className="inline-flex items-center gap-1"><Loader2 className="size-3 animate-spin" /> Saving…</span>
              ) : saveState === "error" ? (
                <span className="text-danger">Not saved — retrying on next change</span>
              ) : saveState === "dirty" ? (
                "Unsaved changes"
              ) : (
                <span className="text-success">All changes saved</span>
              )}
            </p>
          </div>
          {remaining != null && (
            <div
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-base font-bold tabular-nums",
                low ? "animate-pulse border-danger bg-danger-soft text-danger" : "border-primary/30 bg-primary-soft text-primary",
              )}
              role="timer"
              aria-live="off"
              aria-label="Time remaining"
            >
              <Clock className="size-4" aria-hidden /> {fmt(remaining)}
            </div>
          )}
          <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setPaletteOpen(true)}>
            <LayoutGrid /> <span className="hidden sm:inline">Questions</span>
          </Button>
          <Button variant="brand" size="sm" className="hidden lg:inline-flex" onClick={() => setConfirmOpen(true)} disabled={submitting}>
            <Send /> Submit
          </Button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1320px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_300px]">
        <main id="main" className="flex min-w-0 flex-col gap-4">
          <section className="rounded-2xl border border-border bg-surface shadow-soft" aria-labelledby="q-text">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
              <p className="text-sm font-semibold text-primary">
                Question {index + 1} <span className="font-normal text-muted">of {questions.length}</span>
              </p>
              <p className="text-xs text-muted">
                {q.marks} mark{q.marks === 1 ? "" : "s"}
                {attempt.negativeMarks > 0 && ` · −${attempt.negativeMarks} if wrong`}
                {q.type === "multiple" && " · select all that apply"}
              </p>
            </div>
            <div className="p-6">
              <h1 id="q-text" className="whitespace-pre-wrap text-lg font-semibold leading-relaxed">
                {q.text}
              </h1>
              {q.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={q.imageUrl} alt="" className="mt-4 max-h-80 rounded-xl border border-border object-contain" />
              )}

              <div className="mt-6">
                {q.options.length > 0 ? (
                  <div className="flex flex-col gap-3" role={q.type === "multiple" ? "group" : "radiogroup"} aria-labelledby="q-text">
                    {q.options.map((o, i) => {
                      const selected = answerOf(q.id).optionIds.includes(o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          role={q.type === "multiple" ? "checkbox" : "radio"}
                          aria-checked={selected}
                          onClick={() => choose(o.id)}
                          className={cn(
                            "flex items-center gap-4 rounded-xl border-2 px-4 py-3.5 text-left transition-colors",
                            selected ? "border-primary bg-primary-soft" : "border-border hover:border-primary/40 hover:bg-surface-2",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center border-2 text-sm font-bold",
                              q.type === "multiple" ? "rounded-lg" : "rounded-full",
                              selected ? "border-primary bg-primary text-primary-fg" : "border-border text-muted",
                            )}
                          >
                            {selected ? <CheckCircle2 className="size-4" /> : String.fromCharCode(65 + i)}
                          </span>
                          <span className="text-[15px]">{o.text}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <Input
                    value={answerOf(q.id).text}
                    onChange={(e) => setAnswer(q.id, { optionIds: [], text: e.target.value })}
                    placeholder={q.type === "numeric" ? "Enter a number" : "Type your answer"}
                    inputMode={q.type === "numeric" ? "decimal" : "text"}
                    aria-label="Your answer"
                    className="max-w-md text-base"
                    autoFocus
                  />
                )}
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-4 shadow-soft">
            <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
              <ChevronLeft /> Previous
            </Button>
            <Button variant="ghost" onClick={() => setAnswer(q.id, { optionIds: [], text: "" })} disabled={!isAnswered(q.id)}>
              <Eraser /> Clear response
            </Button>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button
                variant="soft"
                onClick={() => {
                  if (!flagged.has(q.id)) toggleFlag(q.id);
                  if (index < questions.length - 1) goTo(index + 1);
                }}
              >
                <Bookmark /> Mark for review & next
              </Button>
              {flagged.has(q.id) && (
                <Button variant="ghost" onClick={() => toggleFlag(q.id)}>
                  <X /> Unmark
                </Button>
              )}
              <Button
                onClick={() => {
                  if (index < questions.length - 1) goTo(index + 1);
                  else setConfirmOpen(true);
                }}
              >
                {index < questions.length - 1 ? (
                  <>
                    Save & next <ChevronRight />
                  </>
                ) : (
                  <>
                    Save & finish <Send />
                  </>
                )}
              </Button>
            </div>
          </div>
        </main>

        <aside className="hidden lg:block" aria-label="Question palette">
          <div className="sticky top-24 rounded-2xl border border-border bg-surface p-5 shadow-card">
            <p className="mb-4 text-sm font-semibold">Question palette</p>
            {palette}
          </div>
        </aside>
      </div>

      {paletteOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setPaletteOpen(false)} aria-hidden />
          <aside className="fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-lift lg:hidden" aria-label="Question palette">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold">Question palette</p>
              <Button variant="ghost" size="icon-sm" onClick={() => setPaletteOpen(false)} aria-label="Close">
                <X />
              </Button>
            </div>
            {palette}
          </aside>
        </>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your test?</DialogTitle>
            <DialogDescription>You can&rsquo;t change your answers after submitting.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-success-soft p-3">
              <p className="text-2xl font-bold text-success">{answeredTotal}</p>
              <p className="text-xs text-muted">Answered</p>
            </div>
            <div className="rounded-xl bg-danger-soft p-3">
              <p className="text-2xl font-bold text-danger">{questions.length - answeredTotal}</p>
              <p className="text-xs text-muted">Not answered</p>
            </div>
            <div className="rounded-xl bg-primary-soft p-3">
              <p className="text-2xl font-bold text-primary">{counts.marked + counts["answered-marked"]}</p>
              <p className="text-xs text-muted">Marked</p>
            </div>
          </div>
          {questions.length - answeredTotal > 0 && (
            <p className="flex items-center gap-2 text-sm text-warning">
              <AlertTriangle className="size-4" aria-hidden /> You have unanswered questions.
            </p>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Keep working
            </Button>
            <Button variant="brand" loading={submitting} onClick={() => void submit(false)}>
              <Send /> Submit now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
