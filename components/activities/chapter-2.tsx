"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Book,
  BookOpen,
  Check,
  Citrus,
  Clock,
  Cookie,
  Cylinder,
  Dice5,
  DoorClosed,
  Frame,
  Gift,
  Grid2x2,
  Image,
  LifeBuoy,
  MoveDownRight,
  Package,
  Pizza,
  Shapes,
  Smartphone,
  Sun,
  Tent,
  TrafficCone,
  Triangle,
  Tv,
  Banknote,
  Disc,
  Volleyball,
} from "lucide-react";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { GameShell, Prompt, SimShell, ThingIcon, pick, shuffle, type ActivityProps, type RoundProps, type Thing } from "./kit";

// ── Simulation: Roll or Slide Ramp ────────────────────────────────────
const OBJECTS = [
  { id: "ball", icon: Volleyball, color: "#EA580C", name: "Ball", rolls: true, why: "A ball is round all over, so it rolls." },
  { id: "box", icon: Package, color: "#A16207", name: "Box", rolls: false, why: "A box has flat faces and corners, so it slides." },
  { id: "can", icon: Cylinder, color: "#DC2626", name: "Can", rolls: true, why: "A can has a curved side, so it rolls when it lies down." },
  { id: "dice", icon: Dice5, color: "#2563EB", name: "Dice", rolls: false, why: "A dice has flat faces, so it slides." },
  { id: "book", icon: BookOpen, color: "#16A34A", name: "Book", rolls: false, why: "A book is flat, so it slides." },
  { id: "orange", icon: Citrus, color: "#F97316", name: "Orange", rolls: true, why: "An orange is round, so it rolls." },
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
      icon={MoveDownRight}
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
          setResult(`${obj.name} ${obj.rolls ? "ROLLS" : "SLIDES"}! ${obj.why}${correct === null ? "" : correct ? " You guessed right!" : " Your guess was different. That's how we learn!"}`);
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
                    "flex w-20 flex-col items-center gap-1 rounded-2xl border-2 bg-white px-2 py-2.5 shadow-sm transition",
                    sel === o.id ? "border-[#EA580C] ring-2 ring-[#FDBA74]" : "border-transparent hover:border-[#FED7AA]",
                  )}
                >
                  <o.icon className="size-8" style={{ color: o.color }} strokeWidth={2.2} aria-hidden />
                  <span className="text-xs font-semibold">{o.name}</span>
                  {tried.includes(o.id) && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#15803D]">
                      <Check className="size-3" aria-hidden /> tried
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative h-56 overflow-hidden rounded-2xl bg-gradient-to-b from-[#E0F2FE] to-[#FFF7ED] ring-1 ring-[#FED7AA]">
              <div className="absolute bottom-0 left-0 h-6 w-full bg-[#A7F3D0]" aria-hidden />
              {/* Ramp: a rotated track the object travels along. */}
              <div className="absolute left-[4%] top-[18%] w-[86%] origin-left rotate-[16deg]">
                <div className="relative h-16">
                  <motion.span
                    key={`${sel}-${run}`}
                    className="absolute bottom-0 left-0 flex size-14 items-center justify-center"
                    initial={{ left: "0%", rotate: 0 }}
                    animate={run ? (obj.rolls ? { left: "88%", rotate: 720 } : { left: "88%" }) : { left: "0%" }}
                    transition={{ duration: obj.rolls ? 1.6 : 2.6, ease: obj.rolls ? "easeIn" : "easeInOut" }}
                    onAnimationComplete={() => run && moving && finished()}
                    aria-hidden
                  >
                    <obj.icon className="size-12" style={{ color: obj.color }} strokeWidth={2.2} />
                  </motion.span>
                </div>
                <div className="h-3 rounded-full bg-[#EA580C]" aria-hidden />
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
                    guess === g ? "border-[#EA580C] bg-[#EA580C] text-white" : "border-[#FED7AA] bg-white hover:border-[#F97316]",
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
                className="rounded-full bg-gradient-to-r from-[#C2410C] to-[#F97316] px-6 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#9A3412] disabled:opacity-60"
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

const SHAPE_ITEMS: Record<ShapeName, Thing[]> = {
  circle: [
    { icon: Clock, name: "clock", color: "#EA580C" },
    { icon: Cookie, name: "biscuit", color: "#A16207" },
    { icon: Disc, name: "CD", color: "#2563EB" },
    { icon: LifeBuoy, name: "swim ring", color: "#DC2626" },
    { icon: Sun, name: "sun", color: "#F59E0B" },
  ],
  triangle: [
    { icon: Pizza, name: "pizza slice", color: "#EA580C" },
    { icon: Tent, name: "tent", color: "#16A34A" },
    { icon: TrafficCone, name: "traffic cone", color: "#F97316" },
    { icon: Triangle, name: "road sign", color: "#DC2626" },
  ],
  square: [
    { icon: Gift, name: "gift box", color: "#DB2777" },
    { icon: Frame, name: "photo frame", color: "#A16207" },
    { icon: Dice5, name: "dice", color: "#2563EB" },
    { icon: Grid2x2, name: "window", color: "#0891B2" },
    { icon: Image, name: "picture", color: "#16A34A" },
  ],
  rectangle: [
    { icon: DoorClosed, name: "door", color: "#A16207" },
    { icon: Smartphone, name: "phone", color: "#1C1917" },
    { icon: Book, name: "book", color: "#16A34A" },
    { icon: Banknote, name: "money note", color: "#15803D" },
    { icon: Tv, name: "television", color: "#2563EB" },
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
        Which basket does the <span className="text-[#EA580C]">{thing.name}</span> go in?
      </Prompt>
      <motion.div
        initial={{ y: -30, opacity: 0, rotate: -8 }}
        animate={picked === item.shape ? { y: 140, scale: 0.4, opacity: 0 } : { y: [0, -10, 0], opacity: 1, rotate: 0 }}
        transition={picked === item.shape ? { duration: 0.6 } : { y: { repeat: Infinity, duration: 2 }, default: { duration: 0.4 } }}
        className="flex size-32 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_rgba(234,88,12,0.2)]"
      >
        <ThingIcon thing={thing} className="size-16" />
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
              "flex flex-col items-center gap-2 rounded-b-[32px] rounded-t-xl border-2 bg-white px-3 pb-4 pt-3 shadow-[0_6px_0_rgba(234,88,12,0.18)]",
              picked && s === item.shape ? "border-[#22C55E] bg-[#DCFCE7]" : picked === s ? "border-[#EF4444] bg-[#FEE2E2]" : "border-[#FED7AA]",
            )}
          >
            <ShapeIcon shape={s} className="size-14 fill-[#F97316]" />
            <span className="text-sm font-bold capitalize">{s}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function ShapeSorter({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("shape-sorter")!} icon={Shapes} onScore={onScore}>
      {(ctx) => <SorterRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
