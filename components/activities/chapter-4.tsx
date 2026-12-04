"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Apple, Banana, Cherry, Citrus, Footprints, Grape, PartyPopper, Sparkles, X } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { GameShell, Prompt, SimShell, ThingIcon, numberChoices, pick, rand, type ActivityProps, type RoundProps, type Thing } from "./kit";

// ── Simulation: Frog Number Line ──────────────────────────────────────
export function NumberLineHop({ onComplete }: ActivityProps) {
  const meta = getActivity("number-line-hop")!;
  const [start, setStart] = useState(2);
  const [pos, setPos] = useState(2);
  const [hops, setHops] = useState(0);
  const [hopKey, setHopKey] = useState(0);

  return (
    <SimShell
      meta={meta}
      icon={Footprints}
      onComplete={onComplete}
      goals={[
        { id: "nine", label: "Hop forward to land on 9" },
        { id: "zero", label: "Hop back to land on 0" },
        { id: "three", label: "Add 3 in a row (3 forward hops)" },
      ]}
    >
      {(mark) => {
        const hop = (d: 1 | -1) => {
          const next = pos + d;
          if (next < 0 || next > 10) return;
          const sameWay = hops === 0 || Math.sign(hops) === d;
          const nextHops = sameWay ? hops + d : d;
          if (!sameWay) setStart(pos);
          setPos(next);
          setHops(nextHops);
          setHopKey((k) => k + 1);
          if (d === 1 && next === 9) mark("nine");
          if (d === -1 && next === 0) mark("zero");
          if (nextHops >= 3) mark("three");
        };
        const place = (n: number) => {
          setStart(n);
          setPos(n);
          setHops(0);
        };
        const sum = hops === 0 ? `${pos}` : hops > 0 ? `${start} + ${hops} = ${pos}` : `${start} − ${-hops} = ${pos}`;
        return (
          <div className="flex flex-1 flex-col items-center justify-center gap-6">
            <motion.p key={sum} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-2xl bg-white px-8 py-3 text-4xl font-bold tabular-nums text-[#C2410C] shadow-sm" role="status">
              {sum}
            </motion.p>
            <div className="w-full overflow-x-auto pb-2">
              <div className="relative mx-auto min-w-[560px] max-w-3xl px-4 pt-16">
                <div className="absolute inset-x-4 top-[86px] h-1.5 rounded-full bg-[#EA580C]" aria-hidden />
                <div className="relative grid grid-cols-11">
                  {Array.from({ length: 11 }, (_, n) => (
                    <div key={n} className="relative flex flex-col items-center">
                      {pos === n && (
                        <motion.span
                          key={hopKey}
                          layoutId="frog"
                          initial={{ y: 0 }}
                          animate={{ y: [0, -36, 0] }}
                          transition={{ duration: 0.45 }}
                          className="absolute -top-14 flex size-11 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-md"
                          aria-hidden
                        >
                          <Footprints className="size-6" />
                        </motion.span>
                      )}
                      <span className="mt-1 h-5 w-1 rounded bg-[#9A3412]" aria-hidden />
                      <button
                        type="button"
                        onClick={() => place(n)}
                        className={cn("mt-2 flex size-10 items-center justify-center rounded-full text-lg font-bold transition", pos === n ? "bg-[#EA580C] text-white" : "bg-white hover:bg-[#FFEDD5]")}
                        aria-label={`Put the frog on ${n}`}
                      >
                        {n}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={() => hop(-1)} disabled={pos === 0} className="rounded-full bg-[#F59E0B] px-6 py-3 text-lg font-bold text-white shadow-[0_5px_0_#B45309] disabled:opacity-50">
                − 1 hop back
              </motion.button>
              <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={() => hop(1)} disabled={pos === 10} className="rounded-full bg-[#22C55E] px-6 py-3 text-lg font-bold text-white shadow-[0_5px_0_#15803D] disabled:opacity-50">
                + 1 hop forward
              </motion.button>
            </div>
            <p className="text-center text-sm text-[#6B7280]">Hopping forward means adding. Hopping back means taking away. Tap a number to start the frog there.</p>
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Balloon Pop Sums ────────────────────────────────────────────
const FRUITS: Thing[] = [
  { icon: Apple, name: "apples", color: "#DC2626" },
  { icon: Banana, name: "bananas", color: "#CA8A04" },
  { icon: Cherry, name: "cherries", color: "#BE123C" },
  { icon: Grape, name: "grapes", color: "#7E22CE" },
  { icon: Citrus, name: "oranges", color: "#EA580C" },
];
const BALLOON_COLORS = ["#F97316", "#16A34A", "#F59E0B", "#0EA5E9"];

function BalloonRound({ round, answer }: RoundProps) {
  const q = useMemo(() => {
    const add = round % 2 === 0;
    const a = add ? rand(1, 6) : rand(3, 9);
    const b = add ? rand(1, 9 - a) : rand(1, a - 1);
    const result = add ? a + b : a - b;
    return { add, a, b, result, fruit: pick(FRUITS), options: numberChoices(result, 4, 0, 9) };
  }, [round]);
  const [popped, setPopped] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number | null>(null);
  const say = q.add ? `${q.a} plus ${q.b}` : `${q.a} take away ${q.b}`;

  const choose = (n: number) => {
    if (popped !== null || wrong !== null) return;
    if (n === q.result) setPopped(n);
    else setWrong(n);
    answer(n === q.result, String(q.result));
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5">
      <Prompt say={`What is ${say}?`}>
        <span className="text-4xl tabular-nums text-[#C2410C] sm:text-5xl">
          {q.a} {q.add ? "+" : "−"} {q.b} = ?
        </span>
      </Prompt>
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-3xl bg-white/80 px-5 py-4 shadow-sm">
        <span className="flex flex-wrap gap-1">
          {Array.from({ length: q.a }, (_, i) => (
            <span key={i} className={cn("relative", !q.add && i >= q.a - q.b && "opacity-40")}>
              <ThingIcon thing={q.fruit} className="size-8" />
              {!q.add && i >= q.a - q.b && (
                <span className="absolute inset-0 flex items-center justify-center text-[#DC2626]">
                  <X className="size-8" strokeWidth={3} aria-label="taken away" />
                </span>
              )}
            </span>
          ))}
        </span>
        {q.add && (
          <>
            <span className="font-bold text-[#EA580C]">+</span>
            <span className="flex flex-wrap gap-1">
              {Array.from({ length: q.b }, (_, i) => (
                <ThingIcon key={i} thing={q.fruit} className="size-8" />
              ))}
            </span>
          </>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-5 pt-2">
        {q.options.map((n, i) => (
          <AnimatePresence key={n}>
            {popped !== n ? (
              <motion.button
                type="button"
                onClick={() => choose(n)}
                disabled={popped !== null || wrong !== null}
                exit={{ scale: 1.8, opacity: 0, transition: { duration: 0.25 } }}
                animate={wrong === n ? { x: [0, -10, 10, -6, 6, 0] } : { y: [0, -14, 0] }}
                transition={wrong === n ? { duration: 0.4 } : { repeat: Infinity, duration: 2.4 + i * 0.3, ease: "easeInOut" }}
                className="relative flex flex-col items-center"
                aria-label={`Balloon ${n}`}
              >
                <span
                  className={cn("flex h-24 w-20 items-center justify-center rounded-[50%] text-3xl font-bold text-white shadow-[inset_-8px_-10px_0_rgba(0,0,0,0.12)]", popped !== null && n === q.result && "ring-4 ring-[#22C55E]")}
                  style={{ background: wrong !== null && n === q.result ? "#22C55E" : BALLOON_COLORS[i % 4] }}
                >
                  {n}
                </span>
                <span className="h-10 w-px bg-[#6B7280]" aria-hidden />
              </motion.button>
            ) : (
              <motion.span initial={{ scale: 0.5, opacity: 1 }} animate={{ scale: 1.4, opacity: 0 }} transition={{ duration: 0.6 }} className="flex h-[136px] w-20 items-center justify-center text-[#F59E0B]" aria-hidden>
                <Sparkles className="size-14" />
              </motion.span>
            )}
          </AnimatePresence>
        ))}
      </div>
    </div>
  );
}

export function BalloonPop({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("balloon-pop")!} icon={PartyPopper} onScore={onScore}>
      {(ctx) => <BalloonRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
