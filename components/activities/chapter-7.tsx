"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Apple, Banana, Cat, Circle, Dog, Grape, Grid3x3, Heart, Moon, Puzzle, Rabbit, Square, Star, Sun, Triangle, type LucideIcon } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { ChoiceButton, GameShell, Prompt, SimShell, numberChoices, pick, rand, shuffle, useChoice, type ActivityProps, type RoundProps } from "./kit";

// ── Simulation: Number Chart Explorer ─────────────────────────────────
function TensOnesBlocks({ n }: { n: number }) {
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return (
    <div className="flex flex-wrap items-end justify-center gap-1.5" aria-hidden>
      {Array.from({ length: tens }, (_, i) => (
        <span key={`t${i}`} className="flex h-20 w-3 flex-col gap-px rounded-sm bg-[#C2410C] p-px">
          {Array.from({ length: 10 }, (_, k) => (
            <span key={k} className="flex-1 rounded-[1px] bg-[#F97316]" />
          ))}
        </span>
      ))}
      {ones > 0 && <span className="w-2" />}
      {Array.from({ length: ones }, (_, i) => (
        <span key={`o${i}`} className="size-3 rounded-sm bg-[#F59E0B]" />
      ))}
    </div>
  );
}

export function HundredChart({ onComplete }: ActivityProps) {
  const meta = getActivity("hundred-chart")!;
  const [selected, setSelected] = useState<number | null>(null);
  const [step, setStep] = useState<2 | 5 | 10 | null>(null);
  const [explored, setExplored] = useState<number[]>([]);

  return (
    <SimShell
      meta={meta}
      icon={Grid3x3}
      onComplete={onComplete}
      goals={[
        { id: "numbers", label: "Tap 3 numbers to see tens and ones" },
        { id: "2", label: "Count in 2s" },
        { id: "5", label: "Count in 5s" },
        { id: "10", label: "Count in 10s" },
      ]}
    >
      {(mark) => (
        <div className="flex flex-1 flex-col gap-3 xl:flex-row">
          <div className="grid aspect-square w-full max-w-[440px] grid-cols-10 gap-1 self-center">
            {Array.from({ length: 100 }, (_, i) => {
              const n = i + 1;
              const lit = step != null && n % step === 0;
              return (
                <motion.button
                  key={n}
                  type="button"
                  onClick={() => {
                    setSelected(n);
                    const next = explored.includes(n) ? explored : [...explored, n];
                    setExplored(next);
                    if (next.length >= 3) mark("numbers");
                  }}
                  animate={lit ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                  transition={{ delay: lit ? (n / step!) * 0.03 : 0 }}
                  className={cn(
                    "flex items-center justify-center rounded-md text-[10px] font-bold tabular-nums sm:text-xs",
                    selected === n ? "bg-[#F59E0B] text-white" : lit ? "bg-[#EA580C] text-white" : "bg-white hover:bg-[#FFEDD5]",
                  )}
                  aria-label={String(n)}
                >
                  {n}
                </motion.button>
              );
            })}
          </div>
          <div className="flex flex-1 flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {([2, 5, 10] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStep(step === s ? null : s);
                    mark(String(s));
                  }}
                  className={cn("rounded-full px-4 py-2 text-sm font-bold shadow-sm", step === s ? "bg-[#EA580C] text-white" : "bg-white ring-1 ring-[#FED7AA]")}
                >
                  Count in {s}s
                </button>
              ))}
            </div>
            {step && (
              <p className="rounded-2xl bg-white/90 p-3 text-sm shadow-sm">
                <strong>Pattern: </strong>
                {Array.from({ length: Math.min(10, 100 / step) }, (_, i) => (i + 1) * step).join(", ")}…
              </p>
            )}
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-white/90 p-4 shadow-sm" role="status">
              {selected ? (
                <>
                  <p className="text-5xl font-bold text-[#C2410C]">{selected}</p>
                  <p className="text-center font-semibold">
                    {Math.floor(selected / 10)} tens and {selected % 10} ones
                  </p>
                  <TensOnesBlocks n={selected} />
                </>
              ) : (
                <p className="text-center text-sm text-[#6B7280]">Tap a number on the chart to see how it is made of tens and ones.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </SimShell>
  );
}

// ── Game: Pattern Party ───────────────────────────────────────────────
/** Picture tokens used in shape patterns (keys never collide with numbers). */
const TOKENS: Record<string, { icon: LucideIcon; color: string; fill?: boolean; label: string }> = {
  "red-circle": { icon: Circle, color: "#DC2626", fill: true, label: "red circle" },
  "blue-circle": { icon: Circle, color: "#2563EB", fill: true, label: "blue circle" },
  "yellow-circle": { icon: Circle, color: "#EAB308", fill: true, label: "yellow circle" },
  star: { icon: Star, color: "#F59E0B", fill: true, label: "star" },
  moon: { icon: Moon, color: "#4338CA", fill: true, label: "moon" },
  sun: { icon: Sun, color: "#EA580C", label: "sun" },
  cat: { icon: Cat, color: "#EA580C", label: "cat" },
  dog: { icon: Dog, color: "#A16207", label: "dog" },
  rabbit: { icon: Rabbit, color: "#DB2777", label: "rabbit" },
  triangle: { icon: Triangle, color: "#16A34A", fill: true, label: "green triangle" },
  square: { icon: Square, color: "#2563EB", fill: true, label: "blue square" },
  heart: { icon: Heart, color: "#E11D48", fill: true, label: "heart" },
  apple: { icon: Apple, color: "#DC2626", label: "apple" },
  banana: { icon: Banana, color: "#CA8A04", label: "banana" },
  grape: { icon: Grape, color: "#7E22CE", label: "grapes" },
};
const PATTERN_SETS = [
  ["red-circle", "blue-circle", "yellow-circle"],
  ["star", "moon", "sun"],
  ["cat", "dog", "rabbit"],
  ["triangle", "square", "heart"],
  ["apple", "banana", "grape"],
];

/** Renders a pattern token as a picture, or a number as text. */
function Token({ value, className }: { value: string; className?: string }) {
  const t = TOKENS[value];
  if (!t) return <>{value}</>;
  const Icon = t.icon;
  return <Icon className={className ?? "size-8"} style={{ color: t.color, fill: t.fill ? t.color : "none" }} strokeWidth={2.2} role="img" aria-label={t.label} />;
}
const RULES = [
  [0, 1],
  [0, 0, 1],
  [0, 1, 1],
  [0, 1, 2],
];

type PatternQ = { shown: string[]; answer: string; options: string[]; say: string; title: string; blocks?: number };

function makePattern(round: number): PatternQ {
  const kind = round % 3;
  if (kind === 0) {
    const set = pick(PATTERN_SETS);
    const rule = pick(RULES);
    const seq = Array.from({ length: rule.length * 2 + 1 }, (_, i) => set[rule[i % rule.length]!]!);
    const answer = seq.pop()!;
    return { shown: seq, answer, options: shuffle(set), say: "What comes next in the pattern?", title: "What comes next?" };
  }
  if (kind === 1) {
    const kinds = [
      { start: rand(1, 5) * 2, step: 2 },
      { start: 5 * rand(1, 4), step: 5 },
      { start: 10 * rand(1, 4), step: 10 },
      { start: rand(21, 60), step: 1 },
      { start: rand(30, 90), step: -1 },
    ];
    const k = pick(kinds);
    const seq = Array.from({ length: 5 }, (_, i) => k.start + i * k.step);
    const answer = seq.pop()!;
    return {
      shown: seq.map(String),
      answer: String(answer),
      options: numberChoices(answer, 4, 0, 99).map(String),
      say: `Find the number pattern. ${seq.join(", ")}. What comes next?`,
      title: "Which number comes next?",
    };
  }
  const n = rand(21, 99);
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  // Common mix-ups: digits swapped, one ten off, one off.
  const swapped = ones > 0 ? ones * 10 + tens : n - 11;
  return {
    shown: [],
    answer: String(n),
    blocks: n,
    options: shuffle([...new Set([n, swapped, n < 90 ? n + 10 : n - 10, ones < 9 ? n + 1 : n - 1])].map(String)),
    say: `${Math.floor(n / 10)} tens and ${n % 10} ones. Which number is it?`,
    title: `${Math.floor(n / 10)} tens and ${n % 10} ones = ?`,
  };
}

function PatternRound({ round, answer }: RoundProps) {
  const q = useMemo(() => makePattern(round), [round]);
  const { choose, stateFor, locked } = useChoice(q.answer, answer, TOKENS[q.answer] ? `the ${TOKENS[q.answer]!.label}` : q.answer);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <Prompt say={q.say}>{q.title}</Prompt>
      {q.blocks ? (
        <div className="rounded-3xl bg-white/85 px-6 py-5 shadow-sm">
          <TensOnesBlocks n={q.blocks} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-3xl bg-white/85 px-4 py-4 shadow-sm">
          {q.shown.map((s, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex size-12 items-center justify-center rounded-xl bg-[#FFF7ED] text-xl font-bold sm:size-14 sm:text-2xl"
            >
              <Token value={s} />
            </motion.span>
          ))}
          <span className="flex size-12 items-center justify-center rounded-xl border-2 border-dashed border-[#EA580C] text-2xl font-bold text-[#EA580C] sm:size-14">?</span>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {q.options.map((o) => (
          <ChoiceButton key={o} onClick={() => choose(o)} disabled={locked} state={stateFor(o)} label={TOKENS[o]?.label} className="size-20 text-3xl">
            <Token value={o} className="size-10" />
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function PatternParty({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("pattern-party")!} icon={Puzzle} onScore={onScore}>
      {(ctx) => <PatternRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
