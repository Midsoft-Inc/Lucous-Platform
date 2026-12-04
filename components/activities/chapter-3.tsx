"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bird, Bug, Cat, Fish, Grid2x2, PawPrint, Rabbit, Snail, Squirrel, Turtle } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { ChoiceButton, GameShell, NUMBER_NAMES, Prompt, SimShell, numberChoices, pick, rand, shuffle, useChoice, ThingIcon, type ActivityProps, type RoundProps, type Thing } from "./kit";

// ── Simulation: Ten Frame Builder ─────────────────────────────────────
export function TenFrame({ onComplete }: ActivityProps) {
  const meta = getActivity("ten-frame")!;
  const [cells, setCells] = useState<boolean[]>(() => Array(10).fill(false));
  const count = cells.filter(Boolean).length;

  return (
    <SimShell
      meta={meta}
      icon={Grid2x2}
      onComplete={onComplete}
      goals={[
        { id: "5", label: "Make 5 (one full row)" },
        { id: "10", label: "Make 10 (a full frame)" },
        { id: "0", label: "Make 0 (an empty frame)" },
      ]}
    >
      {(mark) => {
        const update = (next: boolean[]) => {
          setCells(next);
          const n = next.filter(Boolean).length;
          if (n === 5 || n === 10) mark(String(n));
          if (n === 0 && cells.some(Boolean)) mark("0");
        };
        return (
          <div className="flex flex-1 flex-col items-center justify-center gap-5">
            <div className="flex items-end gap-4" role="status" aria-live="polite">
              <motion.span key={count} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="text-7xl font-bold tabular-nums text-[#C2410C]">
                {count}
              </motion.span>
              <span className="pb-3 text-2xl font-bold capitalize">{NUMBER_NAMES[count]}</span>
            </div>
            <div className="grid grid-cols-5 gap-2 rounded-2xl bg-[#9A3412] p-3 shadow-lg">
              {cells.map((on, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => update(cells.map((c, j) => (j === i ? !c : c)))}
                  className="flex size-14 items-center justify-center rounded-xl bg-white sm:size-16"
                  aria-label={on ? `Remove counter ${i + 1}` : `Add counter ${i + 1}`}
                >
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className={cn("size-10 rounded-full shadow-inner sm:size-12", i < 5 ? "bg-[#EF4444]" : "bg-[#F59E0B]")}
                      />
                    )}
                  </AnimatePresence>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => update(Array(10).fill(true))} className="rounded-full bg-white px-5 py-2 text-sm font-bold shadow-sm ring-1 ring-[#FED7AA]">
                Fill all
              </button>
              <button type="button" onClick={() => update(Array(10).fill(false))} className="rounded-full bg-white px-5 py-2 text-sm font-bold shadow-sm ring-1 ring-[#FED7AA]">
                Clear
              </button>
            </div>
            <p className="max-w-md text-center text-sm text-[#6B7280]">
              {count === 0 ? "Zero means nothing at all. The frame is empty!" : count === 10 ? "Ten! The frame is full, every box has a counter." : `${10 - count} more to make 10.`}
            </p>
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Count & Catch ───────────────────────────────────────────────
const ANIMALS: Thing[] = [
  { icon: Bird, name: "birds", color: "#0EA5E9" },
  { icon: Fish, name: "fish", color: "#2563EB" },
  { icon: Bug, name: "ladybugs", color: "#DC2626" },
  { icon: Rabbit, name: "rabbits", color: "#DB2777" },
  { icon: Turtle, name: "turtles", color: "#16A34A" },
  { icon: Snail, name: "snails", color: "#A16207" },
  { icon: Cat, name: "cats", color: "#EA580C" },
  { icon: Squirrel, name: "squirrels", color: "#B45309" },
]; 

function CountRound({ round, answer }: RoundProps) {
  const q = useMemo(() => {
    const word = round % 4 === 3;
    const n = round === 4 ? 0 : rand(word ? 0 : 1, 10);
    return { word, n, animal: pick(ANIMALS), options: numberChoices(n, 4, 0, 10), slots: shuffle(Array.from({ length: 12 }, (_, i) => i)).slice(0, n) };
  }, [round]);
  const [counted, setCounted] = useState<number[]>([]);
  const { choose, stateFor, locked } = useChoice(q.n, answer);
  const prompt = q.word ? `Which number is ${NUMBER_NAMES[q.n]}?` : `How many animals are there?`;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5">
      <Prompt say={prompt}>{q.word ? <>Which number is “{NUMBER_NAMES[q.n]}”?</> : <>How many {q.animal.name} can you count?</>}</Prompt>
      {q.word ? (
        <div className="rounded-3xl bg-white px-10 py-6 text-4xl font-bold capitalize text-[#C2410C] shadow-sm sm:text-5xl">{NUMBER_NAMES[q.n]}</div>
      ) : (
        <div className="grid grid-cols-4 gap-2 rounded-3xl bg-white/80 p-4 shadow-sm sm:grid-cols-6">
          {Array.from({ length: 12 }, (_, slot) => {
            const idx = q.slots.indexOf(slot);
            if (idx === -1) return <span key={slot} className="size-14" />;
            const pos = counted.indexOf(idx);
            return (
              <button
                key={slot}
                type="button"
                onClick={() => setCounted((c) => (c.includes(idx) ? c : [...c, idx]))}
                className="relative flex size-14 items-center justify-center rounded-2xl transition hover:bg-[#FFF7ED]"
                aria-label={pos === -1 ? "Count this animal" : `Counted ${pos + 1}`}
              >
                <motion.span animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6, delay: slot * 0.1 }}>
                  <ThingIcon thing={q.animal} className="size-10" />
                </motion.span>
                {pos !== -1 && (
                  <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-[#EA580C] text-xs font-bold text-white">{pos + 1}</span>
                )}
              </button>
            );
          })}
          {q.n === 0 && <p className="col-span-full flex items-center justify-center gap-2 py-4 text-center text-lg font-semibold text-[#57534E]">The pond is empty…</p>}
        </div>
      )}
      {!q.word && q.n > 0 && <p className="text-xs text-[#57534E]">Tip: tap each animal to count it.</p>}
      <div className="flex flex-wrap justify-center gap-4">
        {q.options.map((o, i) => (
          <motion.div key={o} animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2.2, delay: i * 0.3 }}>
            <ChoiceButton onClick={() => choose(o)} disabled={locked} state={stateFor(o)} className="size-20 rounded-full text-3xl sm:size-24 sm:text-4xl">
              {o}
            </ChoiceButton>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function CountAndCatch({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("count-and-catch")!} icon={PawPrint} onScore={onScore}>
      {(ctx) => <CountRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
