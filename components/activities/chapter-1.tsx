"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { getActivity } from "@/lib/activities";
import { ChoiceButton, GameShell, Prompt, SimShell, pick, shuffle, useChoice, type ActivityProps, type RoundProps } from "./kit";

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
      emoji="🐶"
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
            <div ref={area} className="relative h-[340px] w-full touch-none overflow-hidden rounded-2xl bg-gradient-to-b from-[#E0F2FE] to-[#BBF7D0] ring-1 ring-[#DDD6FE]">
              <div className="absolute inset-x-0 bottom-0 h-[22%] bg-[#86EFAC]" aria-hidden />
              <span className="absolute left-[3%] top-[22%] select-none text-[88px] leading-none" aria-hidden>🌳</span>
              <span className="absolute left-[40%] top-[6%] select-none text-4xl" aria-hidden>☀️</span>
              {/* Table */}
              <div className="absolute left-[46%] top-[55%] h-[6%] w-[22%] rounded-md bg-[#A16207] shadow" aria-hidden />
              <div className="absolute left-[48%] top-[61%] h-[24%] w-[2%] bg-[#854D0E]" aria-hidden />
              <div className="absolute left-[64%] top-[61%] h-[24%] w-[2%] bg-[#854D0E]" aria-hidden />
              {/* Kennel */}
              <div className="absolute left-[79%] top-[14%] flex h-[34%] w-[15%] items-end justify-center rounded-t-[40%] bg-[#C084FC] pb-1 shadow-inner" aria-hidden>
                <div className="h-1/2 w-1/2 rounded-t-full bg-[#4C1D95]" />
              </div>
              <motion.div
                ref={pup}
                drag
                dragConstraints={area}
                dragMomentum={false}
                onDrag={measure}
                onDragEnd={measure}
                whileDrag={{ scale: 1.2 }}
                className="absolute left-[30%] top-[70%] cursor-grab select-none text-5xl active:cursor-grabbing"
                role="img"
                aria-label="Puppy (drag me)"
              >
                🐶
              </motion.div>
            </div>
            <p className="text-center text-sm text-[#6B7280]">Drag the puppy with your finger or mouse.</p>
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Village Detective ───────────────────────────────────────────
const ANCHORS = [
  { e: "🌳", name: "tree" },
  { e: "🏠", name: "house" },
  { e: "🚌", name: "bus" },
];
const THINGS = ["🐦", "🐈", "🐄", "🐓", "🦋", "🐕", "🐐", "🚲", "⚽", "🪁"];
const SEQUENCES = [
  { items: ["🥚", "🐣", "🐥"], words: ["egg", "chick hatching", "chick"] },
  { items: ["🌱", "🌿", "🌳"], words: ["seed", "plant", "tree"] },
  { items: ["🌅", "☀️", "🌙"], words: ["morning", "afternoon", "night"] },
  { items: ["🛏️", "🪥", "🎒"], words: ["wake up", "brush teeth", "go to school"] },
  { items: ["🍳", "🍽️", "🧽"], words: ["cook", "eat", "wash plates"] },
];

type DetectiveQ =
  | { kind: "above-below"; anchor: (typeof ANCHORS)[number]; top: string; bottom: string; ask: "above" | "below"; options: string[] }
  | { kind: "near-far"; nearItem: string; farItem: string; ask: "near" | "far"; options: string[] }
  | { kind: "before-after"; seq: (typeof SEQUENCES)[number]; at: number; ask: "before" | "after"; options: string[] };

function makeDetective(round: number): DetectiveQ {
  const kind = round % 3;
  if (kind === 0) {
    const [top, bottom, extra] = shuffle(THINGS) as [string, string, string];
    return { kind: "above-below", anchor: pick(ANCHORS), top, bottom, ask: pick(["above", "below"] as const), options: shuffle([top, bottom, extra]) };
  }
  if (kind === 1) {
    const [nearItem, farItem, extra] = shuffle(THINGS) as [string, string, string];
    return { kind: "near-far", nearItem, farItem, ask: pick(["near", "far"] as const), options: shuffle([nearItem, farItem, extra]) };
  }
  const seq = pick(SEQUENCES);
  return { kind: "before-after", seq, at: 1, ask: pick(["before", "after"] as const), options: shuffle(seq.items) };
}

function DetectiveRound({ round, answer }: RoundProps) {
  const q = useMemo(() => makeDetective(round), [round]);
  const correct =
    q.kind === "above-below" ? (q.ask === "above" ? q.top : q.bottom) : q.kind === "near-far" ? (q.ask === "near" ? q.nearItem : q.farItem) : q.seq.items[q.ask === "before" ? 0 : 2]!;
  const { choose, stateFor, locked } = useChoice(correct, answer, correct);

  let prompt: string;
  let scene: ReactNode;
  if (q.kind === "above-below") {
    prompt = `Which one is ${q.ask.toUpperCase()} the ${q.anchor.name}?`;
    scene = (
      <div className="relative mx-auto flex h-56 w-56 flex-col items-center justify-between rounded-3xl bg-gradient-to-b from-[#E0F2FE] to-[#DCFCE7] py-2">
        <span className="text-5xl">{q.top}</span>
        <span className="text-7xl">{q.anchor.e}</span>
        <span className="text-5xl">{q.bottom}</span>
      </div>
    );
  } else if (q.kind === "near-far") {
    prompt = `Which one is ${q.ask.toUpperCase()} the girl?`;
    scene = (
      <div className="relative mx-auto flex h-40 w-full max-w-xl items-end rounded-3xl bg-gradient-to-b from-[#E0F2FE] to-[#DCFCE7] px-4 pb-4">
        <span className="text-6xl">👧</span>
        <span className="ml-3 text-5xl">{q.nearItem}</span>
        <span className="ml-auto text-5xl">{q.farItem}</span>
      </div>
    );
  } else {
    prompt = `What comes ${q.ask.toUpperCase()} ${q.seq.words[1]}?`;
    scene = (
      <div className="mx-auto flex items-center gap-3 rounded-3xl bg-white/80 px-6 py-5 text-5xl shadow-sm">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-[#EDE9FE] text-3xl font-bold text-[#7C3AED]">?</span>
        <span aria-hidden>→</span>
        <span>{q.seq.items[1]}</span>
        <span aria-hidden>→</span>
        <span className="flex size-16 items-center justify-center rounded-2xl bg-[#EDE9FE] text-3xl font-bold text-[#7C3AED]">?</span>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      <Prompt say={prompt}>{prompt}</Prompt>
      {scene}
      <div className="flex flex-wrap justify-center gap-4">
        {q.options.map((o) => (
          <ChoiceButton key={o} onClick={() => choose(o)} disabled={locked} state={stateFor(o)} className="size-24 text-5xl sm:text-5xl">
            {o}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function VillageDetective({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("village-detective")!} emoji="🔍" onScore={onScore}>
      {(ctx) => <DetectiveRound round={ctx.round} answer={ctx.answer} />}
    </GameShell>
  );
}
