"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Check, CornerDownRight, Gauge, Lock, Paintbrush, PenOff, Play, Repeat, RotateCcw, RotateCw, Square, Trash2, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { confettiBurst, PlayFrame, sfx, usePlaySave, useReward } from "../kit";
import type { PlayProps } from "../router";
import { CreateActions, svgThumbnail, useCreation } from "./create-kit";

type Op = "move" | "left" | "right" | "penup" | "pendown" | "color" | "repeat";
type Block = { id: string; op: Op; arg: number; children?: Block[] };
const OPS: Record<Op, { label: string; color: string; icon: typeof Play; args?: number[]; unit?: string }> = {
  move: { label: "Move", color: "#2563EB", icon: ArrowUp, args: [1, 2, 3, 4, 5, 6], unit: "steps" },
  left: { label: "Turn left", color: "#7C3AED", icon: Undo2, args: [90, 45, 60, 72, 120, 144], unit: "°" },
  right: { label: "Turn right", color: "#7C3AED", icon: RotateCw, args: [90, 45, 60, 72, 120, 144], unit: "°" },
  penup: { label: "Pen up", color: "#64748B", icon: PenOff },
  pendown: { label: "Pen down", color: "#0F766E", icon: Paintbrush },
  color: { label: "Colour", color: "#DB2777", icon: Paintbrush, args: [0, 1, 2, 3, 4, 5] },
  repeat: { label: "Repeat", color: "#EA580C", icon: Repeat, args: [2, 3, 4, 5, 6, 8, 10], unit: "times" },
};
const INK = ["#F97316", "#2563EB", "#16A34A", "#DB2777", "#FACC15", "#0F172A"];
const COLS = 12;
const ROWS = 9;
const CELL = 50;
const uid = () => Math.random().toString(36).slice(2, 9);

type Level = { title: string; goal: string; start: [number, number]; segments?: string[]; star?: [number, number]; rocks?: [number, number][]; needRepeat?: boolean; maxBlocks?: number };

/** Unit segments of a polyline of grid points. */
function segs(points: [number, number][]) {
  const out: string[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    let [x, y] = points[i];
    const [tx, ty] = points[i + 1];
    while (x !== tx || y !== ty) {
      const nx = x + Math.sign(tx - x);
      const ny = y + Math.sign(ty - y);
      out.push(segKey(x, y, nx, ny));
      x = nx;
      y = ny;
    }
  }
  return out;
}
function segKey(a: number, b: number, c: number, d: number) {
  const p = `${a},${b}`;
  const q = `${c},${d}`;
  return p < q ? `${p}-${q}` : `${q}-${p}`;
}

const LEVELS: Level[] = [
  { title: "First steps", goal: "Draw a line 3 steps long.", start: [5, 6], segments: segs([[5, 6], [5, 3]]) },
  { title: "Square", goal: "Draw a square with sides of 2 steps.", start: [4, 6], segments: segs([[4, 6], [4, 4], [6, 4], [6, 6], [4, 6]]) },
  { title: "Loop the square", goal: "Draw a square with sides of 4 using a Repeat block.", start: [3, 7], segments: segs([[3, 7], [3, 3], [7, 3], [7, 7], [3, 7]]), needRepeat: true, maxBlocks: 4 },
  { title: "Staircase", goal: "Draw 3 stairs going up to the right.", start: [3, 7], segments: segs([[3, 7], [3, 6], [4, 6], [4, 5], [5, 5], [5, 4], [6, 4]]) },
  { title: "Rocky road", goal: "Guide the robot to the star without hitting a rock.", start: [1, 7], star: [9, 2], rocks: [[1, 4], [2, 4], [4, 7], [4, 6], [4, 5], [6, 2], [6, 3], [7, 5], [8, 5], [9, 5]] },
  { title: "Plus sign", goal: "Draw a plus sign: two lines of 4 crossing in the middle. (Use Pen up!)", start: [6, 6], segments: [...segs([[6, 6], [6, 2]]), ...segs([[4, 4], [8, 4]])] },
];

type Step = { kind: "move"; n: number } | { kind: "turn"; deg: number } | { kind: "pen"; down: boolean } | { kind: "color"; c: number };
function compile(blocks: Block[], out: Step[] = []): Step[] {
  for (const b of blocks) {
    if (out.length > 2000) break;
    if (b.op === "move") for (let i = 0; i < b.arg; i++) out.push({ kind: "move", n: 1 });
    else if (b.op === "left") out.push({ kind: "turn", deg: -b.arg });
    else if (b.op === "right") out.push({ kind: "turn", deg: b.arg });
    else if (b.op === "penup") out.push({ kind: "pen", down: false });
    else if (b.op === "pendown") out.push({ kind: "pen", down: true });
    else if (b.op === "color") out.push({ kind: "color", c: b.arg });
    else if (b.op === "repeat") for (let i = 0; i < b.arg; i++) compile(b.children ?? [], out);
  }
  return out;
}
const countBlocks = (bs: Block[]): number => bs.reduce((n, b) => n + 1 + countBlocks(b.children ?? []), 0);
const hasRepeat = (bs: Block[]): boolean => bs.some((b) => b.op === "repeat" && (b.children?.length ?? 0) > 0);

type Turtle = { x: number; y: number; dir: number; pen: boolean; c: number };
type Line = { x1: number; y1: number; x2: number; y2: number; c: number };

type CodeData = { program: Block[]; level: number };
const blank = (): CodeData => ({ program: [], level: 0 });

export function CodeLab({ item, creationId }: PlayProps) {
  const doc = useCreation<CodeData>("code", creationId, blank, "My program");
  const { data, setData } = doc;
  const progress = usePlaySave<{ done: number[] }>(item.key);
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    if (progress.data?.done) setDone(progress.data.done);
  }, [progress.data]);
  const { reward } = useReward(item.key);
  const level = data.level; // -1 = free draw
  const L = level >= 0 ? LEVELS[level] : null;
  const program = data.program;
  const [target, setTarget] = useState<string | null>(null); // repeat block receiving new blocks
  const [speed, setSpeed] = useState(2);
  const [running, setRunning] = useState(false);
  const [turtle, setTurtle] = useState<Turtle>({ x: 0, y: 0, dir: 0, pen: true, c: 0 });
  const [lines, setLines] = useState<Line[]>([]);
  const [result, setResult] = useState<"win" | "fail" | "crash" | null>(null);
  const stop = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const start = useMemo<[number, number]>(() => L?.start ?? [6, 5], [L]);
  const resetTurtle = () => {
    stop.current = true;
    setRunning(false);
    setTurtle({ x: start[0], y: start[1], dir: 0, pen: true, c: 0 });
    setLines([]);
    setResult(null);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(resetTurtle, [level, start]);

  const setProgram = (fn: (p: Block[]) => Block[]) => setData((d) => ({ ...d, program: fn(d.program) }));
  const mapBlocks = (bs: Block[], fn: (b: Block) => Block | null): Block[] => bs.flatMap((b) => {
    const r = fn(b);
    if (!r) return [];
    return [r.children ? { ...r, children: mapBlocks(r.children, fn) } : r];
  });

  const addBlock = (op: Op) => {
    sfx("pop");
    const b: Block = { id: uid(), op, arg: OPS[op].args?.[0] ?? 0, ...(op === "repeat" ? { children: [] } : {}) };
    if (target) setProgram((p) => mapBlocks(p, (x) => (x.id === target ? { ...x, children: [...(x.children ?? []), b] } : x)));
    else setProgram((p) => [...p, b]);
    if (op === "repeat") setTarget(b.id);
  };
  const updateBlock = (id: string, patch: Partial<Block>) => setProgram((p) => mapBlocks(p, (x) => (x.id === id ? { ...x, ...patch } : x)));
  const removeBlock = (id: string) => {
    setProgram((p) => mapBlocks(p, (x) => (x.id === id ? null : x)));
    if (target === id) setTarget(null);
  };
  const moveBlock = (id: string, dir: -1 | 1) => {
    const shift = (bs: Block[]): Block[] => {
      const i = bs.findIndex((b) => b.id === id);
      if (i >= 0) {
        const j = i + dir;
        if (j < 0 || j >= bs.length) return bs;
        const a = [...bs];
        [a[i], a[j]] = [a[j], a[i]];
        return a;
      }
      return bs.map((b) => (b.children ? { ...b, children: shift(b.children) } : b));
    };
    setProgram(shift);
  };

  const run = async () => {
    resetTurtle();
    await new Promise((r) => setTimeout(r, 50));
    stop.current = false;
    setRunning(true);
    sfx("whoosh");
    const steps = compile(program);
    let t: Turtle = { x: start[0], y: start[1], dir: 0, pen: true, c: 0 };
    const drawn: Line[] = [];
    const visited: string[] = [];
    let crashed = false;
    const delay = [420, 220, 110, 40][speed];
    for (const s of steps) {
      if (stop.current) return;
      if (s.kind === "move") {
        const rad = (t.dir * Math.PI) / 180;
        const nx = Math.round((t.x + Math.sin(rad) * s.n) * 1000) / 1000;
        const ny = Math.round((t.y - Math.cos(rad) * s.n) * 1000) / 1000;
        if (L?.rocks?.some(([rx, ry]) => Math.abs(rx - nx) < 0.3 && Math.abs(ry - ny) < 0.3)) {
          crashed = true;
          sfx("hit");
          break;
        }
        if (nx < 0 || ny < 0 || nx > COLS || ny > ROWS) {
          crashed = true;
          sfx("hit");
          break;
        }
        if (t.pen) {
          drawn.push({ x1: t.x, y1: t.y, x2: nx, y2: ny, c: t.c });
          visited.push(segKey(Math.round(t.x), Math.round(t.y), Math.round(nx), Math.round(ny)));
        }
        t = { ...t, x: nx, y: ny };
        setLines([...drawn]);
        sfx("tick");
      } else if (s.kind === "turn") t = { ...t, dir: (t.dir + s.deg + 360) % 360 };
      else if (s.kind === "pen") t = { ...t, pen: s.down };
      else t = { ...t, c: s.c };
      setTurtle(t);
      await new Promise((r) => setTimeout(r, delay));
    }
    setRunning(false);
    if (!L) return;
    let win = false;
    if (crashed) return setResult("crash");
    if (L.star) win = Math.abs(t.x - L.star[0]) < 0.3 && Math.abs(t.y - L.star[1]) < 0.3;
    else if (L.segments) {
      const want = new Set(L.segments);
      const got = new Set(visited);
      const onGrid = drawn.every((d) => Number.isInteger(d.x2) && Number.isInteger(d.y2));
      win = onGrid && want.size === got.size && [...want].every((k) => got.has(k));
    }
    if (win && L.needRepeat && !hasRepeat(program)) win = false;
    if (win && L.maxBlocks && countBlocks(program) > L.maxBlocks) win = false;
    setResult(win ? "win" : "fail");
    if (win) {
      sfx("level");
      confettiBurst(0.4);
      if (!done.includes(level)) {
        const next = [...done, level];
        setDone(next);
        progress.save({ done: next }, true);
        void reward(next.length, LEVELS.length);
      }
    } else sfx("wrong");
  };

  const chooseLevel = (n: number) => {
    stop.current = true;
    setData({ program: [], level: n });
    setTarget(null);
  };

  const renderBlocks = (bs: Block[], depth = 0) => (
    <ul className={cn("space-y-1.5", depth > 0 && "ml-4 border-l-4 border-orange-300/70 pl-2")}>
      <AnimatePresence initial={false}>
        {bs.map((b) => {
          const meta = OPS[b.op];
          return (
            <motion.li key={b.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
              <div
                className={cn("group flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-white shadow-sm", b.op === "repeat" && target === b.id && "ring-4 ring-amber-300")}
                style={{ background: meta.color }}
                onClick={() => b.op === "repeat" && setTarget(target === b.id ? null : b.id)}
              >
                <meta.icon className="size-4 shrink-0" />
                <span>{meta.label}</span>
                {meta.args && (
                  <select
                    value={b.arg}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => updateBlock(b.id, { arg: Number(e.target.value) })}
                    className="rounded-lg bg-white/25 px-1.5 py-0.5 text-sm font-bold text-white outline-none [&>option]:text-slate-900"
                    aria-label={`${meta.label} amount`}
                  >
                    {meta.args.map((a) => (
                      <option key={a} value={a}>
                        {b.op === "color" ? ["Orange", "Blue", "Green", "Pink", "Yellow", "Black"][a] : a}
                      </option>
                    ))}
                  </select>
                )}
                {meta.unit && <span className="text-xs font-medium opacity-80">{meta.unit}</span>}
                {b.op === "color" && <span className="size-3.5 rounded-full ring-2 ring-white" style={{ background: INK[b.arg] }} />}
                <span className="ml-auto flex opacity-70 group-hover:opacity-100">
                  <button type="button" onClick={(e) => (e.stopPropagation(), moveBlock(b.id, -1))} className="rounded p-0.5 hover:bg-white/20" aria-label="Move up">
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button type="button" onClick={(e) => (e.stopPropagation(), moveBlock(b.id, 1))} className="rounded p-0.5 hover:bg-white/20" aria-label="Move down">
                    <ArrowDown className="size-3.5" />
                  </button>
                  <button type="button" onClick={(e) => (e.stopPropagation(), removeBlock(b.id))} className="rounded p-0.5 hover:bg-white/20" aria-label="Delete block">
                    <Trash2 className="size-3.5" />
                  </button>
                </span>
              </div>
              {b.op === "repeat" && (
                <div className="mt-1.5">
                  {b.children?.length ? renderBlocks(b.children, depth + 1) : <p className="ml-4 border-l-4 border-orange-300/70 py-1 pl-2 text-xs text-muted">{target === b.id ? "Add blocks: they go inside this loop" : "Tap the loop to add blocks inside"}</p>}
                </div>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );

  const px = (v: number) => v * CELL + CELL / 2;

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={<CreateActions kind="code" title={doc.title} onTitle={doc.setTitle} onSave={() => void (async () => doc.save(await svgThumbnail(svgRef.current, 360)))()} saving={doc.saving} dirty={doc.dirty} onOpen={(id) => void doc.open(id)} onNew={doc.reset} currentId={doc.id} />}
    >
      <div className="mx-auto grid w-full max-w-[1500px] flex-1 gap-3 p-3 lg:grid-cols-[230px_minmax(0,1fr)_minmax(0,1.3fr)]">
        {/* Levels + palette */}
        <aside className="space-y-3">
          <div className="rounded-3xl border border-border bg-surface p-3 shadow-card">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Missions</p>
            <div className="grid grid-cols-4 gap-1.5 lg:grid-cols-3">
              {LEVELS.map((lv, n) => {
                const unlocked = n === 0 || done.includes(n - 1) || done.includes(n);
                return (
                  <button key={n} type="button" disabled={!unlocked} onClick={() => chooseLevel(n)} title={lv.title} className={cn("flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-bold transition", level === n ? "bg-primary text-primary-fg" : done.includes(n) ? "bg-success-soft text-success" : "bg-surface-2", !unlocked && "opacity-40")}>
                    {unlocked ? done.includes(n) ? <Check className="size-4" /> : n + 1 : <Lock className="size-4" />}
                  </button>
                );
              })}
              <button type="button" onClick={() => chooseLevel(-1)} className={cn("col-span-2 rounded-xl px-2 py-2 text-xs font-bold lg:col-span-3", level === -1 ? "bg-primary text-primary-fg" : "bg-surface-2")}>
                Free draw
              </button>
            </div>
          </div>
          <div className="rounded-3xl border border-border bg-surface p-3 shadow-card">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Blocks {target && <span className="normal-case text-primary">→ inside loop</span>}</p>
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
              {(Object.keys(OPS) as Op[]).map((op) => {
                const m = OPS[op];
                return (
                  <button key={op} type="button" onClick={() => addBlock(op)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-95" style={{ background: m.color }}>
                    <m.icon className="size-4" /> {m.label}
                  </button>
                );
              })}
            </div>
            {target && (
              <button type="button" onClick={() => setTarget(null)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <CornerDownRight className="size-3.5" /> Add after the loop instead
              </button>
            )}
          </div>
        </aside>

        {/* Program */}
        <section className="flex min-w-0 flex-col rounded-3xl border border-border bg-surface shadow-card">
          <div className="border-b border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">{L ? `Mission ${level + 1}: ${L.title}` : "Free draw"}</p>
            <p className="mt-0.5 text-sm">{L ? L.goal : "Draw anything! Try Repeat 6 × (Move 2, Turn right 60°) for a hexagon, or Repeat 5 × (Move 4, Turn right 144°) for a star."}</p>
            {L?.maxBlocks && <p className="mt-1 text-xs text-muted">Use at most {L.maxBlocks} blocks (you have {countBlocks(program)}).</p>}
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white">
              <Play className="size-4" /> When Run is pressed
            </div>
            {program.length ? renderBlocks(program) : <p className="rounded-2xl border-2 border-dashed border-border p-6 text-center text-sm text-muted">Tap blocks on the left to build your program.</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-border p-3">
            <button type="button" onClick={() => void run()} disabled={running || !program.length} className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 font-bold text-white shadow-soft hover:bg-emerald-500 disabled:opacity-50">
              <Play className="size-4" /> Run
            </button>
            <button type="button" onClick={resetTurtle} className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold">
              {running ? <Square className="size-4" /> : <RotateCcw className="size-4" />} {running ? "Stop" : "Reset"}
            </button>
            <button type="button" onClick={() => window.confirm("Remove all blocks?") && setProgram(() => [])} className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold text-muted hover:text-danger">
              <Trash2 className="size-4" /> Clear
            </button>
            <label className="ml-auto flex items-center gap-2 text-xs font-semibold text-muted">
              <Gauge className="size-4" /> Speed
              <input type="range" min={0} max={3} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="lab-range h-2 w-24 appearance-none rounded-full bg-border" />
            </label>
          </div>
        </section>

        {/* Stage */}
        <section className="relative overflow-hidden rounded-3xl bg-[#0F172A] shadow-card">
          <svg ref={svgRef} viewBox={`0 0 ${(COLS + 1) * CELL} ${(ROWS + 1) * CELL}`} className="block h-auto w-full" role="img" aria-label="Robot drawing stage">
            <rect width="100%" height="100%" fill="#0F172A" />
            {Array.from({ length: COLS + 1 }).map((_, c) => Array.from({ length: ROWS + 1 }).map((__, r) => <circle key={`${c}-${r}`} cx={px(c)} cy={px(r)} r="2.5" fill="#334155" />))}
            {L?.segments?.map((k) => {
              const [a, b] = k.split("-").map((p) => p.split(",").map(Number));
              return <line key={k} x1={px(a[0])} y1={px(a[1])} x2={px(b[0])} y2={px(b[1])} stroke="#FACC15" strokeWidth="10" strokeOpacity=".18" strokeLinecap="round" />;
            })}
            {L?.rocks?.map(([x, y]) => (
              <g key={`${x}-${y}`} transform={`translate(${px(x)} ${px(y)})`}>
                <path d="M-18 10 Q-20 -6 -6 -14 Q8 -20 16 -6 Q22 8 10 14 Q-6 18 -18 10Z" fill="#78716C" stroke="#44403C" strokeWidth="3" />
              </g>
            ))}
            {L?.star && <path transform={`translate(${px(L.star[0])} ${px(L.star[1])})`} d="M0 -20 L6 -6 L20 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-20 -6 L-6 -6Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />}
            {lines.map((l, i) => (
              <line key={i} x1={px(l.x1)} y1={px(l.y1)} x2={px(l.x2)} y2={px(l.y2)} stroke={INK[l.c]} strokeWidth="6" strokeLinecap="round" />
            ))}
            <motion.g animate={{ x: px(turtle.x), y: px(turtle.y), rotate: turtle.dir }} transition={{ type: "spring", stiffness: 260, damping: 24 }}>
              <circle r="20" fill="#E2E8F0" stroke="#475569" strokeWidth="3" />
              <rect x="-12" y="-8" width="24" height="14" rx="5" fill="#0F172A" />
              <circle cx="-5" cy="-1" r="3" fill="#22D3EE" />
              <circle cx="5" cy="-1" r="3" fill="#22D3EE" />
              <path d="M0 -30 L8 -20 H-8Z" fill="#F97316" />
              {turtle.pen && <circle cy="14" r="4" fill={INK[turtle.c]} />}
            </motion.g>
          </svg>
          <AnimatePresence>
            {result && (
              <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className={cn("absolute inset-x-3 bottom-3 rounded-2xl p-3 text-center text-sm font-bold text-white shadow-lg", result === "win" ? "bg-emerald-500" : "bg-rose-500")}>
                {result === "win" ? (level < LEVELS.length - 1 ? "Mission complete! Next mission unlocked." : "You finished every mission! Try free draw.") : result === "crash" ? "Crash! The robot hit something. Fix your code and try again." : L?.needRepeat && !hasRepeat(program) ? "Nearly! This mission needs a Repeat block." : "Not quite. Compare your drawing with the yellow guide."}
                {result === "win" && level < LEVELS.length - 1 && (
                  <button type="button" onClick={() => chooseLevel(level + 1)} className="ml-3 rounded-lg bg-white/25 px-3 py-1">
                    Next →
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </PlayFrame>
  );
}
