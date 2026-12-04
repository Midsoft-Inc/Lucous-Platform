"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  AlarmClock,
  ArrowRight,
  Backpack,
  Bike,
  Bird,
  Bus,
  Car,
  Cat,
  Dog,
  House,
  Leaf,
  Moon,
  Plane,
  Rabbit,
  School,
  Search,
  Snail,
  Sprout,
  Squirrel,
  Sun,
  Sunrise,
  TreeDeciduous,
  Utensils,
  Volleyball,
} from "lucide-react";
import { getActivity } from "@/lib/activities";
import { ChoiceButton, GameShell, Prompt, SimShell, ThingIcon, ThingTile, pick, shuffle, useChoice, type ActivityProps, type RoundProps, type Thing } from "./kit";

// ── Simulation: Position Playground ───────────────────────────────────
type Spot = "kennel" | "on-table" | "under-table" | "near-tree" | "far-tree" | "park";

const SPOT_TEXT: Record<Spot, string> = {
  kennel: "The puppy is INSIDE the kennel.",
  "on-table": "The puppy is ON (above) the table.",
  "under-table": "The puppy is UNDER (below) the table.",
  "near-tree": "The puppy is NEAR the tree.",
  "far-tree": "The puppy is FAR from the tree.",
  park: "The puppy is playing in the park.",
};

function spotAt(x: number, y: number): Spot {
  if (Math.hypot(x - 86, y - 30) < 9) return "kennel";
  if (x > 44 && x < 68 && y > 30 && y < 55) return "on-table";
  if (x > 44 && x < 68 && y >= 62 && y < 90) return "under-table";
  if (Math.hypot(x - 13, y - 50) < 20) return "near-tree";
  if (x > 70) return "far-tree";
  return "park";
}

export function PositionPlayground({ onComplete }: ActivityProps) {
  const meta = getActivity("position-playground")!;
  const area = useRef<HTMLDivElement>(null);
  const pup = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<Spot>("park");

  return (
    <SimShell
      meta={meta}
      icon={Dog}
      onComplete={onComplete}
      goals={[
        { id: "near-tree", label: "Put the puppy NEAR the tree" },
        { id: "far-tree", label: "Move it FAR from the tree" },
        { id: "on-table", label: "Put it ON the table" },
        { id: "under-table", label: "Hide it UNDER the table" },
        { id: "kennel", label: "Send it INSIDE the kennel" },
      ]}
    >
      {(mark) => {
        const measure = () => {
          const a = area.current?.getBoundingClientRect();
          const p = pup.current?.getBoundingClientRect();
          if (!a || !p) return;
          const s = spotAt(((p.left + p.width / 2 - a.left) / a.width) * 100, ((p.top + p.height / 2 - a.top) / a.height) * 100);
          setSpot(s);
          if (s !== "park") mark(s);
        };
        return (
          <div className="flex flex-1 flex-col gap-3">
            <motion.p key={spot} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white/90 px-4 py-3 text-center text-lg font-bold shadow-sm" role="status">
              {SPOT_TEXT[spot]}
            </motion.p>
            <div ref={area} className="relative h-[320px] w-full touch-none overflow-hidden rounded-2xl bg-gradient-to-b from-[#E0F2FE] to-[#DCFCE7] ring-1 ring-[#FED7AA]">
              <div className="absolute inset-x-0 bottom-0 h-[22%] bg-[#86EFAC]" aria-hidden />
              <TreeDeciduous className="absolute left-[2%] top-[24%] size-28 text-[#15803D]" strokeWidth={1.8} aria-hidden />
              <Sun className="absolute left-[40%] top-[6%] size-10 text-[#F59E0B]" aria-hidden />
              {/* Table */}
              <div className="absolute left-[46%] top-[55%] h-[6%] w-[22%] rounded-md bg-[#A16207] shadow" aria-hidden />
              <div className="absolute left-[48%] top-[61%] h-[24%] w-[2%] bg-[#854D0E]" aria-hidden />
              <div className="absolute left-[64%] top-[61%] h-[24%] w-[2%] bg-[#854D0E]" aria-hidden />
              {/* Kennel */}
              <div className="absolute left-[79%] top-[14%] flex h-[34%] w-[15%] items-end justify-center rounded-t-[40%] bg-[#FDBA74] pb-1 shadow-inner" aria-hidden>
                <div className="h-1/2 w-1/2 rounded-t-full bg-[#9A3412]" />
              </div>
              <motion.div
                ref={pup}
                drag
                dragConstraints={area}
                dragMomentum={false}
                onDrag={measure}
                onDragEnd={measure}
                whileDrag={{ scale: 1.2 }}
                className="absolute left-[30%] top-[68%] flex size-14 cursor-grab select-none items-center justify-center rounded-full bg-white shadow-lg ring-2 ring-[#F97316] active:cursor-grabbing"
                role="img"
                aria-label="Puppy (drag me)"
              >
                <Dog className="size-8 text-[#EA580C]" strokeWidth={2.2} aria-hidden />
              </motion.div>
            </div>
            <p className="text-center text-sm text-[#57534E]">Drag the puppy with your finger or mouse.</p>
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Village Detective ───────────────────────────────────────────
const ANCHORS: Thing[] = [
  { icon: TreeDeciduous, name: "tree", color: "#15803D" },
  { icon: House, name: "house", color: "#C2410C" },
  { icon: Bus, name: "bus", color: "#D97706" },
];
const THINGS: Thing[] = [
  { icon: Bird, name: "bird", color: "#0EA5E9" },
  { icon: Cat, name: "cat", color: "#EA580C" },
  { icon: Dog, name: "dog", color: "#A16207" },
  { icon: Rabbit, name: "rabbit", color: "#DB2777" },
  { icon: Squirrel, name: "squirrel", color: "#B45309" },
  { icon: Snail, name: "snail", color: "#16A34A" },
  { icon: Bike, name: "bicycle", color: "#2563EB" },
  { icon: Car, name: "car", color: "#DC2626" },
  { icon: Plane, name: "aeroplane", color: "#0891B2" },
  { icon: Volleyball, name: "ball", color: "#7C2D12" },
];
const SEQUENCES: { items: Thing[]; words: [string, string, string] }[] = [
  {
    items: [
      { icon: Sprout, name: "seed sprouting", color: "#65A30D" },
      { icon: Leaf, name: "small plant", color: "#16A34A" },
      { icon: TreeDeciduous, name: "big tree", color: "#15803D" },
    ],
    words: ["a seed sprouts", "a small plant grows", "a big tree"],
  },
  {
    items: [
      { icon: Sunrise, name: "morning", color: "#F59E0B" },
      { icon: Sun, name: "afternoon", color: "#EA580C" },
      { icon: Moon, name: "night", color: "#4338CA" },
    ],
    words: ["morning", "afternoon", "night"],
  },
  {
    items: [
      { icon: AlarmClock, name: "wake up", color: "#DC2626" },
      { icon: Utensils, name: "eat breakfast", color: "#EA580C" },
      { icon: Backpack, name: "go to school", color: "#16A34A" },
    ],
    words: ["waking up", "eating breakfast", "going to school"],
  },
  {
    items: [
      { icon: Backpack, name: "pack the bag", color: "#16A34A" },
      { icon: School, name: "study at school", color: "#EA580C" },
      { icon: House, name: "come home", color: "#C2410C" },
    ],
    words: ["packing the bag", "studying at school", "coming home"],
  },
];

type DetectiveQ =
  | { kind: "above-below"; anchor: Thing; top: Thing; bottom: Thing; ask: "above" | "below"; options: Thing[] }
  | { kind: "near-far"; nearItem: Thing; farItem: Thing; ask: "near" | "far"; options: Thing[] }
  | { kind: "before-after"; seq: (typeof SEQUENCES)[number]; ask: "before" | "after"; options: Thing[] };

function makeDetective(round: number): DetectiveQ {
  const kind = round % 3;
  if (kind === 0) {
    const [top, bottom, extra] = shuffle(THINGS) as [Thing, Thing, Thing];
    return { kind: "above-below", anchor: pick(ANCHORS), top, bottom, ask: pick(["above", "below"] as const), options: shuffle([top, bottom, extra]) };
  }
  if (kind === 1) {
    const [nearItem, farItem, extra] = shuffle(THINGS) as [Thing, Thing, Thing];
    return { kind: "near-far", nearItem, farItem, ask: pick(["near", "far"] as const), options: shuffle([nearItem, farItem, extra]) };
  }
  const seq = pick(SEQUENCES);
  return { kind: "before-after", seq, ask: pick(["before", "after"] as const), options: shuffle(seq.items) };
}

const Blank = () => <span className="flex size-16 items-center justify-center rounded-2xl border-2 border-dashed border-[#F97316] text-3xl font-bold text-[#EA580C]">?</span>;

function DetectiveRound({ round, answer }: RoundProps) {
  const q = useMemo(() => makeDetective(round), [round]);
  const correct =
    q.kind === "above-below" ? (q.ask === "above" ? q.top : q.bottom) : q.kind === "near-far" ? (q.ask === "near" ? q.nearItem : q.farItem) : q.seq.items[q.ask === "before" ? 0 : 2]!;
  const { choose, stateFor, locked } = useChoice(correct.name, answer, `the ${correct.name}`);

  let prompt: string;
  let scene: ReactNode;
  if (q.kind === "above-below") {
    prompt = `Which one is ${q.ask.toUpperCase()} the ${q.anchor.name}?`;
    scene = (
      <div className="mx-auto flex h-60 w-56 flex-col items-center justify-between rounded-3xl bg-gradient-to-b from-[#E0F2FE] to-[#DCFCE7] py-3">
        <ThingIcon thing={q.top} className="size-12" />
        <ThingIcon thing={q.anchor} className="size-20" />
        <ThingIcon thing={q.bottom} className="size-12" />
      </div>
    );
  } else if (q.kind === "near-far") {
    prompt = `Which one is ${q.ask.toUpperCase()} the house?`;
    scene = (
      <div className="mx-auto flex h-36 w-full max-w-xl items-end rounded-3xl bg-gradient-to-b from-[#E0F2FE] to-[#DCFCE7] px-5 pb-4">
        <House className="size-16 text-[#C2410C]" strokeWidth={2} aria-label="house" />
        <ThingIcon thing={q.nearItem} className="ml-2 size-11" />
        <ThingIcon thing={q.farItem} className="ml-auto size-11" />
      </div>
    );
  } else {
    prompt = `What comes ${q.ask.toUpperCase()} ${q.seq.words[1]}?`;
    scene = (
      <div className="mx-auto flex items-center gap-3 rounded-3xl bg-white/80 px-6 py-5 shadow-sm">
        <Blank />
        <ArrowRight className="size-6 text-[#A8A29E]" aria-hidden />
        <ThingTile thing={q.seq.items[1]!} size="lg" />
        <ArrowRight className="size-6 text-[#A8A29E]" aria-hidden />
        <Blank />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <Prompt say={prompt}>{prompt}</Prompt>
      {scene}
      <div className="flex flex-wrap justify-center gap-4">
        {q.options.map((o) => (
          <ChoiceButton key={o.name} onClick={() => choose(o.name)} disabled={locked} state={stateFor(o.name)} label={o.name} className="size-24 p-0">
            <ThingIcon thing={o} className="size-12" />
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function VillageDetective({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("village-detective")!} icon={Search} onScore={onScore}>
      {(ctx) => <DetectiveRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
