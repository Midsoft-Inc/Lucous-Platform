"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Coins, Gem, Hammer, Mountain, Settings2, Trees, Users, X } from "lucide-react";
import { questionStream, type Question } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { confettiBurst, PlayFrame, PrefsPicker, QuestionCard, sfx, usePlayPrefs, usePlaySave, useReward } from "../kit";
import type { PlayProps } from "../router";

const N = 10;
const TW = 72;
const TH = 36;
const OX = N * (TW / 2) + 20;
const OY = 70;
const iso = (c: number, r: number) => ({ x: OX + (c - r) * (TW / 2), y: OY + (c + r) * (TH / 2) });

type Res = "wood" | "stone" | "crystal";
type BuildKey = "house" | "farm" | "well" | "windmill" | "garden" | "market" | "fountain" | "library" | "lighthouse";
type Tile = "grass" | "sand" | "water" | "tree" | "stump" | "rock" | "crystal" | BuildKey;

const BUILDINGS: Record<BuildKey, { name: string; cost: Partial<Record<Res, number>>; desc: string; villagers?: number; coins?: number }> = {
  garden: { name: "Flower garden", cost: { wood: 1 }, desc: "Makes your island prettier." },
  house: { name: "Cottage", cost: { wood: 6, stone: 2 }, desc: "Home for 2 villagers.", villagers: 2 },
  farm: { name: "Farm field", cost: { wood: 4 }, desc: "Grows food. +2 coins per task.", coins: 2 },
  well: { name: "Well", cost: { stone: 5 }, desc: "Fresh water for everyone." },
  windmill: { name: "Windmill", cost: { wood: 8, stone: 4 }, desc: "Grinds grain. +3 coins per task.", coins: 3 },
  market: { name: "Market", cost: { wood: 8, stone: 6 }, desc: "Villagers trade. +4 coins per task.", coins: 4 },
  fountain: { name: "Fountain", cost: { stone: 6, crystal: 1 }, desc: "A sparkling town centre." },
  library: { name: "Library", cost: { wood: 10, stone: 6, crystal: 3 }, desc: "A place to learn. Home for 1 scholar.", villagers: 1 },
  lighthouse: { name: "Lighthouse", cost: { stone: 12, crystal: 4 }, desc: "Guides sky ships to your island." },
};

type Quest = { id: string; text: string; coins: number; check: (s: IslandSave) => boolean };
const count = (s: IslandSave, t: Tile) => s.tiles.filter((x) => x === t).length;
const QUESTS: Quest[] = [
  { id: "chop", text: "Chop your first tree", coins: 10, check: (s) => s.stats.wood >= 1 },
  { id: "house", text: "Build a cottage", coins: 20, check: (s) => count(s, "house") >= 1 },
  { id: "farm", text: "Plant a farm field", coins: 20, check: (s) => count(s, "farm") >= 1 },
  { id: "well", text: "Dig a well", coins: 25, check: (s) => count(s, "well") >= 1 },
  { id: "village", text: "Build 3 cottages", coins: 40, check: (s) => count(s, "house") >= 3 },
  { id: "garden", text: "Plant 4 flower gardens", coins: 30, check: (s) => count(s, "garden") >= 4 },
  { id: "windmill", text: "Build a windmill", coins: 40, check: (s) => count(s, "windmill") >= 1 },
  { id: "market", text: "Open a market", coins: 50, check: (s) => count(s, "market") >= 1 },
  { id: "crystal", text: "Mine 5 crystals", coins: 40, check: (s) => s.stats.crystal >= 5 },
  { id: "library", text: "Build the library", coins: 60, check: (s) => count(s, "library") >= 1 },
  { id: "lighthouse", text: "Light up the lighthouse", coins: 80, check: (s) => count(s, "lighthouse") >= 1 },
  { id: "town", text: "Reach 10 villagers", coins: 100, check: (s) => villagers(s) >= 10 },
];
const villagers = (s: IslandSave) => s.tiles.reduce((n, t) => n + ((BUILDINGS as Record<string, { villagers?: number }>)[t]?.villagers ?? 0), 0);

type IslandSave = { v: 1; tiles: Tile[]; res: Record<Res, number>; coins: number; stats: Record<Res, number>; quests: string[]; tasks: number };

function freshIsland(): IslandSave {
  const tiles: Tile[] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const edge = r === 0 || c === 0 || r === N - 1 || c === N - 1;
      const corner = (r < 2 || r > N - 3) && (c < 2 || c > N - 3);
      const seed = (r * 37 + c * 61) % 17;
      tiles.push(corner ? "water" : edge ? (seed % 3 === 0 ? "water" : "sand") : seed < 4 ? "tree" : seed === 7 || seed === 11 ? "rock" : seed === 15 && r > 4 ? "crystal" : "grass");
    }
  return { v: 1, tiles, res: { wood: 0, stone: 0, crystal: 0 }, coins: 0, stats: { wood: 0, stone: 0, crystal: 0 }, quests: [], tasks: 0 };
}

const GATHER: Partial<Record<Tile, { res: Res; amount: number; verb: string; after: Tile }>> = {
  tree: { res: "wood", amount: 3, verb: "Chop", after: "stump" },
  rock: { res: "stone", amount: 2, verb: "Mine", after: "grass" },
  crystal: { res: "crystal", amount: 1, verb: "Mine", after: "grass" },
};

// ── Tile art ──────────────────────────────────────────────────────────
function Ground({ t }: { t: Tile }) {
  const top = t === "water" ? "#38BDF8" : t === "sand" ? "#FDE68A" : t === "farm" ? "#A16207" : "#4ADE80";
  const side = t === "water" ? "#0284C7" : t === "sand" ? "#D97706" : "#92400E";
  return (
    <g>
      <path d={`M0 ${TH / 2} L${TW / 2} ${TH} V${TH + 14} L0 ${TH / 2 + 14}Z`} fill={side} />
      <path d={`M${TW} ${TH / 2} L${TW / 2} ${TH} V${TH + 14} L${TW} ${TH / 2 + 14}Z`} fill={side} opacity=".8" />
      <path d={`M${TW / 2} 0 L${TW} ${TH / 2} L${TW / 2} ${TH} L0 ${TH / 2}Z`} fill={top} stroke="#000" strokeOpacity=".08" />
      {t === "water" && <path d={`M${TW / 2 - 14} ${TH / 2} q7 -4 14 0 t14 0`} stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" />}
      {t === "farm" && [0, 1, 2].map((i) => <path key={i} d={`M${12 + i * 12} ${TH / 2 - 4 + i * 6} l24 12`} stroke="#4ADE80" strokeWidth="4" strokeLinecap="round" />)}
    </g>
  );
}

function Thing({ t }: { t: Tile }) {
  const cx = TW / 2;
  const cy = TH / 2;
  switch (t) {
    case "tree":
      return (
        <g>
          <rect x={cx - 3} y={cy - 18} width="6" height="20" fill="#92400E" />
          <circle cx={cx} cy={cy - 30} r="16" fill="#16A34A" />
          <circle cx={cx - 8} cy={cy - 22} r="10" fill="#15803D" />
          <circle cx={cx + 6} cy={cy - 36} r="7" fill="#22C55E" />
        </g>
      );
    case "stump":
      return (
        <g>
          <ellipse cx={cx} cy={cy - 2} rx="8" ry="4" fill="#B45309" />
          <rect x={cx - 8} y={cy - 2} width="16" height="6" fill="#92400E" />
          <path d={`M${cx + 6} ${cy - 6} q4 -8 8 -6`} stroke="#22C55E" strokeWidth="2" fill="none" />
        </g>
      );
    case "rock":
      return <path d={`M${cx - 16} ${cy + 2} L${cx - 12} ${cy - 12} L${cx} ${cy - 18} L${cx + 14} ${cy - 10} L${cx + 16} ${cy + 2} Q${cx} ${cy + 8} ${cx - 16} ${cy + 2}Z`} fill="#A8A29E" stroke="#57534E" strokeWidth="2" />;
    case "crystal":
      return (
        <g>
          <circle cx={cx} cy={cy - 12} r="18" fill="#A78BFA" opacity=".25" />
          <path d={`M${cx - 10} ${cy} L${cx - 6} ${cy - 24} L${cx} ${cy}Z`} fill="#C4B5FD" stroke="#6D28D9" strokeWidth="1.5" />
          <path d={`M${cx - 2} ${cy + 2} L${cx + 4} ${cy - 32} L${cx + 10} ${cy + 2}Z`} fill="#A78BFA" stroke="#6D28D9" strokeWidth="1.5" />
          <path d={`M${cx + 8} ${cy + 2} L${cx + 14} ${cy - 16} L${cx + 18} ${cy + 2}Z`} fill="#DDD6FE" stroke="#6D28D9" strokeWidth="1.5" />
        </g>
      );
    case "garden":
      return (
        <g>
          {[[-12, -2, "#F472B6"], [0, -6, "#FACC15"], [12, -2, "#F97316"], [-4, 4, "#A78BFA"], [8, 4, "#fff"]].map(([dx, dy, col], i) => (
            <g key={i}>
              <rect x={cx + (dx as number) - 1} y={cy + (dy as number) - 6} width="2" height="7" fill="#15803D" />
              <circle cx={cx + (dx as number)} cy={cy + (dy as number) - 7} r="4" fill={col as string} />
            </g>
          ))}
        </g>
      );
    case "house":
      return (
        <g>
          <path d={`M${cx - 20} ${cy - 2} V${cy - 26} L${cx} ${cy - 16} V${cy + 8}Z`} fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
          <path d={`M${cx + 20} ${cy - 2} V${cy - 26} L${cx} ${cy - 16} V${cy + 8}Z`} fill="#FCD34D" stroke="#92400E" strokeWidth="1.5" />
          <path d={`M${cx - 24} ${cy - 24} L${cx - 4} ${cy - 46} L${cx + 4} ${cy - 46} L${cx + 24} ${cy - 24} L${cx} ${cy - 14}Z`} fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
          <path d={`M${cx - 4} ${cy - 46} L${cx} ${cy - 14} M${cx + 4} ${cy - 46} L${cx} ${cy - 14}`} stroke="#7F1D1D" strokeWidth="1" />
          <path d={`M${cx + 6} ${cy + 5} L${cx + 13} ${cy + 1.5} V${cy - 10.5} L${cx + 6} ${cy - 7}Z`} fill="#78350F" />
          <rect x={cx - 15} y={cy - 18} width="7" height="7" fill="#7DD3FC" stroke="#92400E" />
        </g>
      );
    case "well":
      return (
        <g>
          <ellipse cx={cx} cy={cy - 2} rx="14" ry="7" fill="#78716C" />
          <rect x={cx - 14} y={cy - 12} width="28" height="10" fill="#A8A29E" />
          <ellipse cx={cx} cy={cy - 12} rx="14" ry="7" fill="#57534E" />
          <ellipse cx={cx} cy={cy - 12} rx="10" ry="4.5" fill="#38BDF8" />
          <path d={`M${cx - 14} ${cy - 12} V${cy - 34} M${cx + 14} ${cy - 12} V${cy - 34}`} stroke="#92400E" strokeWidth="3" />
          <path d={`M${cx - 18} ${cy - 32} L${cx} ${cy - 44} L${cx + 18} ${cy - 32}Z`} fill="#DC2626" />
        </g>
      );
    case "windmill":
      return (
        <g>
          <path d={`M${cx - 12} ${cy + 2} L${cx - 8} ${cy - 40} H${cx + 8} L${cx + 12} ${cy + 2}Z`} fill="#F5F5F4" stroke="#78716C" strokeWidth="1.5" />
          <path d={`M${cx - 10} ${cy - 40} L${cx} ${cy - 52} L${cx + 10} ${cy - 40}Z`} fill="#B45309" />
          <g className="animate-[spin_6s_linear_infinite]" style={{ transformOrigin: `${cx}px ${cy - 36}px`, transformBox: "view-box" }}>
            {[0, 90, 180, 270].map((a) => (
              <rect key={a} x={cx - 3} y={cy - 64} width="6" height="28" fill="#FEF3C7" stroke="#92400E" transform={`rotate(${a} ${cx} ${cy - 36})`} />
            ))}
          </g>
          <circle cx={cx} cy={cy - 36} r="3" fill="#78350F" />
        </g>
      );
    case "market":
      return (
        <g>
          <path d={`M${cx - 22} ${cy - 4} L${cx} ${cy + 8} L${cx + 22} ${cy - 4} V${cy - 14} L${cx} ${cy - 2} L${cx - 22} ${cy - 14}Z`} fill="#B45309" />
          <path d={`M${cx - 24} ${cy - 30} L${cx} ${cy - 18} L${cx + 24} ${cy - 30} L${cx} ${cy - 42}Z`} fill="#F97316" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${cx - 24 + i * 12} ${cy - 30 + i * 6} l6 3 0 6 -6 -3z`} fill="#fff" opacity=".8" />
          ))}
          <path d={`M${cx - 20} ${cy - 14} V${cy - 30} M${cx + 20} ${cy - 14} V${cy - 30}`} stroke="#78350F" strokeWidth="2" />
          <circle cx={cx - 6} cy={cy - 10} r="3" fill="#DC2626" />
          <circle cx={cx + 2} cy={cy - 8} r="3" fill="#FACC15" />
        </g>
      );
    case "fountain":
      return (
        <g>
          <ellipse cx={cx} cy={cy} rx="20" ry="10" fill="#94A3B8" />
          <ellipse cx={cx} cy={cy - 2} rx="16" ry="7" fill="#38BDF8" />
          <rect x={cx - 3} y={cy - 20} width="6" height="18" fill="#CBD5E1" />
          <path d={`M${cx} ${cy - 22} q-12 4 -12 16 M${cx} ${cy - 22} q12 4 12 16`} stroke="#7DD3FC" strokeWidth="2.5" fill="none" />
          <circle cx={cx} cy={cy - 24} r="4" fill="#A78BFA" />
        </g>
      );
    case "library":
      return (
        <g>
          <path d={`M${cx - 26} ${cy - 2} V${cy - 30} L${cx} ${cy - 18} V${cy + 12}Z`} fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
          <path d={`M${cx + 26} ${cy - 2} V${cy - 30} L${cx} ${cy - 18} V${cy + 12}Z`} fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
          {[-18, -10].map((dx) => (
            <rect key={dx} x={cx + dx} y={cy - 22 + (dx + 26) / 2} width="4" height="16" fill="#94A3B8" />
          ))}
          <path d={`M${cx - 30} ${cy - 28} L${cx} ${cy - 50} L${cx + 30} ${cy - 28} L${cx} ${cy - 14}Z`} fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.5" />
          <circle cx={cx} cy={cy - 32} r="5" fill="#FACC15" />
        </g>
      );
    case "lighthouse":
      return (
        <g>
          <path d={`M${cx - 10} ${cy + 2} L${cx - 6} ${cy - 54} H${cx + 6} L${cx + 10} ${cy + 2}Z`} fill="#fff" stroke="#475569" strokeWidth="1.5" />
          {[0, 1].map((i) => (
            <path key={i} d={`M${cx - 9 + i * 2} ${cy - 10 - i * 24} H${cx + 9 - i * 2} L${cx + 8 - i * 2} ${cy - 20 - i * 24} H${cx - 8 + i * 2}Z`} fill="#DC2626" />
          ))}
          <rect x={cx - 8} y={cy - 64} width="16" height="10" fill="#FDE047" />
          <path d={`M${cx - 10} ${cy - 64} L${cx} ${cy - 74} L${cx + 10} ${cy - 64}Z`} fill="#DC2626" />
          <path d={`M${cx + 8} ${cy - 60} L${cx + 70} ${cy - 76} L${cx + 70} ${cy - 46}Z`} fill="#FDE047" opacity=".25" className="animate-pulse" />
        </g>
      );
    default:
      return null;
  }
}

function Villager({ i, tick }: { i: number; tick: number }) {
  const path = [
    [3, 3], [6, 3], [6, 6], [3, 6],
  ];
  const t = (tick / 3 + i * 1.3) % path.length;
  const a = path[Math.floor(t)];
  const b = path[(Math.floor(t) + 1) % path.length];
  const f = t % 1;
  const c = a[0] + (b[0] - a[0]) * f + (i % 3) * 0.4;
  const r = a[1] + (b[1] - a[1]) * f + (i % 2) * 0.5;
  const p = iso(c, r);
  const colors = ["#F97316", "#2563EB", "#DB2777", "#16A34A", "#7C3AED"];
  return (
    <g transform={`translate(${p.x} ${p.y + TH / 2})`}>
      <ellipse cx="0" cy="2" rx="6" ry="2.5" fill="#000" opacity=".2" />
      <rect x="-4" y="-12" width="8" height="12" rx="3" fill={colors[i % colors.length]} />
      <circle cx="0" cy="-16" r="5" fill={["#F5C6A5", "#C68B59", "#8D5524"][i % 3]} />
      <path d="M-5 -18 q5 -6 10 0" fill={["#1C1917", "#7C2D12", "#F59E0B"][i % 3]} />
    </g>
  );
}

// ── Game ──────────────────────────────────────────────────────────────
export function SkyIsland({ item, grade }: PlayProps) {
  const { data, loaded, save } = usePlaySave<IslandSave>(item.key);
  const [game, setGame] = useState<IslandSave | null>(null);
  const [prefs, setPrefs] = usePlayPrefs(grade);
  const [showPrefs, setShowPrefs] = useState(false);
  const [build, setBuild] = useState<BuildKey | null>(null);
  const [task, setTask] = useState<{ index: number; q: Question } | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string; good: boolean } | null>(null);
  const [tick, setTick] = useState(0);
  const [panel, setPanel] = useState<"build" | "quests">("build");
  const { reward } = useReward(item.key);
  const nextQ = useMemo(() => questionStream(prefs.band, prefs.subjects), [prefs.band, prefs.subjects]);

  useEffect(() => {
    if (!loaded) return;
    if (data?.v === 1) setGame(data);
    else {
      // Save the new island at once so the welcome dialog only shows the first time.
      const fresh = freshIsland();
      setGame(fresh);
      save(fresh, true);
      setShowPrefs(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, data]);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 0.1), 100);
    return () => clearInterval(t);
  }, []);

  const notify = (text: string, good = true) => {
    setToast({ id: Date.now(), text, good });
    setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 2200);
  };

  const commit = useCallback(
    (next: IslandSave) => {
      // Complete any quests that are now satisfied.
      const newly = QUESTS.filter((q) => !next.quests.includes(q.id) && q.check(next));
      if (newly.length) {
        next = { ...next, quests: [...next.quests, ...newly.map((q) => q.id)], coins: next.coins + newly.reduce((n, q) => n + q.coins, 0) };
        sfx("level");
        confettiBurst(0.3);
        notify(`Quest complete: ${newly[0].text}! +${newly[0].coins} coins`);
        void reward(next.quests.length, QUESTS.length);
      }
      setGame(next);
      save(next);
    },
    [save, reward],
  );

  if (!game) return <PlayFrame item={item}>{null}</PlayFrame>;

  const canAfford = (k: BuildKey) => Object.entries(BUILDINGS[k].cost).every(([r, n]) => game.res[r as Res] >= (n ?? 0));
  const income = game.tiles.reduce((n, t) => n + ((BUILDINGS as Record<string, { coins?: number }>)[t]?.coins ?? 0), 0);

  const clickTile = (index: number) => {
    const t = game.tiles[index];
    if (build) {
      if (t !== "grass") return notify("Build on an empty grass tile.", false);
      if (!canAfford(build)) return notify("Not enough materials yet.", false);
      sfx("build");
      const res = { ...game.res };
      for (const [r, n] of Object.entries(BUILDINGS[build].cost)) res[r as Res] -= n ?? 0;
      const tiles = [...game.tiles];
      tiles[index] = build;
      notify(`${BUILDINGS[build].name} built!`);
      commit({ ...game, tiles, res });
      if (!canAfford(build)) setBuild(null);
      return;
    }
    if (GATHER[t]) {
      sfx("click");
      setTask({ index, q: nextQ() });
    } else if (t === "stump") notify("This stump is regrowing. Try another tree!", false);
  };

  const answered = (correct: boolean) => {
    if (!task) return;
    const t = game.tiles[task.index];
    const g = GATHER[t];
    setTask(null);
    if (!g) return;
    if (!correct) {
      notify("Not quite! Try another task.", false);
      return;
    }
    sfx("coin");
    const tiles = [...game.tiles];
    tiles[task.index] = g.after;
    // Stumps regrow after a few tasks; mined rocks and crystals reappear elsewhere.
    const tasks = game.tasks + 1;
    if (tasks % 4 === 0) {
      const stumps = tiles.map((x, i) => (x === "stump" ? i : -1)).filter((i) => i >= 0);
      if (stumps.length) tiles[stumps[0]] = "tree";
    }
    if (tasks % 6 === 0) {
      const grass = tiles.map((x, i) => (x === "grass" ? i : -1)).filter((i) => i >= 0);
      if (grass.length) tiles[grass[Math.floor(Math.random() * grass.length)]] = tasks % 18 === 0 ? "crystal" : "rock";
    }
    notify(`+${g.amount} ${g.res}${income ? ` · +${income} coins` : ""}`);
    commit({ ...game, tiles, tasks, coins: game.coins + income, res: { ...game.res, [g.res]: game.res[g.res] + g.amount }, stats: { ...game.stats, [g.res]: game.stats[g.res] + g.amount } });
  };

  const order = Array.from({ length: N * N }, (_, i) => i).sort((a, b) => (Math.floor(a / N) + (a % N)) - (Math.floor(b / N) + (b % N)));
  const pop = villagers(game);
  const W = N * TW + 40;
  const H = N * TH + 230;
  const sky = (Math.sin(tick / 30) + 1) / 2;

  return (
    <PlayFrame
      item={item}
      actions={
        <button type="button" onClick={() => setShowPrefs(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/20">
          <Settings2 className="size-4" /> <span className="hidden sm:inline">Questions</span>
        </button>
      }
    >
      <div className="relative flex flex-1 flex-col overflow-hidden lg:flex-row" style={{ background: `linear-gradient(180deg, ${sky > 0.5 ? "#38BDF8" : "#6366F1"} 0%, ${sky > 0.5 ? "#BAE6FD" : "#F9A8D4"} 100%)`, transition: "background 4s" }}>
        {/* Resources */}
        <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-2">
          {[
            { icon: Trees, v: game.res.wood, label: "Wood", c: "#92400E" },
            { icon: Mountain, v: game.res.stone, label: "Stone", c: "#57534E" },
            { icon: Gem, v: game.res.crystal, label: "Crystal", c: "#7C3AED" },
            { icon: Coins, v: game.coins, label: "Coins", c: "#CA8A04" },
            { icon: Users, v: pop, label: "Villagers", c: "#2563EB" },
          ].map((r) => (
            <span key={r.label} className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-bold text-slate-900 shadow-md" title={r.label}>
              <r.icon className="size-4" style={{ color: r.c }} /> {r.v}
            </span>
          ))}
        </div>

        {/* Island */}
        <div className="relative flex flex-1 items-center justify-center p-2 pt-16">
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden className="pointer-events-none absolute h-10 rounded-full bg-white/70 blur-[2px]" style={{ width: 120 + i * 40, top: `${12 + i * 22}%`, left: `${((tick * (2 + i)) % 140) - 20}%` }} />
          ))}
          <motion.svg viewBox={`0 0 ${W} ${H}`} className="relative h-auto max-h-[calc(100dvh-7rem)] w-full max-w-4xl" animate={{ y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} role="img" aria-label="Your sky island">
            {/* island underside: a rocky cone hanging below the tiles */}
            {(() => {
              const L = iso(0, N);
              const B = iso(N, N);
              const R = iso(N, 0);
              const y = (v: number) => v + 14;
              return (
                <g>
                  <path d={`M${L.x} ${y(L.y)} L${B.x} ${y(B.y)} L${R.x} ${y(R.y)} Q${R.x - 40} ${y(R.y) + 90} ${B.x + 60} ${y(B.y) + 120} Q${B.x} ${H - 6} ${B.x - 50} ${y(B.y) + 110} Q${L.x + 30} ${y(L.y) + 100} ${L.x} ${y(L.y)}Z`} fill="#92400E" />
                  <path d={`M${B.x} ${y(B.y)} L${R.x} ${y(R.y)} Q${R.x - 40} ${y(R.y) + 90} ${B.x + 60} ${y(B.y) + 120} Q${B.x} ${H - 6} ${B.x - 50} ${y(B.y) + 110}Z`} fill="#78350F" />
                  <path d={`M${B.x - 30} ${y(B.y) + 40} l18 30 M${B.x + 40} ${y(B.y) + 30} l-10 40 M${L.x + 80} ${y(L.y) + 40} l20 24`} stroke="#57534E" strokeWidth="5" strokeLinecap="round" />
                  <path d={`M${L.x + 60} ${y(L.y) + 30} q8 30 -4 50 M${R.x - 70} ${y(R.y) + 40} q-6 26 6 46`} stroke="#16A34A" strokeWidth="4" fill="none" strokeLinecap="round" />
                </g>
              );
            })()}
            {order.map((i) => {
              const r = Math.floor(i / N);
              const c = i % N;
              const p = iso(c, r);
              const t = game.tiles[i];
              const ground: Tile = t === "water" || t === "sand" || t === "farm" ? t : "grass";
              const clickable = Boolean(GATHER[t]) || (build && t === "grass");
              return (
                <g key={i} transform={`translate(${p.x - TW / 2} ${p.y})`} onClick={() => clickTile(i)} className={clickable ? "cursor-pointer" : undefined} role={clickable ? "button" : undefined} aria-label={clickable ? (build ? `Build here` : `${GATHER[t]?.verb} ${t}`) : undefined}>
                  <Ground t={ground} />
                  {build && t === "grass" && <path d={`M${TW / 2} 0 L${TW} ${TH / 2} L${TW / 2} ${TH} L0 ${TH / 2}Z`} fill="#FFFFFF" opacity=".25" className="hover:opacity-60" />}
                  <Thing t={t} />
                </g>
              );
            })}
            {Array.from({ length: Math.min(pop, 14) }).map((_, i) => (
              <Villager key={i} i={i} tick={tick} />
            ))}
          </motion.svg>
          {build && (
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900/85 px-4 py-2 text-sm font-semibold text-white shadow-lg">
              <Hammer className="size-4 text-amber-300" /> Tap grass to place your {BUILDINGS[build].name}
              <button type="button" onClick={() => setBuild(null)} className="ml-1 inline-flex size-6 items-center justify-center rounded-full bg-white/20" aria-label="Stop building">
                <X className="size-3.5" />
              </button>
            </div>
          )}
          {!build && game.stats.wood === 0 && <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/85 px-4 py-2 text-sm font-semibold text-white shadow-lg">Tap a tree to chop it!</p>}
        </div>

        {/* Side panel */}
        <aside className="relative z-10 flex max-h-[45vh] flex-col bg-[#0F172A]/90 text-white backdrop-blur lg:max-h-none lg:w-80">
          <div className="grid grid-cols-2 border-b border-white/10">
            {(["build", "quests"] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPanel(p)} className={cn("py-3 text-sm font-bold capitalize", panel === p ? "text-amber-300 shadow-[inset_0_-2px_0_#FCD34D]" : "text-white/60")}>
                {p === "quests" ? `Quests ${game.quests.length}/${QUESTS.length}` : "Build"}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {panel === "build" ? (
              <ul className="space-y-2">
                {(Object.keys(BUILDINGS) as BuildKey[]).map((k) => {
                  const b = BUILDINGS[k];
                  const ok = canAfford(k);
                  return (
                    <li key={k}>
                      <button type="button" onClick={() => (ok ? (sfx("click"), setBuild(build === k ? null : k)) : notify("Gather more materials first.", false))} className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left ring-1 transition", build === k ? "bg-amber-400/20 ring-amber-300" : "bg-white/5 ring-white/10 hover:bg-white/10", !ok && "opacity-50")}>
                        <svg viewBox={`-4 -76 ${TW + 8} ${TH + 96}`} className="size-14 shrink-0 rounded-xl bg-sky-900/40" aria-hidden>
                          <Ground t={k === "farm" ? "farm" : "grass"} />
                          <Thing t={k} />
                        </svg>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold">{b.name}</span>
                          <span className="block text-[11px] text-white/60">{b.desc}</span>
                          <span className="mt-0.5 flex gap-2 text-[11px] font-semibold">
                            {Object.entries(b.cost).map(([r, n]) => (
                              <span key={r} className={game.res[r as Res] >= (n ?? 0) ? "text-emerald-300" : "text-rose-300"}>
                                {n} {r}
                              </span>
                            ))}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="space-y-2">
                {QUESTS.map((q) => {
                  const ok = game.quests.includes(q.id);
                  return (
                    <li key={q.id} className={cn("flex items-center gap-3 rounded-2xl p-3 text-sm ring-1", ok ? "bg-emerald-500/15 ring-emerald-400/40" : "bg-white/5 ring-white/10")}>
                      <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", ok ? "bg-emerald-500" : "border-2 border-white/20")}>{ok && <Check className="size-3.5" />}</span>
                      <span className="flex-1 font-semibold">{q.text}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                        <Coins className="size-3.5" /> {q.coins}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div key={toast.id} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className={cn("pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-bold shadow-lg", toast.good ? "bg-emerald-500 text-white" : "bg-rose-500 text-white")}>
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Question */}
        <AnimatePresence>
          {task && (
            <motion.div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="w-full max-w-xl">
                <p className="mb-2 text-center text-sm font-bold text-white drop-shadow">
                  {GATHER[game.tiles[task.index]]?.verb} the {game.tiles[task.index]}: answer correctly!
                </p>
                <QuestionCard question={task.q} onAnswer={answered} accent="#16A34A" />
                <button type="button" onClick={() => setTask(null)} className="mx-auto mt-3 block text-sm font-semibold text-white/80 hover:text-white">
                  Cancel
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {showPrefs && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-md rounded-3xl bg-[#151B33] p-6 text-white shadow-2xl ring-1 ring-white/10" role="dialog" aria-modal="true" aria-label="Question settings">
              <h2 className="text-xl font-bold">Welcome to your sky island!</h2>
              <p className="mt-1 text-sm text-white/60">Tap trees, rocks and crystals to gather materials. Each one asks you a question. Then build a village!</p>
              <div className="mt-5">
                <PrefsPicker prefs={prefs} onChange={setPrefs} dark grade={grade} />
              </div>
              <button type="button" onClick={() => setShowPrefs(false)} className="mt-6 h-12 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 font-bold shadow-lg">
                Start building
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PlayFrame>
  );
}
