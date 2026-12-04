"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Layers, TrainFront } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { ChoiceButton, GameShell, NUMBER_NAMES, Prompt, SimShell, numberChoices, rand, shuffle, useChoice, type ActivityProps, type RoundProps } from "./kit";

// ── Simulation: Tens & Ones Workshop ──────────────────────────────────
function Stick() {
  return <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} className="block h-20 w-2.5 origin-bottom rounded-full bg-[#F59E0B] shadow-sm" />;
}

function Bundle() {
  return (
    <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative flex h-20 gap-[2px] rounded-md bg-[#FEF3C7] p-1 shadow">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="block h-full w-1.5 rounded-full bg-[#F59E0B]" />
      ))}
      <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 bg-[#DC2626]" aria-hidden />
    </motion.span>
  );
}

export function TensAndOnes({ onComplete }: ActivityProps) {
  const meta = getActivity("tens-and-ones")!;
  const [tens, setTens] = useState(0);
  const [ones, setOnes] = useState(0);
  const total = tens * 10 + ones;

  return (
    <SimShell
      meta={meta}
      icon={Layers}
      onComplete={onComplete}
      goals={[
        { id: "bundle", label: "Bundle 10 sticks into a ten" },
        { id: "12", label: "Build 12 (1 ten, 2 ones)" },
        { id: "15", label: "Build 15" },
        { id: "20", label: "Build 20 (2 tens)" },
      ]}
    >
      {(mark) => {
        const check = (t: number, o: number) => {
          const n = t * 10 + o;
          if (o < 10 && (n === 12 || n === 15 || n === 20)) mark(String(n));
        };
        const set = (t: number, o: number) => {
          setTens(t);
          setOnes(o);
          check(t, o);
        };
        return (
          <div className="flex flex-1 flex-col items-center justify-center gap-5">
            <div className="text-center" role="status" aria-live="polite">
              <p className="text-6xl font-bold tabular-nums text-[#C2410C]">{total}</p>
              <p className="mt-1 text-lg font-semibold">
                {tens} ten{tens === 1 ? "" : "s"} and {ones} one{ones === 1 ? "" : "s"}
                {total <= 20 && <span className="capitalize text-[#EA580C]"> · {NUMBER_NAMES[total]}</span>}
              </p>
            </div>
            <div className="grid w-full max-w-2xl grid-cols-2 gap-3">
              <div className="flex min-h-32 flex-col rounded-2xl bg-white/85 p-3 shadow-sm ring-1 ring-[#FFEDD5]">
                <p className="text-center text-sm font-bold text-[#C2410C]">Tens</p>
                <div className="flex flex-1 items-end justify-center gap-2">
                  {Array.from({ length: tens }, (_, i) => (
                    <Bundle key={i} />
                  ))}
                </div>
              </div>
              <div className="flex min-h-32 flex-col rounded-2xl bg-white/85 p-3 shadow-sm ring-1 ring-[#FFEDD5]">
                <p className="text-center text-sm font-bold text-[#C2410C]">Ones</p>
                <div className="flex flex-1 flex-wrap items-end justify-center gap-1.5">
                  {Array.from({ length: ones }, (_, i) => (
                    <Stick key={i} />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" disabled={ones === 0} onClick={() => set(tens, ones - 1)} className="rounded-full bg-white px-5 py-2.5 font-bold shadow-sm ring-1 ring-[#FED7AA] disabled:opacity-50">
                − stick
              </button>
              <button type="button" disabled={total >= 20 || ones >= 10} onClick={() => set(tens, ones + 1)} className="rounded-full bg-white px-5 py-2.5 font-bold shadow-sm ring-1 ring-[#FED7AA] disabled:opacity-50">
                + stick
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={ones < 10}
                onClick={() => {
                  mark("bundle");
                  set(tens + 1, ones - 10);
                }}
                className="rounded-full bg-gradient-to-r from-[#C2410C] to-[#F97316] px-5 py-2.5 font-bold text-white shadow-[0_4px_0_#9A3412] disabled:opacity-50"
              >
                Bundle 10 → 1 ten
              </motion.button>
              <button type="button" disabled={tens === 0 || ones > 0} onClick={() => set(tens - 1, 10)} className="rounded-full bg-white px-5 py-2.5 font-bold shadow-sm ring-1 ring-[#FED7AA] disabled:opacity-50">
                Open a ten
              </button>
              <button type="button" onClick={() => set(0, 0)} className="rounded-full bg-white px-5 py-2.5 font-bold shadow-sm ring-1 ring-[#FED7AA]">
                Start again
              </button>
            </div>
            <p className="text-center text-sm text-[#6B7280]">{ones >= 10 ? "You have 10 loose sticks. Bundle them into a ten!" : "Numbers from 11 to 19 are 1 ten and some ones."}</p>
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Number Train ────────────────────────────────────────────────
type TrainQ =
  | { kind: "train"; cars: number[]; blank: number; answer: number; ask: string; options: number[] }
  | { kind: "compare"; a: number; b: number; bigger: boolean; answer: number; ask: string; options: number[] };

function makeTrain(round: number): TrainQ {
  if (round % 3 === 2) {
    const a = rand(1, 20);
    let b = rand(1, 20);
    while (b === a) b = rand(1, 20);
    const bigger = round % 2 === 0;
    return { kind: "compare", a, b, bigger, answer: bigger ? Math.max(a, b) : Math.min(a, b), ask: `Which number is ${bigger ? "BIGGER" : "SMALLER"}?`, options: [a, b] };
  }
  const first = rand(10, 16);
  const cars = [first, first + 1, first + 2, first + 3, first + 4];
  const blank = rand(0, 4);
  const answer = cars[blank]!;
  const ask =
    blank === 0 ? `What number comes just BEFORE ${cars[1]}?` : blank === 4 ? `What number comes just AFTER ${cars[3]}?` : `What number comes BETWEEN ${cars[blank - 1]} and ${cars[blank + 1]}?`;
  return { kind: "train", cars, blank, answer, ask, options: numberChoices(answer, 3, 10, 20) };
}

function TrainRound({ round, answer }: RoundProps) {
  const q = useMemo(() => makeTrain(round), [round]);
  const { choose, stateFor, locked } = useChoice(q.answer, answer);
  const order = useMemo(() => shuffle(q.options), [q]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <Prompt say={q.ask}>{q.ask}</Prompt>
      {q.kind === "train" ? (
        <div className="w-full overflow-x-auto pb-2">
          <motion.div initial={{ x: 120 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 80 }} className="mx-auto flex w-fit items-end gap-1.5">
            <span className="mb-6 flex size-20 items-center justify-center rounded-2xl bg-[#16A34A] text-white shadow-md" aria-hidden>
              <TrainFront className="size-11" />
            </span>
            {q.cars.map((c, i) => (
              <div key={i} className="flex flex-col items-center">
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-xl text-2xl font-bold shadow-md sm:h-20 sm:w-20 sm:text-3xl ${i === q.blank ? "border-4 border-dashed border-[#EA580C] bg-white text-[#EA580C]" : "bg-[#EA580C] text-white"}`}
                >
                  {i === q.blank ? "?" : c}
                </div>
                <div className="flex gap-4 pt-1" aria-hidden>
                  <span className="size-4 rounded-full bg-[#1C1917]" />
                  <span className="size-4 rounded-full bg-[#1C1917]" />
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      ) : (
        <p className="text-sm text-[#6B7280]">Tip: the number that comes later when we count is bigger.</p>
      )}
      <div className="flex flex-wrap justify-center gap-4">
        {order.map((o) => (
          <ChoiceButton key={o} onClick={() => choose(o)} disabled={locked} state={stateFor(o)} className={q.kind === "compare" ? "h-28 w-32 text-5xl sm:text-5xl" : "size-20"}>
            {o}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function NumberTrain({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("number-train")!} icon={TrainFront} onScore={onScore}>
      {(ctx) => <TrainRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
