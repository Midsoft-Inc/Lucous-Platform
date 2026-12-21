"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Check, CheckCircle2, Circle, HelpCircle, Play, RotateCcw, Star, Volume2, X, type LucideIcon } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { ACTIVITY_GAME_ROUNDS } from "@/lib/activities";
import { cn } from "@/lib/utils";

/** Props every built-in activity receives from the player. */
export type ActivityProps = {
  /** Games: report the final score once per play. */
  onScore: (score: number, maxScore: number) => void;
  /** Simulations: the learner has explored everything. */
  onComplete: () => void;
};

// ── Helpers ───────────────────────────────────────────────────────────
export const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;
export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
/** `count` distinct numbers in [min, max] that include `answer`, shuffled. */
export function numberChoices(answer: number, count: number, min: number, max: number): number[] {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < Math.min(count, max - min + 1) && guard++ < 200) {
    const near = answer + rand(-3, 3);
    set.add(near >= min && near <= max && guard < 100 ? near : rand(min, max));
  }
  return shuffle([...set]);
}

const COLORS = ["#C2410C", "#EA580C", "#F97316", "#FDBA74", "#22C55E", "#F59E0B"];
export function burst() {
  confetti({ particleCount: 90, spread: 80, origin: { y: 0.5 }, colors: COLORS, disableForReducedMotion: true });
}

/** Reads text aloud with the browser's speech engine (Indian English when available). */
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === "en-IN") ?? null;
  if (voice) u.voice = voice;
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text, className }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#C2410C] shadow-sm transition hover:scale-105 hover:bg-white", className)}
      aria-label="Read aloud"
      title="Read aloud"
    >
      <Volume2 className="size-4" aria-hidden />
    </button>
  );
}

/** Big, friendly answer button used by most games. */
export function ChoiceButton({
  children,
  onClick,
  disabled,
  state,
  className,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  state?: "right" | "wrong" | null;
  className?: string;
  label?: string;
}) {
  return (
    <motion.button
      type="button"
      whileHover={disabled ? undefined : { y: -3, scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      animate={state === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : state === "right" ? { scale: [1, 1.12, 1] } : {}}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "flex min-h-16 min-w-16 items-center justify-center rounded-2xl border-2 bg-white px-4 py-3 text-2xl font-bold text-[#1C1917] shadow-[0_6px_0_rgba(234,88,12,0.18)] transition-colors sm:text-3xl",
        state === "right" && "border-[#22C55E] bg-[#DCFCE7]",
        state === "wrong" && "border-[#EF4444] bg-[#FEE2E2]",
        !state && "border-[#FED7AA] hover:border-[#F97316]",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

/** The bright game "screen" every activity is drawn on. */
export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex min-h-[460px] w-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFF7ED] via-[#FFFBF5] to-[#FFEDD5] text-[#1C1917] shadow-lift ring-1 ring-[#FED7AA]",
        className,
      )}
      style={{ fontFamily: "var(--font-sans)" }}
    >
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[#FDBA74]/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-64 rounded-full bg-[#22C55E]/12 blur-3xl" />
      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  );
}

export function Intro({ meta, icon: Icon, cta, onStart }: { meta: ActivityMeta; icon: LucideIcon; cta: string; onStart: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-8 text-center">
      <motion.div
        initial={{ scale: 0.6, rotate: -10, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 14 }}
        className="flex size-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#F97316] to-[#C2410C] shadow-[0_12px_30px_rgba(234,88,12,0.35)]"
        aria-hidden
      >
        <Icon className="size-10 text-white" strokeWidth={2} />
      </motion.div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#EA580C]">{meta.kind === "game" ? "Game" : "Simulation"}</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{meta.title}</h2>
      </div>
      <div className="w-full max-w-md rounded-2xl bg-white/80 p-5 text-left shadow-sm ring-1 ring-[#FFEDD5]">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-bold">How to play</p>
          <SpeakButton text={`${meta.title}. ${meta.instructions.join(" ")}`} />
        </div>
        <ol className="flex flex-col gap-2">
          {meta.instructions.map((step, i) => (
            <li key={step} className="flex gap-3 text-sm leading-relaxed">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-xs font-bold text-[#C2410C]">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onStart}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#EA580C] to-[#F97316] px-8 py-3.5 text-base font-bold text-white shadow-[0_6px_0_#9A3412]"
      >
        <Play className="size-5 fill-white" aria-hidden /> {cta}
      </motion.button>
    </div>
  );
}

// ── Game shell ────────────────────────────────────────────────────────
type RoundCtx = {
  round: number;
  /** Report the learner's answer for this round. `reveal` is shown when wrong. */
  answer: (correct: boolean, reveal?: string) => void;
  locked: boolean;
};

export const PRAISE = ["Great job!", "Super!", "Well done!", "Brilliant!", "You got it!", "Awesome!"];

/**
 * Intro → 10 rounds with instant feedback → result with stars. Reports the
 * score once per play through onScore.
 */
export function GameShell({
  meta,
  icon,
  onScore,
  rounds = ACTIVITY_GAME_ROUNDS,
  children,
}: {
  meta: ActivityMeta;
  icon: LucideIcon;
  onScore: ActivityProps["onScore"];
  rounds?: number;
  children: (ctx: RoundCtx) => ReactNode;
}) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [play, setPlay] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const score = results.filter(Boolean).length;

  const answer = useCallback(
    (correct: boolean, reveal?: string) => {
      if (feedback) return;
      const next = [...results, correct];
      setResults(next);
      setFeedback({ correct, text: correct ? pick(PRAISE) : reveal ? `The answer is ${reveal}` : "Not quite!" });
      timer.current = setTimeout(
        () => {
          setFeedback(null);
          if (next.length >= rounds) {
            const s = next.filter(Boolean).length;
            setPhase("done");
            onScore(s, rounds);
            if (s / rounds >= 0.6) burst();
          } else setRound((r) => r + 1);
        },
        correct ? 900 : 1700,
      );
    },
    [feedback, results, rounds, onScore],
  );

  const start = () => {
    setResults([]);
    setRound(0);
    setFeedback(null);
    setPlay((p) => p + 1);
    setPhase("play");
  };

  return (
    <Stage>
      {phase === "intro" && <Intro meta={meta} icon={icon} cta="Start game" onStart={start} />}

      {phase === "play" && (
        <>
          <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-6">
            <div className="flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-sm font-bold shadow-sm">
              <GameIcon icon={icon} /> {meta.title}
            </div>
            <div className="flex items-center gap-2">
              <HowToPlay meta={meta} />
              <div className="flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-sm font-bold shadow-sm" aria-label={`Score ${score}`}>
                <Star className="size-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden /> {score}
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-1.5 px-4 pt-3" aria-label={`Round ${round + 1} of ${rounds}`}>
            {Array.from({ length: rounds }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2.5 w-6 rounded-full transition-colors sm:w-8",
                  i < results.length ? (results[i] ? "bg-[#22C55E]" : "bg-[#F87171]") : i === round ? "bg-[#F97316]" : "bg-[#FED7AA]",
                )}
              />
            ))}
          </div>
          <div className="relative flex flex-1 flex-col px-4 pb-6 pt-4 sm:px-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${play}-${round}`}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.25 }}
                className="flex flex-1 flex-col"
              >
                {children({ round, answer, locked: Boolean(feedback) })}
              </motion.div>
            </AnimatePresence>
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full px-6 py-3 text-lg font-bold text-white shadow-lg",
                    feedback.correct ? "bg-[#16A34A]" : "bg-[#DC2626]",
                  )}
                >
                  {feedback.correct ? <Check className="mr-1.5 inline size-5 align-[-3px]" aria-hidden /> : <X className="mr-1.5 inline size-5 align-[-3px]" aria-hidden />}
                  {feedback.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}

      {phase === "done" && <ResultScreen score={score} rounds={rounds} onReplay={start} />}
    </Stage>
  );
}

/** Stars, score and a replay button shown when a game ends. */
export function ResultScreen({ score, rounds, onReplay }: { score: number; rounds: number; onReplay: () => void }) {
  const stars = score / rounds >= 0.9 ? 3 : score / rounds >= 0.6 ? 2 : score > 0 ? 1 : 0;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-10 text-center">
      <div className="flex gap-2" aria-label={`${stars} of 3 stars`}>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2 + i * 0.2, type: "spring", stiffness: 260, damping: 12 }}
          >
            <Star className={cn("size-14", i < stars ? "fill-[#F59E0B] text-[#F59E0B]" : "fill-[#E7E5E4] text-[#FED7AA]")} aria-hidden />
          </motion.span>
        ))}
      </div>
      <div>
        <h2 className="text-3xl font-bold">{stars === 3 ? "Superstar!" : stars === 2 ? "Great work!" : "Good try!"}</h2>
        <p className="mt-2 text-lg">
          You got <strong className="text-[#C2410C]">{score}</strong> out of {rounds} right.
        </p>
        <p className="mt-1 text-sm text-[#6B7280]">{score / rounds >= 0.6 ? "Lesson complete! Your score is saved." : "Score 6 or more to complete this lesson."}</p>
      </div>
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onReplay}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#C2410C] to-[#F97316] px-7 py-3.5 text-base font-bold text-white shadow-[0_6px_0_#9A3412]"
      >
        <RotateCcw className="size-5" aria-hidden /> Play again
      </motion.button>
    </div>
  );
}

/** Prompt line with read-aloud used at the top of each round. */
export function Prompt({ children, say }: { children: ReactNode; say: string }) {
  return (
    <div className="mx-auto flex max-w-2xl items-center justify-center gap-3 text-center">
      <h3 className="text-xl font-bold leading-snug sm:text-2xl">{children}</h3>
      <SpeakButton text={say} />
    </div>
  );
}

// ── Simulation shell ──────────────────────────────────────────────────
export type Goal = { id: string; label: string };

/**
 * Intro → free exploration with a task checklist. When every task is ticked
 * the lesson is completed through onComplete (once).
 */
export function SimShell({
  meta,
  icon,
  goals,
  onComplete,
  children,
}: {
  meta: ActivityMeta;
  icon: LucideIcon;
  goals: Goal[];
  onComplete: ActivityProps["onComplete"];
  children: (mark: (goalId: string) => void) => ReactNode;
}) {
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const finished = useRef(false);

  const mark = useCallback((id: string) => {
    setDone((d) => (d.includes(id) ? d : [...d, id]));
  }, []);

  useEffect(() => {
    if (!finished.current && goals.every((g) => done.includes(g.id))) {
      finished.current = true;
      burst();
      onComplete();
    }
  }, [done, goals, onComplete]);

  const complete = goals.every((g) => done.includes(g.id));

  return (
    <Stage>
      {!started ? (
        <Intro meta={meta} icon={icon} cta="Start exploring" onStart={() => setStarted(true)} />
      ) : (
        <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6 lg:flex-row">
          <div className="flex min-w-0 flex-1 flex-col">{children(mark)}</div>
          <aside className="w-full shrink-0 rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-[#FFEDD5] lg:w-60">
            <p className="flex items-center gap-2 text-sm font-bold">
              <GameIcon icon={icon} /> Lab tasks
            </p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {goals.map((g) => {
                const ok = done.includes(g.id);
                return (
                  <li key={g.id} className={cn("flex items-start gap-2 text-sm", ok && "text-[#15803D]")}>
                    {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> : <Circle className="mt-0.5 size-4 shrink-0 text-[#FDBA74]" aria-hidden />}
                    <span className={cn(ok && "line-through decoration-2")}>{g.label}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#FFEDD5]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#FDBA74] transition-all" style={{ width: `${(done.length / goals.length) * 100}%` }} />
            </div>
            {complete && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-xl bg-[#DCFCE7] px-3 py-2 text-sm font-bold text-[#15803D]">
                <Star className="mr-1 inline size-4 fill-current align-[-2px]" aria-hidden /> Lab complete! Keep exploring as long as you like.
              </motion.p>
            )}
          </aside>
        </div>
      )}
    </Stage>
  );
}

/** Props for a single game round component (remounted every round). */
export type RoundProps = { round: number; answer: RoundCtx["answer"] };

/**
 * Single-pick answer state for a round: the first pick is final, the picked
 * wrong option shakes and the right one is highlighted.
 */
export function useChoice<T extends string | number>(correct: T, answer: RoundCtx["answer"], reveal?: string) {
  const [picked, setPicked] = useState<{ v: T } | null>(null);
  const choose = (v: T) => {
    if (picked) return;
    setPicked({ v });
    answer(v === correct, reveal ?? String(correct));
  };
  const stateFor = (v: T): "right" | "wrong" | null => (!picked ? null : v === correct ? "right" : picked.v === v ? "wrong" : null);
  return { choose, stateFor, locked: picked !== null };
}

export const NUMBER_NAMES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];

export function GameIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon className="size-4 text-[#EA580C]" aria-hidden />;
}

/** A picture used as a game object: a lucide icon in a soft coloured tile. */
export type Thing = { icon: LucideIcon; name: string; color: string };

export function ThingTile({ thing, size = "md", className }: { thing: Thing; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const box = { sm: "size-10 rounded-xl", md: "size-14 rounded-2xl", lg: "size-20 rounded-2xl", xl: "size-28 rounded-3xl" }[size];
  const ico = { sm: "size-5", md: "size-7", lg: "size-10", xl: "size-14" }[size];
  const Icon = thing.icon;
  return (
    <span
      role="img"
      aria-label={thing.name}
      className={cn("inline-flex shrink-0 items-center justify-center", box, className)}
      style={{ background: `${thing.color}1F`, color: thing.color }}
    >
      <Icon className={ico} strokeWidth={2.2} aria-hidden />
    </span>
  );
}

/** Plain coloured icon (no tile) for counting groups and scenes. */
export function ThingIcon({ thing, className }: { thing: Thing; className?: string }) {
  const Icon = thing.icon;
  return <Icon className={cn("size-9", className)} style={{ color: thing.color }} strokeWidth={2.2} role="img" aria-label={thing.name} />;
}

/** "How to play" button for the game header: opens the steps over the game at any time. */
export function HowToPlay({ meta }: { meta: ActivityMeta }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-sm font-bold text-[#C2410C] shadow-sm transition hover:bg-white"
      >
        <HelpCircle className="size-4" aria-hidden /> <span className="hidden sm:inline">How to play</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            role="dialog"
            aria-label="How to play"
            className="absolute right-0 top-full z-30 mt-2 w-[min(340px,86vw)] rounded-2xl bg-white p-4 text-left shadow-xl ring-1 ring-[#FED7AA]"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-[#1C1917]">How to play</p>
              <SpeakButton text={`${meta.title}. ${meta.instructions.join(" ")}`} />
            </div>
            <ol className="flex flex-col gap-2">
              {meta.instructions.map((step, i) => (
                <li key={step} className="flex gap-2.5 text-[13px] leading-relaxed text-[#44403C]">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-[11px] font-bold text-[#C2410C]">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setOpen(false)} className="mt-3 w-full rounded-xl bg-[#EA580C] py-2 text-sm font-bold text-white hover:bg-[#C2410C]">
              Got it
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
