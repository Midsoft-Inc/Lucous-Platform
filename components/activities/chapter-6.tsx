"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Apple, ArrowLeft, ArrowRight, Banana, BarChart3, Citrus, Grape, Rocket } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { ChoiceButton, GameShell, Prompt, SimShell, numberChoices, rand, shuffle, useChoice, type ActivityProps, type RoundProps } from "./kit";

// ── Simulation: Fruit Pictograph ──────────────────────────────────────
const FRUIT_ROWS = [
  { icon: Apple, color: "#DC2626", name: "Apples" },
  { icon: Banana, color: "#CA8A04", name: "Bananas" },
  { icon: Grape, color: "#7E22CE", name: "Grapes" },
  { icon: Citrus, color: "#EA580C", name: "Oranges" },
] as const;
const MAX_PER_FRUIT = 8;

export function PictographMaker({ onComplete }: ActivityProps) {
  const meta = getActivity("pictograph-maker")!;
  const [counts, setCounts] = useState([0, 0, 0, 0]);
  const [reply, setReply] = useState<string | null>(null);
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts);
  const min = Math.min(...counts);
  const unique = (v: number) => counts.filter((c) => c === v).length === 1;

  return (
    <SimShell
      meta={meta}
      icon={BarChart3}
      onComplete={onComplete}
      goals={[
        { id: "collect", label: "Collect 10 fruits or more" },
        { id: "most", label: "Find the fruit you have the MOST of" },
        { id: "fewest", label: "Find the fruit you have the FEWEST of" },
      ]}
    >
      {(mark) => {
        const add = (i: number, d: 1 | -1) => {
          const next = counts.map((c, j) => (j === i ? Math.max(0, Math.min(MAX_PER_FRUIT, c + d)) : c));
          setCounts(next);
          setReply(null);
          if (next.reduce((a, b) => a + b, 0) >= 10) mark("collect");
        };
        const ask = (kind: "most" | "fewest", i: number) => {
          const target = kind === "most" ? max : min;
          if (!unique(target)) return setReply("Two rows are the same! Add or remove a fruit so one row wins.");
          if (counts[i] === target) {
            mark(kind);
            setReply(`Yes! ${FRUIT_ROWS[i]!.name} has the ${kind}: ${counts[i]}.`);
          } else setReply(`Look again. ${FRUIT_ROWS[i]!.name} has ${counts[i]}. Compare the rows.`);
        };
        return (
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-col gap-2 rounded-2xl bg-white/90 p-3 shadow-sm ring-1 ring-[#FFEDD5]">
              {FRUIT_ROWS.map((f, i) => (
                <div key={f.name} className="flex items-center gap-2">
                  <span className="w-20 shrink-0 text-sm font-bold">{f.name}</span>
                  <button type="button" onClick={() => add(i, -1)} className="size-8 shrink-0 rounded-full bg-[#FFEDD5] font-bold text-[#C2410C]" aria-label={`Remove one ${f.name}`}>
                    −
                  </button>
                  <div className="flex h-10 min-w-0 flex-1 items-center gap-1 overflow-hidden rounded-xl bg-[#FFF7ED] px-2">
                    <AnimatePresence>
                      {Array.from({ length: counts[i]! }, (_, k) => (
                        <motion.span key={k} initial={{ scale: 0, y: -10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0 }}>
                          <f.icon className="size-6" style={{ color: f.color }} strokeWidth={2.2} aria-hidden />
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                  <span className="w-6 text-right font-bold tabular-nums">{counts[i]}</span>
                  <button type="button" onClick={() => add(i, 1)} className="size-8 shrink-0 rounded-full bg-[#EA580C] font-bold text-white" aria-label={`Add one ${f.name}`}>
                    +
                  </button>
                </div>
              ))}
              <p className="pt-1 text-right text-sm font-semibold">Total fruits: {total}</p>
            </div>
            {total >= 10 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {(["most", "fewest"] as const).map((kind) => (
                  <div key={kind} className="rounded-2xl bg-white/90 p-3 shadow-sm ring-1 ring-[#FFEDD5]">
                    <p className="text-sm font-bold">Which fruit do you have the {kind.toUpperCase()} of?</p>
                    <div className="mt-2 flex gap-2">
                      {FRUIT_ROWS.map((f, i) => (
                        <button key={f.name} type="button" onClick={() => ask(kind, i)} className="flex size-11 items-center justify-center rounded-xl bg-[#FFF7ED] text-2xl hover:bg-[#FFEDD5]" aria-label={f.name}>
                          <f.icon className="size-6" style={{ color: f.color }} strokeWidth={2.2} aria-hidden />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-[#6B7280]">Add {10 - total} more fruit{10 - total === 1 ? "" : "s"} to unlock the graph questions.</p>
            )}
            {reply && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white px-4 py-3 text-center font-semibold shadow-sm" role="status">
                {reply}
              </motion.p>
            )}
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Order Rocket ────────────────────────────────────────────────
function OrderRound({ answer }: { answer: RoundProps["answer"] }) {
  const q = useMemo(() => {
    const set = new Set<number>();
    while (set.size < 4) set.add(rand(1, 20));
    const asc = Math.random() < 0.5;
    const sorted = [...set].sort((a, b) => (asc ? a - b : b - a));
    return { asc, sorted, cards: shuffle(sorted) };
  }, []);
  const [placed, setPlaced] = useState<number[]>([]);
  const [failed, setFailed] = useState<number | null>(null);
  const launched = placed.length === 4;

  const tap = (n: number) => {
    if (failed !== null || launched || placed.includes(n)) return;
    if (n !== q.sorted[placed.length]) {
      setFailed(n);
      answer(false, q.sorted.join(", "));
      return;
    }
    const next = [...placed, n];
    setPlaced(next);
    if (next.length === 4) answer(true);
  };
  const say = q.asc ? "Tap the numbers from smallest to biggest." : "Tap the numbers from biggest to smallest.";

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5">
      <Prompt say={say}>
        {q.asc ? "Small → Big" : "Big → Small"} <span className="text-base font-semibold text-[#EA580C]">({q.asc ? "ascending" : "descending"} order)</span>
      </Prompt>
      <div className="flex items-end gap-4">
        <motion.span
          animate={launched ? { y: -260, rotate: 0, opacity: 0 } : { y: [0, -4, 0], rotate: -45 }}
          transition={launched ? { duration: 1, ease: "easeIn" } : { repeat: Infinity, duration: 1.2 }}
          className="flex size-16 items-center justify-center text-[#EA580C]"
          aria-hidden
        >
          <Rocket className="size-14" strokeWidth={2} />
        </motion.span>
        <div className="flex gap-2">
          {q.sorted.map((_, i) => (
            <div key={i} className={cn("flex size-16 items-center justify-center rounded-2xl border-2 border-dashed text-2xl font-bold sm:size-20 sm:text-3xl", placed[i] != null ? "border-[#22C55E] bg-[#DCFCE7]" : "border-[#FDBA74] bg-white/70")}>
              {placed[i] ?? ""}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {q.cards.map((n) => (
          <ChoiceButton
            key={n}
            onClick={() => tap(n)}
            disabled={failed !== null || launched || placed.includes(n)}
            state={failed === n ? "wrong" : placed.includes(n) ? "right" : null}
            className={cn("size-20", placed.includes(n) && "opacity-40")}
          >
            {n}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

function CountOnRound({ round, answer }: RoundProps) {
  const q = useMemo(() => {
    const forward = round % 2 === 0;
    const start = forward ? rand(5, 15) : rand(8, 20);
    const steps = rand(2, 4);
    const result = forward ? start + steps : start - steps;
    return { forward, start, steps, result, options: numberChoices(result, 4, 0, 25) };
  }, [round]);
  const { choose, stateFor, locked } = useChoice(q.result, answer);
  const say = `Start at ${q.start}. Count ${q.steps} ${q.forward ? "forward" : "backward"}. Where do you land?`;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <Prompt say={say}>
        Start at <span className="text-[#EA580C]">{q.start}</span>, count <span className="text-[#EA580C]">{q.steps}</span> {q.forward ? <>forward <ArrowRight className="inline size-5 align-[-3px]" aria-hidden /></> : <>backward <ArrowLeft className="inline size-5 align-[-3px]" aria-hidden /></>}
      </Prompt>
      <p className="rounded-2xl bg-white/80 px-6 py-3 text-2xl font-bold tabular-nums shadow-sm">
        {q.start} {q.forward ? "+" : "−"} {q.steps} = ?
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {q.options.map((o) => (
          <ChoiceButton key={o} onClick={() => choose(o)} disabled={locked} state={stateFor(o)} className="size-20">
            {o}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function OrderRocket({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("order-rocket")!} icon={Rocket} onScore={onScore}>
      {(ctx) => (ctx.round % 3 === 2 ? <CountOnRound round={ctx.round} answer={ctx.answer} /> : <OrderRound answer={ctx.answer} />)}
    </GameShell>
  );
}
