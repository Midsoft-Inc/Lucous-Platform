"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { GameShell, Prompt, SimShell, pick, shuffle, type ActivityProps, type RoundProps } from "./kit";

// ── Simulation: Roll or Slide Ramp ────────────────────────────────────
const OBJECTS = [
  { id: "ball", e: "⚽", name: "Ball", rolls: true, why: "A ball is round all over, so it rolls." },
  { id: "box", e: "📦", name: "Box", rolls: false, why: "A box has flat faces and corners, so it slides." },
  { id: "can", e: "🥫", name: "Can", rolls: true, why: "A can has a curved side, so it rolls when it lies down." },
  { id: "dice", e: "🎲", name: "Dice", rolls: false, why: "A dice has flat faces, so it slides." },
  { id: "book", e: "📕", name: "Book", rolls: false, why: "A book is flat, so it slides." },
  { id: "orange", e: "🍊", name: "Orange", rolls: true, why: "An orange is round, so it rolls." },
] as const;

type ObjId = (typeof OBJECTS)[number]["id"];

export function RollOrSlide({ onComplete }: ActivityProps) {
  const meta = getActivity("roll-or-slide")!;
  const [sel, setSel] = useState<ObjId>("ball");
  const [guess, setGuess] = useState<"roll" | "slide" | null>(null);
  const [run, setRun] = useState(0);
  const [moving, setMoving] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [tried, setTried] = useState<ObjId[]>([]);
  const [rightGuesses, setRightGuesses] = useState(0);
  const obj = OBJECTS.find((o) => o.id === sel)!;

  return (
    <SimShell
      meta={meta}
      emoji="🛝"
      onComplete={onComplete}
      goals={[
        { id: "round", label: "Try a round object" },
        { id: "flat", label: "Try a flat object" },
        { id: "all", label: "Try all 6 objects" },
        { id: "predict", label: "Guess right 3 times" },
      ]}
    >
      {(mark) => {
        const letGo = () => {
          if (moving) return;
          setResult(null);
          setMoving(true);
          setRun((r) => r + 1);
        };
        const finished = () => {
          setMoving(false);
          const correct = guess ? (guess === "roll") === obj.rolls : null;
          setResult(`${obj.name} ${obj.rolls ? "ROLLS" : "SLIDES"}! ${obj.why}${correct === null ? "" : correct ? " You guessed right! 🎉" : " Your guess was different. That's how we learn!"}`);
          const nextTried = tried.includes(obj.id) ? tried : [...tried, obj.id];
          setTried(nextTried);
          mark(obj.rolls ? "round" : "flat");
          if (nextTried.length === OBJECTS.length) mark("all");
          if (correct) {
            const n = rightGuesses + 1;
            setRightGuesses(n);
            if (n >= 3) mark("predict");
          }
          setGuess(null);
        };
        return (
          <div className="flex flex-1 flex-col gap-4">
            <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="Choose an object">
              {OBJECTS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={sel === o.id}
                  disabled={moving}
                  onClick={() => {
                    setSel(o.id);
                    setResult(null);
                    setRun(0);
                  }}
                  className={cn(
                    "flex flex-col items-center rounded-2xl border-2 bg-white px-3 py-2 text-3xl shadow-sm transition",
                    sel === o.id ? "border-[#7C3AED] ring-2 ring-[#C4B5FD]" : "border-transparent hover:border-[#DDD6FE]",
                  )}
                >
                  {o.e}
                  <span className="text-xs font-semibold">{o.name}</span>
                  {tried.includes(o.id) && <span className="text-[10px] text-[#15803D]">✓ tried</span>}
                </button>
              ))}
            </div>

            <div className="relative h-56 overflow-hidden rounded-2xl bg-gradient-to-b from-[#E0F2FE] to-[#F5F3FF] ring-1 ring-[#DDD6FE]">
              <div className="absolute bottom-0 left-0 h-6 w-full bg-[#A7F3D0]" aria-hidden />
              {/* Ramp: a rotated track the object travels along. */}
              <div className="absolute left-[4%] top-[18%] w-[86%] origin-left rotate-[16deg]">
                <div className="relative h-16">
                  <motion.span
                    key={`${sel}-${run}`}
                    className="absolute bottom-0 left-0 text-5xl"
                    initial={{ left: "0%", rotate: 0 }}
                    animate={run ? (obj.rolls ? { left: "88%", rotate: 720 } : { left: "88%" }) : { left: "0%" }}
                    transition={{ duration: obj.rolls ? 1.6 : 2.6, ease: obj.rolls ? "easeIn" : "easeInOut" }}
                    onAnimationComplete={() => run && moving && finished()}
                    aria-hidden
                  >
                    {obj.e}
                  </motion.span>
                </div>
                <div className="h-3 rounded-full bg-[#7C3AED]" aria-hidden />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="text-sm font-bold">Your guess:</span>
              {(["roll", "slide"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  disabled={moving}
                  onClick={() => setGuess(g)}
                  className={cn(
                    "rounded-full border-2 px-5 py-2 text-sm font-bold transition",
                    guess === g ? "border-[#7C3AED] bg-[#7C3AED] text-white" : "border-[#DDD6FE] bg-white hover:border-[#8B5CF6]",
                  )}
                >
                  It will {g}
                </button>
              ))}
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                disabled={moving}
                onClick={letGo}
                className="rounded-full bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6] px-6 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#4C1D95] disabled:opacity-60"
              >
                Let go!
              </motion.button>
            </div>
            {result && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white/90 px-4 py-3 text-center font-semibold shadow-sm" role="status">
                {result}
              </motion.p>
            )}
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Shape Sorter ────────────────────────────────────────────────
type ShapeName = "circle" | "triangle" | "square" | "rectangle";

const SHAPE_ITEMS: Record<ShapeName, { e: string; name: string }[]> = {
  circle: [
    { e: "🪙", name: "coin" },
    { e: "🕐", name: "clock" },
    { e: "🍪", name: "biscuit" },
    { e: "🌕", name: "full moon" },
    { e: "🛞", name: "wheel" },
  ],
  triangle: [
    { e: "🍕", name: "pizza slice" },
    { e: "⛺", name: "tent" },
    { e: "🔺", name: "road sign" },
    { e: "📐", name: "set square" },
    { e: "🍙", name: "rice ball" },
  ],
  square: [
    { e: "🧇", name: "waffle" },
    { e: "🖼️", name: "photo frame" },
    { e: "🎁", name: "gift box" },
    { e: "🟩", name: "green tile" },
    { e: "🔲", name: "button" },
  ],
  rectangle: [
    { e: "🚪", name: "door" },
    { e: "📱", name: "phone" },
    { e: "📗", name: "book" },
    { e: "💵", name: "money note" },
    { e: "🏷️", name: "label" },
  ],
};

function ShapeIcon({ shape, className }: { shape: ShapeName; className?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden>
      {shape === "circle" && <circle cx="30" cy="30" r="24" />}
      {shape === "triangle" && <polygon points="30,6 55,52 5,52" />}
      {shape === "square" && <rect x="8" y="8" width="44" height="44" rx="3" />}
      {shape === "rectangle" && <rect x="3" y="16" width="54" height="28" rx="3" />}
    </svg>
  );
}

const SHAPES: ShapeName[] = ["circle", "triangle", "square", "rectangle"];

function SorterRound({ round, answer }: RoundProps) {
  const item = useMemo(() => {
    const shape = SHAPES[round % 4]!;
    return { shape: pick([shape, pick(SHAPES)]), seed: Math.random() };
  }, [round]);
  const thing = useMemo(() => pick(SHAPE_ITEMS[item.shape]), [item]);
  const order = useMemo(() => shuffle(SHAPES), []);
  const [picked, setPicked] = useState<ShapeName | null>(null);

  const choose = (s: ShapeName) => {
    if (picked) return;
    setPicked(s);
    answer(s === item.shape, `a ${item.shape}`);
  };
  const prompt = `A ${thing.name}. Which shape is it?`;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <Prompt say={prompt}>
        Which basket does the <span className="text-[#7C3AED]">{thing.name}</span> go in?
      </Prompt>
      <motion.div
        initial={{ y: -30, opacity: 0, rotate: -8 }}
        animate={picked === item.shape ? { y: 140, scale: 0.4, opacity: 0 } : { y: [0, -10, 0], opacity: 1, rotate: 0 }}
        transition={picked === item.shape ? { duration: 0.6 } : { y: { repeat: Infinity, duration: 2 }, default: { duration: 0.4 } }}
        className="flex size-32 items-center justify-center rounded-full bg-white text-7xl shadow-[0_10px_30px_rgba(109,40,217,0.2)]"
        role="img"
        aria-label={thing.name}
      >
        {thing.e}
      </motion.div>
      <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
        {order.map((s) => (
          <motion.button
            key={s}
            type="button"
            whileHover={picked ? undefined : { y: -4 }}
            whileTap={picked ? undefined : { scale: 0.95 }}
            animate={picked === s && s !== item.shape ? { x: [0, -8, 8, -6, 6, 0] } : {}}
            disabled={Boolean(picked)}
            onClick={() => choose(s)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-b-[32px] rounded-t-xl border-2 bg-white px-3 pb-4 pt-3 shadow-[0_6px_0_rgba(109,40,217,0.18)]",
              picked && s === item.shape ? "border-[#22C55E] bg-[#DCFCE7]" : picked === s ? "border-[#EF4444] bg-[#FEE2E2]" : "border-[#DDD6FE]",
            )}
          >
            <ShapeIcon shape={s} className="size-14 fill-[#8B5CF6]" />
            <span className="text-sm font-bold capitalize">{s}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function ShapeSorter({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("shape-sorter")!} emoji="🔷" onScore={onScore}>
      {(ctx) => <SorterRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
