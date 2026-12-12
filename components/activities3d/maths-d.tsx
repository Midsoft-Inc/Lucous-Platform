"use client";

import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Circle, LineChart, Mountain } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Box, Person } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round2 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene, TextBlock } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;
type P2 = [number, number];

function Ln({ a, b, color, w = 0.045 }: { a: P2; b: P2; color: string; w?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 1e-6) return null;
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]}>
      <boxGeometry args={[len, w, 0.02]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}
function Dot({ p, color = C.ink, r = 0.09, label }: { p: P2; color?: string; r?: number; label?: string }) {
  return (
    <group position={[p[0], p[1], 0.05]}>
      <mesh>
        <circleGeometry args={[r, 18]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {label && <Label text={label} width={1.6} height={0.32} position={[0.9, 0.25, 0]} bg="#FFFFFF" fg={C.ink} />}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Venn sorter: place numbers in A only, B only, A ∩ B or neither.
// ═════════════════════════════════════════════════════════════════════
type SetDef = { name: string; test: (n: number) => boolean };
const isPrime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d !== 0);
const SET_PAIRS: [SetDef, SetDef][] = [
  [{ name: "Multiples of 2", test: (n) => n % 2 === 0 }, { name: "Multiples of 3", test: (n) => n % 3 === 0 }],
  [{ name: "Prime numbers", test: isPrime }, { name: "Odd numbers", test: (n) => n % 2 === 1 }],
  [{ name: "Factors of 12", test: (n) => 12 % n === 0 }, { name: "Factors of 18", test: (n) => 18 % n === 0 }],
  [{ name: "Square numbers", test: (n) => Number.isInteger(Math.sqrt(n)) }, { name: "Even numbers", test: (n) => n % 2 === 0 }],
  [{ name: "Multiples of 4", test: (n) => n % 4 === 0 }, { name: "Multiples of 6", test: (n) => n % 6 === 0 }],
  [{ name: "Numbers less than 10", test: (n) => n < 10 }, { name: "Multiples of 5", test: (n) => n % 5 === 0 }],
];
type Region = "A" | "B" | "AB" | "none";
const REGION_NAME: Record<Region, string> = { A: "A only", B: "B only", AB: "A ∩ B (both)", none: "Neither (outside)" };
const REGION_POS: Record<Region, P2> = { A: [-1.9, 0], B: [1.9, 0], AB: [0, 0], none: [0, -2.6] };
const regionOf = (pair: [SetDef, SetDef], n: number): Region => {
  const a = pair[0].test(n);
  const b = pair[1].test(n);
  return a && b ? "AB" : a ? "A" : b ? "B" : "none";
};

export function VennGame({ meta, onScore }: GameProps<"venn">) {
  return (
    <Game3DShell meta={meta} icon={Circle} onScore={onScore}>
      {(api) => <VennPlay api={api} />}
    </Game3DShell>
  );
}

function pickNumbers(pair: [SetDef, SetDef]): number[] {
  // One number from each region where possible, then fill to 6.
  const pool = shuffled(Array.from({ length: 30 }, (_, i) => i + 1));
  const out: number[] = [];
  (["AB", "A", "B", "none"] as Region[]).forEach((r) => {
    const n = pool.find((x) => regionOf(pair, x) === r && !out.includes(x));
    if (n) out.push(n);
  });
  for (const x of pool) {
    if (out.length >= 6) break;
    if (!out.includes(x)) out.push(x);
  }
  return shuffled(out);
}

function VennPlay({ api }: { api: GameApi }) {
  const [pairs] = useState(() => Array.from({ length: 10 }, (_, i) => SET_PAIRS[i % SET_PAIRS.length]!));
  const pair = pairs[api.round % 10]!;
  // New numbers every round, even when a set pair repeats.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nums = useMemo(() => pickNumbers(pair), [pair, api.round]);
  const [placed, setPlaced] = useState<{ n: number; r: Region }[]>([]);
  const [boom, setBoom] = useState(0);
  useEffect(() => setPlaced([]), [api.round]);
  const cur = nums[placed.length];
  const place = (r: Region) => {
    if (api.locked || cur === undefined) return;
    const right = regionOf(pair, cur);
    if (r !== right) {
      api.answer(false, `${cur} belongs in ${REGION_NAME[right]}: ${pair[0].name.toLowerCase()} – ${pair[0].test(cur) ? "yes" : "no"}; ${pair[1].name.toLowerCase()} – ${pair[1].test(cur) ? "yes" : "no"}.`);
      return;
    }
    const next = [...placed, { n: cur, r }];
    setPlaced(next);
    if (next.length === nums.length) {
      setBoom((b) => b + 1);
      api.answer(true);
    }
  };
  const tapBoard = (x: number, y: number) => {
    const inA = Math.hypot(x + 1, y) < 2;
    const inB = Math.hypot(x - 1, y) < 2;
    place(inA && inB ? "AB" : inA ? "A" : inB ? "B" : "none");
  };
  return (
    <>
      <Scene camera={{ position: [0, 0, 8], fov: 50 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false} overlay={<PromptCard text={cur !== undefined ? `Where does ${cur} go?` : "All placed!"} />}>
        <mesh
          position={[0, -0.4, -0.05]}
          onClick={(e) => {
            e.stopPropagation();
            tapBoard(e.point.x, e.point.y + 0.4);
          }}
        >
          <planeGeometry args={[8.4, 5.6]} />
          <meshBasicMaterial color="#F8FAFC" />
        </mesh>
        <Label text="U = numbers 1 to 30" width={2.6} height={0.34} position={[-2.7, 2.15, 0]} bg="transparent" fg={C.ink} />
        {[-1, 1].map((cx, i) => (
          <group key={i} position={[cx, 0, 0]}>
            <mesh>
              <circleGeometry args={[2, 64]} />
              <meshBasicMaterial color={i ? "#38BDF8" : "#FB923C"} transparent opacity={0.22} />
            </mesh>
            <mesh>
              <ringGeometry args={[1.97, 2.03, 96]} />
              <meshBasicMaterial color={i ? "#0284C7" : "#EA580C"} />
            </mesh>
            <Label text={`${i ? "B" : "A"}: ${pair[i]!.name}`} width={2.8} height={0.36} position={[cx * 1.1, 2.3, 0]} bg="#FFFFFF" fg={i ? "#0369A1" : "#C2410C"} />
          </group>
        ))}
        {placed.map((p, i) => {
          const [x, y] = REGION_POS[p.r];
          const k = placed.filter((q, j) => q.r === p.r && j < i).length;
          return <Label key={p.n} text={String(p.n)} width={0.5} height={0.4} position={[x + ((k % 3) - 1) * 0.55, y + 0.8 - Math.floor(k / 3) * 0.5 - (p.r === "none" ? 0.8 : 0), 0.1]} bg="#FFFFFF" fg={C.ink} />;
        })}
        {cur !== undefined && <TextBlock text={String(cur)} size={[0.9, 0.9, 0.3]} position={[3.4, -2.2, 0.3]} color={C.green} />}
        <Burst trigger={boom} position={[0, 0, 1]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          {(["A", "AB", "B", "none"] as Region[]).map((r) => (
            <Pill key={r} onClick={() => place(r)} disabled={cur === undefined}>
              {REGION_NAME[r]}
            </Pill>
          ))}
        </PillRow>
        <p className="text-center text-sm">
          <span className="font-bold text-[#C2410C]">A: {pair[0].name}</span> · <span className="font-bold text-[#0369A1]">B: {pair[1].name}</span>
        </p>
        <p className="text-center text-xs text-[#78716C]">Placed {placed.length} of {nums.length}. Tap the diagram or a button.</p>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Grapher: straight lines and simultaneous equations, parabolas and
// coordinate geometry; plus a graph-challenge game.
// ═════════════════════════════════════════════════════════════════════
const GX = 7;
const GY = 5;
function Grid() {
  const lines: ReactElement[] = [];
  for (let x = -GX; x <= GX; x++) lines.push(<Ln key={`x${x}`} a={[x, -GY]} b={[x, GY]} color={x === 0 ? C.ink : "#E2E8F0"} w={x === 0 ? 0.04 : 0.015} />);
  for (let y = -GY; y <= GY; y++) lines.push(<Ln key={`y${y}`} a={[-GX, y]} b={[GX, y]} color={y === 0 ? C.ink : "#E2E8F0"} w={y === 0 ? 0.04 : 0.015} />);
  return (
    <group>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[GX * 2 + 0.6, GY * 2 + 0.6]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {lines}
      {[-6, -4, -2, 2, 4, 6].map((v) => (
        <Label key={`lx${v}`} text={String(v)} width={0.4} height={0.3} position={[v, -0.3, 0.03]} bg="transparent" fg="#64748B" />
      ))}
      {[-4, -2, 2, 4].map((v) => (
        <Label key={`ly${v}`} text={String(v)} width={0.4} height={0.3} position={[-0.32, v, 0.03]} bg="transparent" fg="#64748B" />
      ))}
    </group>
  );
}
/** y = m x + c clipped to the grid. */
function LineY({ m, c, color }: { m: number; c: number; color: string }) {
  const pts: P2[] = [];
  for (const x of [-GX, GX]) {
    const y = m * x + c;
    if (Math.abs(y) <= GY) pts.push([x, y]);
  }
  if (m !== 0)
    for (const y of [-GY, GY]) {
      const x = (y - c) / m;
      if (Math.abs(x) <= GX) pts.push([x, y]);
    }
  if (pts.length < 2) return null;
  pts.sort((a, b) => a[0] - b[0]);
  return <Ln a={pts[0]!} b={pts[pts.length - 1]!} color={color} w={0.06} />;
}
function Curve({ f, color }: { f: (x: number) => number; color: string }) {
  const segs: ReactElement[] = [];
  let prev: P2 | null = null;
  for (let x = -GX; x <= GX + 1e-9; x += 0.1) {
    const y = f(x);
    const p: P2 = [x, y];
    if (prev && Math.abs(y) <= GY && Math.abs(prev[1]) <= GY) segs.push(<Ln key={x.toFixed(2)} a={prev} b={p} color={color} w={0.06} />);
    prev = p;
  }
  return <group>{segs}</group>;
}
const fmtLine = (m: number, c: number) => `y = ${m === 0 ? "" : m === 1 ? "x" : m === -1 ? "−x" : `${m}x`}${c === 0 ? (m === 0 ? "0" : "") : `${m === 0 ? "" : c > 0 ? " + " : " − "}${m === 0 ? c : Math.abs(c)}`}`;

export function Grapher(props: SimProps<"grapher"> | GameProps<"grapher">) {
  if (props.config.mode === "sim") return <GrapherSim {...(props as SimProps<"grapher">)} />;
  return <GrapherGame {...(props as GameProps<"grapher">)} />;
}

function GrapherSim({ meta, config, onComplete }: SimProps<"grapher">) {
  const tabs = (config as Extract<SimConfig, { engine: "grapher"; mode: "sim" }>).tabs;
  const goals = [
    ...(tabs.includes("linear")
      ? [
          { id: "unique", label: "Make two lines meet at one point (a unique solution)" },
          { id: "parallel", label: "Make two parallel lines (no solution)" },
          { id: "same", label: "Make the two lines the same (infinitely many solutions)" },
        ]
      : []),
    ...(tabs.includes("quadratic")
      ? [
          { id: "two", label: "Make a parabola with two zeros" },
          { id: "one", label: "Make a parabola that just touches the x-axis" },
          { id: "none", label: "Make a parabola with no real zeros" },
        ]
      : []),
    ...(tabs.includes("coords")
      ? [
          { id: "dist5", label: "Place two points exactly 5 units apart (not on one line of the grid)" },
          { id: "mid", label: "Make the midpoint of PQ the origin" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={LineChart} goals={goals} onComplete={onComplete}>
      {(mark) => <GrapherView tabs={tabs} mark={mark} />}
    </SimShell>
  );
}

function GrapherView({ tabs, mark }: { tabs: ("linear" | "quadratic" | "coords")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = { linear: "Two straight lines", quadratic: "Quadratic graph", coords: "Coordinate geometry" };
  return (
    <>
      {tabs.length > 1 && (
        <PillRow className="mb-2">
          {tabs.map((t) => (
            <Pill key={t} active={tab === t} onClick={() => setTab(t)}>
              {names[t]}
            </Pill>
          ))}
        </PillRow>
      )}
      {tab === "linear" && <LinearLab mark={mark} />}
      {tab === "quadratic" && <QuadraticLab mark={mark} />}
      {tab === "coords" && <CoordsLab mark={mark} />}
    </>
  );
}

function GraphScene({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  return (
    <Scene camera={{ position: [0, 0, 10.5], fov: 55 }} target={[0, 0, 0]} bg="#F8FAFC" fog={false} overlay={overlay}>
      <Grid />
      {children}
    </Scene>
  );
}

function LinearLab({ mark }: { mark: (id: string) => void }) {
  const [m1, setM1] = useState(1);
  const [c1, setC1] = useState(1);
  const [m2, setM2] = useState(-1);
  const [c2, setC2] = useState(3);
  const parallel = m1 === m2 && c1 !== c2;
  const same = m1 === m2 && c1 === c2;
  const x = same || parallel ? null : (c2 - c1) / (m1 - m2);
  const y = x === null ? null : m1 * x + c1;
  useEffect(() => {
    if (x !== null) mark("unique");
    if (parallel) mark("parallel");
    if (same) mark("same");
  }, [x, parallel, same, mark]);
  return (
    <>
      <GraphScene>
        <LineY m={m1} c={c1} color={C.orange} />
        <LineY m={m2} c={c2} color={C.sky} />
        {x !== null && y !== null && Math.abs(x) <= GX && Math.abs(y) <= GY && <Dot p={[x, y]} color={C.green} r={0.14} label={`(${round2(x)}, ${round2(y)})`} />}
      </GraphScene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Line 1 slope" value={m1} min={-3} max={3} onChange={setM1} />
        <ValueSlider label="Line 1 intercept" value={c1} min={-4} max={4} onChange={setC1} />
        <ValueSlider label="Line 2 slope" value={m2} min={-3} max={3} onChange={setM2} />
        <ValueSlider label="Line 2 intercept" value={c2} min={-4} max={4} onChange={setC2} />
        <div className="flex flex-wrap gap-2">
          <Readout label="Line 1" value={fmtLine(m1, c1)} />
          <Readout label="Line 2" value={fmtLine(m2, c2)} />
          <Readout label="Solution" value={same ? "infinitely many" : parallel ? "none (parallel lines)" : `x = ${round2(x!)}, y = ${round2(y!)}`} tone={x !== null ? "good" : "bad"} />
        </div>
        <Note>Each linear equation in two variables is a straight line. Where the lines cross is the solution of both equations together.</Note>
      </InfoBar>
    </>
  );
}

function QuadraticLab({ mark }: { mark: (id: string) => void }) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  const [c, setC] = useState(-4);
  const D = b * b - 4 * a * c;
  const roots = a === 0 ? [] : D > 0 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)] : D === 0 ? [-b / (2 * a)] : [];
  useEffect(() => {
    if (a === 0) return;
    if (D > 0) mark("two");
    if (D === 0) mark("one");
    if (D < 0) mark("none");
  }, [a, D, mark]);
  return (
    <>
      <GraphScene>
        <Curve f={(x) => a * x * x + b * x + c} color={C.purple} />
        {roots.map((r) => (
          <Dot key={r} p={[r, 0]} color={C.red} r={0.13} label={`x = ${round2(r)}`} />
        ))}
      </GraphScene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="a" value={a} min={-2} max={2} onChange={setA} />
        <ValueSlider label="b" value={b} min={-6} max={6} onChange={setB} />
        <ValueSlider label="c" value={c} min={-6} max={6} onChange={setC} />
        <div className="flex flex-wrap gap-2">
          <Readout label="y" value={`${a}x² ${b >= 0 ? "+" : "−"} ${Math.abs(b)}x ${c >= 0 ? "+" : "−"} ${Math.abs(c)}`} />
          <Readout label="Discriminant b² − 4ac" value={D} tone={D >= 0 ? "good" : "bad"} />
          <Readout label="Zeros" value={a === 0 ? "not a quadratic" : roots.length ? roots.map((r) => round2(r)).join(", ") : "no real zeros"} />
        </div>
        <Note>The zeros of a polynomial are where its graph meets the x-axis. For ax² + bx + c the discriminant b² − 4ac decides how many real zeros there are: positive → 2, zero → 1, negative → none.</Note>
      </InfoBar>
    </>
  );
}

function CoordsLab({ mark }: { mark: (id: string) => void }) {
  const [p, setP] = useState<P2>([-2, -1]);
  const [q, setQ] = useState<P2>([3, 2]);
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const mid: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  useEffect(() => {
    if (Math.abs(d - 5) < 1e-9 && p[0] !== q[0] && p[1] !== q[1]) mark("dist5");
    if (p[0] + q[0] === 0 && p[1] + q[1] === 0) mark("mid");
  }, [d, p, q, mark]);
  const quad = (pt: P2) => (pt[0] === 0 || pt[1] === 0 ? "on an axis" : pt[0] > 0 ? (pt[1] > 0 ? "Quadrant I" : "Quadrant IV") : pt[1] > 0 ? "Quadrant II" : "Quadrant III");
  return (
    <>
      <GraphScene>
        <Ln a={p} b={q} color={C.orange} w={0.05} />
        <Ln a={p} b={[q[0], p[1]]} color="#CBD5E1" w={0.03} />
        <Ln a={[q[0], p[1]]} b={q} color="#CBD5E1" w={0.03} />
        <Dot p={p} color={C.blue} r={0.13} label={`P(${p[0]}, ${p[1]})`} />
        <Dot p={q} color={C.red} r={0.13} label={`Q(${q[0]}, ${q[1]})`} />
        <Dot p={mid} color={C.green} r={0.1} />
      </GraphScene>
      <InfoBar className="flex-col items-stretch">
        <div className="grid gap-1.5 sm:grid-cols-2">
          <ValueSlider label="P x" value={p[0]} min={-6} max={6} onChange={(v) => setP([v, p[1]])} />
          <ValueSlider label="P y" value={p[1]} min={-4} max={4} onChange={(v) => setP([p[0], v])} />
          <ValueSlider label="Q x" value={q[0]} min={-6} max={6} onChange={(v) => setQ([v, q[1]])} />
          <ValueSlider label="Q y" value={q[1]} min={-4} max={4} onChange={(v) => setQ([q[0], v])} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Readout label="PQ = √((x₂−x₁)² + (y₂−y₁)²)" value={round2(d)} />
          <Readout label="Midpoint" value={`(${mid[0]}, ${mid[1]})`} />
          <Readout label="P is in" value={quad(p)} />
          <Readout label="Q is in" value={quad(q)} />
        </div>
        <Note>The distance formula is Pythagoras&apos; theorem on the grey right triangle. The midpoint is the average of the coordinates.</Note>
      </InfoBar>
    </>
  );
}

type GraphRound = { kind: "line" | "solve" | "plot"; prompt: string; m?: number; c?: number; p?: P2; pts?: P2[]; l1?: [number, number]; l2?: [number, number]; why: string };
function makeGraphRounds(kinds: ("line" | "solve" | "plot")[]): GraphRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = kinds[i % kinds.length]!;
    if (kind === "line") {
      const m = pickOne([-2, -1, 1, 2, 3]);
      const c = rnd(-3, 3);
      const x1 = rnd(-2, 0);
      const x2 = x1 + rnd(1, 2);
      const A: P2 = [x1, m * x1 + c];
      const B: P2 = [x2, m * x2 + c];
      return { kind, prompt: `Draw the line through A(${A[0]}, ${A[1]}) and B(${B[0]}, ${B[1]})`, m, c, pts: [A, B], why: `Slope = (${B[1]} − ${A[1]}) ÷ (${B[0]} − ${A[0]}) = ${m}; intercept = ${c}, so ${fmtLine(m, c)}.` };
    }
    if (kind === "solve") {
      const x = rnd(-3, 3);
      const y = rnd(-3, 3);
      const m1 = pickOne([1, 2, -1]);
      const m2 = pickOne([-2, -1, 3].filter((v) => v !== m1));
      const c1 = y - m1 * x;
      const c2 = y - m2 * x;
      return { kind, prompt: `Solve together: ${fmtLine(m1, c1)} and ${fmtLine(m2, c2)}. Move the point to the solution.`, p: [x, y], l1: [m1, c1], l2: [m2, c2], why: `The lines cross at (${x}, ${y}): x = ${x}, y = ${y} satisfies both equations.` };
    }
    const p: P2 = [pickOne([-5, -4, -3, -2, 2, 3, 4, 5]), pickOne([-4, -3, -2, 2, 3, 4])];
    return { kind, prompt: `Plot the point (${p[0]}, ${p[1]})`, p, why: `Go ${Math.abs(p[0])} ${p[0] > 0 ? "right" : "left"} along the x-axis, then ${Math.abs(p[1])} ${p[1] > 0 ? "up" : "down"}.` };
  });
}

function GrapherGame({ meta, config, onScore }: GameProps<"grapher">) {
  return (
    <Game3DShell meta={meta} icon={LineChart} onScore={onScore}>
      {(api) => <GraphPlay api={api} kinds={(config as Extract<GameConfig, { engine: "grapher" }>).kinds} />}
    </Game3DShell>
  );
}

function GraphPlay({ api, kinds }: { api: GameApi; kinds: ("line" | "solve" | "plot")[] }) {
  const [rounds] = useState(() => makeGraphRounds(kinds));
  const r = rounds[api.round % 10]!;
  const [m, setM] = useState(0);
  const [c, setC] = useState(0);
  const [pt, setPt] = useState<P2>([0, 0]);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setM(0);
    setC(0);
    setPt([0, 0]);
  }, [r]);
  const check = () => {
    if (api.locked) return;
    const ok = r.kind === "line" ? m === r.m && c === r.c : pt[0] === r.p![0] && pt[1] === r.p![1];
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <GraphScene overlay={<PromptCard text={r.prompt} />}>
        {r.kind === "line" ? (
          <>
            <LineY m={m} c={c} color={C.orange} />
            {r.pts!.map((q, i) => (
              <Dot key={i} p={q} color={C.blue} r={0.13} label={i ? "B" : "A"} />
            ))}
          </>
        ) : (
          <>
            {r.kind === "solve" && (
              <>
                <LineY m={r.l1![0]} c={r.l1![1]} color={C.orange} />
                <LineY m={r.l2![0]} c={r.l2![1]} color={C.sky} />
              </>
            )}
            <Dot p={pt} color={C.green} r={0.16} label={`(${pt[0]}, ${pt[1]})`} />
          </>
        )}
        <Burst trigger={boom} position={[0, 0, 1]} />
      </GraphScene>
      <Controls>
        {r.kind === "line" ? (
          <>
            <ValueSlider label="Slope m" value={m} min={-3} max={3} onChange={setM} />
            <ValueSlider label="Intercept c" value={c} min={-4} max={4} onChange={setC} />
          </>
        ) : (
          <>
            <ValueSlider label="x" value={pt[0]} min={-6} max={6} onChange={(v) => setPt([v, pt[1]])} />
            <ValueSlider label="y" value={pt[1]} min={-4} max={4} onChange={(v) => setPt([pt[0], v])} />
          </>
        )}
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Trigonometry: ratios in a right triangle, and heights and distances.
// ═════════════════════════════════════════════════════════════════════
const rad = (d: number) => (d * Math.PI) / 180;

export function Trig(props: SimProps<"trig"> | GameProps<"trig">) {
  if (props.config.mode === "sim") return <TrigSim {...(props as SimProps<"trig">)} />;
  return <TrigGame {...(props as GameProps<"trig">)} />;
}

function TrigSim({ meta, config, onComplete }: SimProps<"trig">) {
  const tabs = (config as Extract<SimConfig, { engine: "trig"; mode: "sim" }>).tabs;
  const goals = [
    ...(tabs.includes("ratios")
      ? [
          { id: "sin30", label: "Find the angle whose sine is 1/2" },
          { id: "tan45", label: "Find the angle whose tangent is 1" },
          { id: "same", label: "Change the triangle's size: do the ratios change?" },
        ]
      : []),
    ...(tabs.includes("heights") ? [{ id: "height", label: "Measure a tower's height with an angle of elevation" }] : []),
  ];
  return (
    <SimShell meta={meta} icon={Mountain} goals={goals} onComplete={onComplete}>
      {(mark) => <TrigView tabs={tabs} mark={mark} />}
    </SimShell>
  );
}

function TrigView({ tabs, mark }: { tabs: ("ratios" | "heights")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      {tabs.length > 1 && (
        <PillRow className="mb-2">
          <Pill active={tab === "ratios"} onClick={() => setTab("ratios")}>
            Trigonometric ratios
          </Pill>
          <Pill active={tab === "heights"} onClick={() => setTab("heights")}>
            Heights and distances
          </Pill>
        </PillRow>
      )}
      {tab === "ratios" ? <RatiosLab mark={mark} /> : <HeightsLab mark={mark} />}
    </>
  );
}

function RatiosLab({ mark }: { mark: (id: string) => void }) {
  const [deg, setDeg] = useState(40);
  const [hyp, setHyp] = useState(5);
  const sizes = useRef(new Set<number>());
  const t = rad(deg);
  const opp = hyp * Math.sin(t);
  const adj = hyp * Math.cos(t);
  useEffect(() => {
    if (deg === 30) mark("sin30");
    if (deg === 45) mark("tan45");
    sizes.current.add(hyp);
    if (sizes.current.size >= 3) mark("same");
  }, [deg, hyp, mark]);
  const s = 4.5 / Math.max(5, hyp);
  const A: P2 = [-3, -2];
  const B: P2 = [-3 + adj * s, -2];
  const Cc: P2 = [-3 + adj * s, -2 + opp * s];
  return (
    <>
      <Scene camera={{ position: [0, 0, 8], fov: 50 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        <Ln a={A} b={B} color={C.blue} w={0.06} />
        <Ln a={B} b={Cc} color={C.green} w={0.06} />
        <Ln a={A} b={Cc} color={C.orange} w={0.06} />
        <mesh position={[A[0], A[1], 0.01]}>
          <circleGeometry args={[0.6, 32, 0, t]} />
          <meshBasicMaterial color="#FED7AA" />
        </mesh>
        <Label text={`θ = ${deg}°`} width={1.3} height={0.34} position={[A[0] + 1.2, A[1] + 0.3, 0.05]} bg="transparent" fg={C.ink} />
        <Label text={`adjacent ${round2(adj)}`} width={2.2} height={0.32} position={[(A[0] + B[0]) / 2, A[1] - 0.35, 0.05]} bg="transparent" fg="#1D4ED8" />
        <Label text={`opposite ${round2(opp)}`} width={2.2} height={0.32} position={[B[0] + 1.2, (B[1] + Cc[1]) / 2, 0.05]} bg="transparent" fg="#15803D" />
        <Label text={`hypotenuse ${hyp}`} width={2.2} height={0.32} position={[(A[0] + Cc[0]) / 2 - 0.6, (A[1] + Cc[1]) / 2 + 0.35, 0.05]} bg="transparent" fg="#C2410C" />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Angle θ" value={deg} min={5} max={85} step={5} onChange={setDeg} format={(v) => `${v}°`} />
        <ValueSlider label="Hypotenuse" value={hyp} min={2} max={8} onChange={setHyp} />
        <div className="flex flex-wrap gap-2">
          <Readout label="sin θ = opp ÷ hyp" value={round2(Math.sin(t)).toFixed(2)} />
          <Readout label="cos θ = adj ÷ hyp" value={round2(Math.cos(t)).toFixed(2)} />
          <Readout label="tan θ = opp ÷ adj" value={round2(Math.tan(t)).toFixed(2)} />
        </div>
        <Note>The ratios depend only on the angle, not on the size of the triangle. Remember: sin 30° = 1/2, tan 45° = 1, cos 60° = 1/2.</Note>
      </InfoBar>
    </>
  );
}

function Tower({ h, d, deg, scale }: { h: number; d: number; deg: number; scale: number }) {
  const t = rad(deg);
  const len = (d * scale) / Math.cos(t);
  return (
    <group>
      <Floor color="#BBF7D0" />
      <group position={[-3.5, 0, 0]} scale={0.7}>
        <Person shirt={C.orange} />
      </group>
      <Box s={[0.8, h * scale, 0.8]} p={[-3.5 + d * scale, (h * scale) / 2, 0]} c="#A8A29E" />
      <Box s={[0.9, 0.15, 0.9]} p={[-3.5 + d * scale, h * scale, 0]} c="#57534E" />
      <group position={[-3.5, 1, 0]} rotation={[0, 0, t]}>
        <mesh position={[len / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, len, 8]} />
          <meshBasicMaterial color="#EF4444" />
        </mesh>
      </group>
      <Label text={`${round2(d)} m`} width={1.2} height={0.3} position={[-3.5 + (d * scale) / 2, 0.05, 0.6]} rotation={[-Math.PI / 2, 0, 0]} bg="#FFFFFF" fg={C.ink} />
    </group>
  );
}

function HeightsLab({ mark }: { mark: (id: string) => void }) {
  const [deg, setDeg] = useState(30);
  const [d, setD] = useState(20);
  const h = d * Math.tan(rad(deg));
  useEffect(() => {
    if (deg === 60 && d === 20) mark("height");
  }, [deg, d, mark]);
  const scale = 7 / Math.max(d, 20, h);
  return (
    <>
      <Scene camera={{ position: [0, 3, 9], fov: 48 }} target={[0, 2, 0]} bg="#E0F2FE">
        <Tower h={h} d={d} deg={deg} scale={scale} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Angle of elevation" value={deg} min={15} max={75} step={15} onChange={setDeg} format={(v) => `${v}°`} />
        <ValueSlider label="Distance to tower" value={d} min={10} max={40} step={5} onChange={setD} format={(v) => `${v} m`} />
        <div className="flex flex-wrap gap-2">
          <Readout label="Height = distance × tan θ" value={`${d} × ${round2(Math.tan(rad(deg)))} = ${round2(h)} m`} />
        </div>
        <Note>Standing 20 m from a tower and looking up at 60° to its top, the height is 20 × tan 60° = 20√3 ≈ 34.64 m (the observer&apos;s eye height is ignored).</Note>
      </InfoBar>
    </>
  );
}

type TrigRound = { prompt: string; kind: "height" | "dist" | "angle"; d: number; h: number; deg: number; why: string };
const TAN: Record<number, number> = { 30: 1 / Math.sqrt(3), 45: 1, 60: Math.sqrt(3) };
function makeTrig(): TrigRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = (["height", "dist", "angle"] as const)[i % 3];
    const deg = pickOne([30, 45, 60]);
    if (kind === "height") {
      const d = pickOne([10, 15, 20, 30]);
      const h = d * TAN[deg]!;
      return { kind, prompt: `From ${d} m away, the top of a tower is seen at ${deg}°. Set the tower's height.`, d, h, deg, why: `h = ${d} × tan ${deg}° = ${round2(h)} m.` };
    }
    if (kind === "dist") {
      const h = pickOne([10, 15, 20, 30]);
      const d = h / TAN[deg]!;
      return { kind, prompt: `A ${h} m tower's top is seen at ${deg}°. How far away is the observer?`, d, h, deg, why: `d = ${h} ÷ tan ${deg}° = ${round2(d)} m.` };
    }
    const d = pickOne([10, 20]);
    const h = d * TAN[deg]!;
    return { kind, prompt: `A tower ${round2(h)} m high is ${d} m away. Set the angle of elevation to its top.`, d, h, deg, why: `tan θ = ${round2(h)} ÷ ${d} = ${round2(TAN[deg]!)}, so θ = ${deg}°.` };
  });
}

function TrigGame({ meta, onScore }: GameProps<"trig">) {
  return (
    <Game3DShell meta={meta} icon={Mountain} onScore={onScore}>
      {(api) => <TrigPlay api={api} />}
    </Game3DShell>
  );
}

function TrigPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeTrig);
  const r = rounds[api.round % 10]!;
  const [v, setV] = useState(10);
  const [boom, setBoom] = useState(0);
  useEffect(() => setV(r.kind === "angle" ? 15 : 10), [r]);
  const d = r.kind === "dist" ? v : r.d;
  const h = r.kind === "height" ? v : r.h;
  const deg = r.kind === "angle" ? v : r.deg;
  const check = () => {
    if (api.locked) return;
    const target = r.kind === "height" ? r.h : r.kind === "dist" ? r.d : r.deg;
    const ok = Math.abs(v - target) <= (r.kind === "angle" ? 0 : 0.15);
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  const scale = 7 / Math.max(d, 20, h);
  return (
    <>
      <Scene camera={{ position: [0, 3, 9], fov: 48 }} target={[0, 2, 0]} bg="#E0F2FE" overlay={<PromptCard text={r.prompt} />}>
        <Tower h={r.kind === "angle" ? r.h : h} d={d} deg={r.kind === "angle" ? deg : r.deg} scale={scale} />
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <Controls>
        {r.kind === "height" && <ValueSlider label="Height" value={v} min={1} max={60} step={0.01} onChange={setV} format={(x) => `${x.toFixed(2)} m`} />}
        {r.kind === "dist" && <ValueSlider label="Distance" value={v} min={1} max={60} step={0.01} onChange={setV} format={(x) => `${x.toFixed(2)} m`} />}
        {r.kind === "angle" && <ValueSlider label="Angle" value={v} min={15} max={75} step={15} onChange={setV} format={(x) => `${x}°`} />}
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}
