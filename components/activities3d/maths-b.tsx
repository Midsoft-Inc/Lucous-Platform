"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BarChart3, Circle as CircleIcon, Compass, TrendingUp } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, type ConstructKey, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { ValueSlider } from "./games-c";
import { Box, Cyl, Person } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round1, round2, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

/** Small line chart in SVG for proportion graphs. */
function MiniGraph({ points, current, xLabel, yLabel, xMax, yMax }: { points: [number, number][]; current: [number, number]; xLabel: string; yLabel: string; xMax: number; yMax: number }) {
  const W = 220;
  const H = 130;
  const px = (x: number) => 28 + (x / xMax) * (W - 40);
  const py = (y: number) => H - 22 - (y / yMax) * (H - 34);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-32 w-full max-w-[260px] shrink-0 rounded-xl bg-white ring-1 ring-[#FFEDD5]" aria-hidden>
      <line x1={28} y1={H - 22} x2={W - 8} y2={H - 22} stroke="#1C1917" strokeWidth={1.2} />
      <line x1={28} y1={H - 22} x2={28} y2={8} stroke="#1C1917" strokeWidth={1.2} />
      <polyline points={points.map(([x, y]) => `${px(x)},${py(y)}`).join(" ")} fill="none" stroke="#0EA5E9" strokeWidth={2} />
      <circle cx={px(current[0])} cy={py(current[1])} r={5} fill="#EA580C" />
      <text x={W - 8} y={H - 8} textAnchor="end" fontSize="10" fill="#57534E">
        {xLabel}
      </text>
      <text x={32} y={14} fontSize="10" fill="#57534E">
        {yLabel}
      </text>
    </svg>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Proportion lab: direct (cost and quantity) and inverse (workers and days).
// ═════════════════════════════════════════════════════════════════════
const VAR_GOALS = {
  direct: [
    { id: "dir_double", label: "Double the quantity and watch the cost double" },
    { id: "dir_find", label: "Find the cost of 7 notebooks at ₹25 each" },
  ],
  inverse: [
    { id: "inv_double", label: "Double the workers and watch the days halve" },
    { id: "inv_find", label: "Find how many workers finish the wall in 3 days" },
  ],
};

export function Variation({ meta, config, onComplete }: SimProps<"variation">) {
  const goals = config.tabs.flatMap((t) => VAR_GOALS[t]);
  return (
    <SimShell meta={meta} icon={TrendingUp} goals={goals} onComplete={onComplete}>
      {(mark) => <VariationView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function VariationView({ tabs, mark }: { tabs: ("direct" | "inverse")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      {tabs.length > 1 && (
        <PillRow className="mb-2">
          <Pill active={tab === "direct"} onClick={() => setTab("direct")}>
            Direct proportion
          </Pill>
          <Pill active={tab === "inverse"} onClick={() => setTab("inverse")}>
            Inverse proportion
          </Pill>
        </PillRow>
      )}
      {tab === "direct" ? <DirectLab mark={mark} /> : <InverseLab mark={mark} />}
    </>
  );
}

function DirectLab({ mark }: { mark: (id: string) => void }) {
  const [n, setN] = useState(3);
  const [p, setP] = useState(20);
  const prev = useRef(n);
  const changeN = (v: number) => {
    if (v === prev.current * 2) mark("dir_double");
    prev.current = v;
    setN(v);
  };
  useEffect(() => {
    if (n === 7 && p === 25) mark("dir_find");
  }, [n, p, mark]);
  const cost = n * p;
  return (
    <>
      <Scene camera={{ position: [0, 3, 5.2], fov: 45 }} target={[0, 0.8, 0]} bg="#F0F9FF">
        <Floor color="#E0F2FE" />
        {Array.from({ length: n }, (_, i) => (
          <Box key={i} s={[1.2, 0.12, 0.9]} p={[-1.6, 0.06 + i * 0.13, 0]} c={i % 2 ? C.sky : C.blue} />
        ))}
        {Array.from({ length: Math.min(60, Math.round(cost / 10)) }, (_, i) => (
          <Cyl key={i} rt={0.3} h={0.045} p={[1.6 + (i >= 30 ? 0.75 : 0), 0.03 + (i % 30) * 0.05, 0]} c="#EAB308" />
        ))}
        <Label text={`${n} notebooks`} width={1.8} height={0.35} position={[-1.6, 0.03, 0.9]} rotation={[-Math.PI / 2, 0, 0]} bg="#FFFFFF" fg={C.ink} />
        <Label text={`₹${cost}`} width={1.2} height={0.35} position={[1.9, 0.03, 0.9]} rotation={[-Math.PI / 2, 0, 0]} bg="#FFFFFF" fg={C.ink} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Notebooks" value={n} min={1} max={12} onChange={changeN} />
        <ValueSlider label="Price of one" value={p} min={5} max={50} step={5} onChange={setP} format={(v) => `₹${v}`} />
        <div className="flex flex-wrap items-center gap-3">
          <MiniGraph points={Array.from({ length: 13 }, (_, i) => [i, i * p])} current={[n, cost]} xLabel="notebooks" yLabel="cost (₹)" xMax={12} yMax={600} />
          <div className="flex flex-col gap-1.5">
            <Readout label="Cost" value={`${n} × ₹${p} = ₹${cost}`} />
            <Readout label="Cost ÷ quantity" value={`₹${p} (always the same)`} />
          </div>
        </div>
        <Note>In direct proportion, both quantities grow together and their ratio stays constant. The graph is a straight line through 0.</Note>
      </InfoBar>
    </>
  );
}

function InverseLab({ mark }: { mark: (id: string) => void }) {
  const WORK = 24;
  const [w, setW] = useState(2);
  const prev = useRef(w);
  const changeW = (v: number) => {
    if (v === prev.current * 2) mark("inv_double");
    prev.current = v;
    setW(v);
  };
  useEffect(() => {
    if (w === 8) mark("inv_find");
  }, [w, mark]);
  const days = WORK / w;
  return (
    <>
      <Scene camera={{ position: [0, 3.6, 7.2], fov: 45 }} target={[0, 1, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        {Array.from({ length: 6 }, (_, r) =>
          Array.from({ length: 8 }, (_, c) => <Box key={`${r}-${c}`} s={[0.58, 0.28, 0.4]} p={[-2.1 + c * 0.6 + (r % 2) * 0.3, 0.15 + r * 0.3, -1.2]} c={(r + c) % 2 ? "#B45309" : "#C2410C"} />),
        )}
        {Array.from({ length: w }, (_, i) => (
          <group key={i} position={[-3.3 + (i % 6) * 1.3, 0, 0.6 + Math.floor(i / 6) * 1.1]} scale={0.6}>
            <Person shirt={i % 2 ? C.sky : C.orange} hat="#FACC15" />
          </group>
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Workers" value={w} min={1} max={12} onChange={changeW} />
        <div className="flex flex-wrap items-center gap-3">
          <MiniGraph points={Array.from({ length: 12 }, (_, i) => [i + 1, WORK / (i + 1)])} current={[w, days]} xLabel="workers" yLabel="days" xMax={12} yMax={24} />
          <div className="flex flex-col gap-1.5">
            <Readout label="Days needed" value={`${WORK} ÷ ${w} = ${round2(days)}`} />
            <Readout label="Workers × days" value={`${w} × ${round2(days)} = ${WORK} (constant)`} />
          </div>
        </div>
        <Note>The wall needs {WORK} worker-days of work. More workers means fewer days: this is inverse proportion, and the product stays constant.</Note>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Statistics: joint bar graphs, and mean / median / mode with cube stacks.
// ═════════════════════════════════════════════════════════════════════
const JB = { cats: ["Class 6", "Class 7", "Class 8", "Class 9"], a: { name: "Boys", data: [24, 30, 18, 26], color: C.sky }, b: { name: "Girls", data: [20, 28, 22, 30], color: C.pink } };
const mean = (d: number[]) => d.reduce((s, x) => s + x, 0) / d.length;
const median = (d: number[]) => {
  const s = [...d].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const modes = (d: number[]) => {
  const c = new Map<number, number>();
  d.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1));
  const top = Math.max(...c.values());
  return top < 2 ? [] : [...c.entries()].filter(([, n]) => n === top).map(([v]) => v);
};

export function Stats(props: SimProps<"stats"> | GameProps<"stats">) {
  if (props.config.mode === "sim") return <StatsSim {...(props as SimProps<"stats">)} />;
  return <StatsGame {...(props as GameProps<"stats">)} />;
}

function StatsSim({ meta, config, onComplete }: SimProps<"stats">) {
  const tabs = (config as Extract<SimConfig, { engine: "stats"; mode: "sim" }>).tabs;
  const goals = [
    ...(tabs.includes("jointbar") ? [{ id: "jb", label: "Draw the joint bar graph from the table" }] : []),
    ...(tabs.includes("average")
      ? [
          { id: "mean", label: "Level the stacks to find the mean" },
          { id: "median", label: "Sort the stacks to find the median" },
          { id: "mode", label: "Find the mode" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={BarChart3} goals={goals} onComplete={onComplete}>
      {(mark) => <StatsView tabs={tabs} mark={mark} />}
    </SimShell>
  );
}

function StatsView({ tabs, mark }: { tabs: ("jointbar" | "average")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      {tabs.length > 1 && (
        <PillRow className="mb-2">
          <Pill active={tab === "jointbar"} onClick={() => setTab("jointbar")}>
            Joint bar graph
          </Pill>
          <Pill active={tab === "average"} onClick={() => setTab("average")}>
            Mean, median, mode
          </Pill>
        </PillRow>
      )}
      {tab === "jointbar" ? <JointBar mark={mark} /> : <AverageLab mark={mark} />}
    </>
  );
}

function Bar({ x, h, color, selected, label, onTap, scale = 0.08 }: { x: number; h: number; color: string; selected?: boolean; label?: string; onTap?: () => void; scale?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const target = Math.max(0.01, h * scale);
    m.scale.y = THREE.MathUtils.damp(m.scale.y, target, 8, dt);
    m.position.y = m.scale.y / 2;
  });
  return (
    <group
      position={[x, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onTap?.();
      }}
    >
      <mesh ref={ref} castShadow>
        <boxGeometry args={[0.55, 1, 0.55]} />
        <meshStandardMaterial color={color} emissive={selected ? "#F59E0B" : "#000000"} emissiveIntensity={selected ? 0.35 : 0} />
      </mesh>
      {label && <Label text={label} width={0.7} height={0.3} position={[0, h * scale + 0.3, 0]} bg="#FFFFFF" fg={C.ink} billboard />}
    </group>
  );
}

function JointBar({ mark }: { mark: (id: string) => void }) {
  const [a, setA] = useState([10, 10, 10, 10]);
  const [b, setB] = useState([10, 10, 10, 10]);
  const [sel, setSel] = useState<[0 | 1, number]>([0, 0]);
  const ok = a.every((v, i) => v === JB.a.data[i]) && b.every((v, i) => v === JB.b.data[i]);
  useEffect(() => {
    if (ok) mark("jb");
  }, [ok, mark]);
  const bump = (d: number) => {
    const [s, i] = sel;
    const f = (arr: number[]) => arr.map((v, k) => (k === i ? Math.max(0, Math.min(40, v + d)) : v));
    if (s === 0) setA(f);
    else setB(f);
  };
  return (
    <>
      <Scene camera={{ position: [0, 4, 8.5], fov: 45 }} target={[0, 1.3, 0]} bg="#F0F9FF">
        <Floor color="#E0F2FE" />
        <mesh position={[0, 1.6, -0.6]}>
          <planeGeometry args={[7.5, 3.6]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        {[10, 20, 30, 40].map((v) => (
          <group key={v} position={[0, v * 0.08, -0.55]}>
            <mesh>
              <planeGeometry args={[7.2, 0.015]} />
              <meshBasicMaterial color="#CBD5E1" />
            </mesh>
            <Label text={String(v)} width={0.45} height={0.25} position={[-3.55, 0, 0.01]} bg="transparent" fg={C.ink} />
          </group>
        ))}
        {JB.cats.map((c, i) => (
          <group key={c} position={[-2.4 + i * 1.6, 0, 0]}>
            <Bar x={-0.3} h={a[i]!} color={JB.a.color} selected={sel[0] === 0 && sel[1] === i} label={String(a[i])} onTap={() => setSel([0, i])} />
            <Bar x={0.3} h={b[i]!} color={JB.b.color} selected={sel[0] === 1 && sel[1] === i} label={String(b[i])} onTap={() => setSel([1, i])} />
            <Label text={c} width={1.3} height={0.3} position={[0, 0.03, 0.7]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
          </group>
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs">
            <thead>
              <tr className="text-[#57534E]">
                <th className="px-2 py-1 text-left">Students</th>
                {JB.cats.map((c) => (
                  <th key={c} className="px-2 py-1">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[JB.a, JB.b].map((s, si) => (
                <tr key={s.name}>
                  <td className="px-2 py-1 text-left font-bold" style={{ color: s.color }}>
                    {s.name}
                  </td>
                  {s.data.map((v, i) => (
                    <td key={i} className={cn("px-2 py-1 tabular-nums", (si === 0 ? a : b)[i] === v && "font-bold text-[#15803D]")}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PillRow>
          <Pill active={sel[0] === 0} onClick={() => setSel([0, sel[1]])}>
            {JB.a.name}
          </Pill>
          <Pill active={sel[0] === 1} onClick={() => setSel([1, sel[1]])}>
            {JB.b.name}
          </Pill>
          {JB.cats.map((c, i) => (
            <Pill key={c} active={sel[1] === i} tone="sky" onClick={() => setSel([sel[0], i])}>
              {c}
            </Pill>
          ))}
        </PillRow>
        <div className="flex flex-wrap items-center gap-2">
          <Readout label="Selected" value={`${sel[0] === 0 ? JB.a.name : JB.b.name}, ${JB.cats[sel[1]]}`} />
          <Pill onClick={() => bump(-2)}>− 2</Pill>
          <Pill onClick={() => bump(2)}>+ 2</Pill>
        </div>
        <Note tone={ok ? "good" : undefined}>
          {ok ? "Your joint bar graph matches the table! Two bars side by side make it easy to compare boys and girls in every class." : "Tap a bar, then use + and − to set its height from the table."}
        </Note>
      </InfoBar>
    </>
  );
}

function AverageLab({ mark }: { mark: (id: string) => void }) {
  const [data, setData] = useState([3, 7, 4, 8, 3]);
  const [view, setView] = useState<"raw" | "mean" | "sorted" | "mode">("raw");
  const [sel, setSel] = useState(0);
  const m = mean(data);
  const sorted = [...data].map((v, i) => ({ v, i })).sort((x, y) => x.v - y.v);
  const mo = modes(data);
  const show = (v: typeof view) => {
    setView(v);
    if (v === "mean") mark("mean");
    if (v === "sorted") mark("median");
    if (v === "mode") mark("mode");
  };
  const edit = (d: number) => {
    setView("raw");
    setData((arr) => arr.map((x, k) => (k === sel ? Math.max(1, Math.min(12, x + d)) : x)));
  };
  return (
    <>
      <Scene camera={{ position: [0, 4, 8], fov: 45 }} target={[0, 1.2, 0]} bg="#F5F3FF">
        <Floor color="#EDE9FE" />
        {data.map((v, i) => {
          const order = view === "sorted" ? sorted.findIndex((s) => s.i === i) : i;
          const mid = view === "sorted" && order === Math.floor(data.length / 2);
          const isMode = view === "mode" && mo.includes(v);
          return (
            <group key={i} position={[-2.4 + order * 1.2, 0, 0]}>
              <Bar x={0} h={view === "mean" ? m : v} scale={0.28} color={mid || isMode ? C.green : C.purple} selected={sel === i && view === "raw"} label={view === "mean" ? String(round1(m)) : String(v)} onTap={() => setSel(i)} />
            </group>
          );
        })}
        {view === "mean" && (
          <mesh position={[0, m * 0.28, 0.35]}>
            <boxGeometry args={[6.2, 0.03, 0.03]} />
            <meshBasicMaterial color={C.red} />
          </mesh>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          <Pill active={view === "mean"} onClick={() => show("mean")}>
            Level them (mean)
          </Pill>
          <Pill active={view === "sorted"} onClick={() => show("sorted")}>
            Sort (median)
          </Pill>
          <Pill active={view === "mode"} onClick={() => show("mode")}>
            Most common (mode)
          </Pill>
          <Pill active={view === "raw"} onClick={() => setView("raw")} tone="ink">
            Original
          </Pill>
        </PillRow>
        <div className="flex flex-wrap items-center gap-2">
          <Readout label="Data" value={data.join(", ")} />
          <Pill onClick={() => edit(-1)}>− 1</Pill>
          <Pill onClick={() => edit(1)}>+ 1</Pill>
          <span className="text-xs text-[#78716C]">Tap a stack to edit it.</span>
        </div>
        <Note>
          {view === "mean"
            ? `Sharing the total ${data.reduce((s, x) => s + x, 0)} equally between ${data.length} stacks gives the mean: ${round2(m)}.`
            : view === "sorted"
              ? `In order: ${sorted.map((s) => s.v).join(", ")}. The middle value, the median, is ${median(data)}.`
              : view === "mode"
                ? mo.length
                  ? `The mode is ${mo.join(" and ")}: it appears most often.`
                  : "Every value appears once, so there is no mode."
                : "Five friends' scores. Use the buttons to find the mean, the median and the mode."}
        </Note>
      </InfoBar>
    </>
  );
}

type StatRound = { kind: "mean" | "median" | "mode" | "range"; target: number; data: number[] };
function makeStatRounds(): StatRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = (["mean", "median", "mode", "range"] as const)[i % 4];
    const data = Array.from({ length: 5 }, () => rnd(2, 9));
    let target = 0;
    if (kind === "mean") target = pickOne([4, 5, 6, 7].filter((t) => t !== mean(data)));
    if (kind === "median") target = pickOne([3, 4, 5, 6, 7].filter((t) => t !== median(data)));
    if (kind === "mode") target = pickOne([2, 3, 4, 5, 6, 7, 8].filter((t) => !(modes(data).length === 1 && modes(data)[0] === t)));
    if (kind === "range") target = pickOne([3, 4, 5, 6].filter((t) => t !== Math.max(...data) - Math.min(...data)));
    return { kind, target, data };
  });
}

function StatsGame({ meta, onScore }: GameProps<"stats">) {
  return (
    <Game3DShell meta={meta} icon={BarChart3} onScore={onScore}>
      {(api) => <StatsPlay api={api} />}
    </Game3DShell>
  );
}

function StatsPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeStatRounds);
  const r = rounds[api.round % 10]!;
  const [data, setData] = useState(r.data);
  const [sel, setSel] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setData(r.data);
    setSel(0);
  }, [r]);
  const prompt = {
    mean: `Change the data so the MEAN is ${r.target}`,
    median: `Change the data so the MEDIAN is ${r.target}`,
    mode: `Change the data so ${r.target} is the only MODE`,
    range: `Change the data so the RANGE is ${r.target}`,
  }[r.kind];
  const check = () => {
    if (api.locked) return;
    const mo = modes(data);
    const ok = r.kind === "mean" ? mean(data) === r.target : r.kind === "median" ? median(data) === r.target : r.kind === "mode" ? mo.length === 1 && mo[0] === r.target : Math.max(...data) - Math.min(...data) === r.target;
    if (ok) setBoom((b) => b + 1);
    const why =
      r.kind === "mean"
        ? `Mean = total ÷ 5. For a mean of ${r.target} the total must be ${r.target * 5}; yours is ${data.reduce((s, x) => s + x, 0)}.`
        : r.kind === "median"
          ? `Sort the values: ${[...data].sort((a, b) => a - b).join(", ")}. The middle one is the median.`
          : r.kind === "mode"
            ? `The mode is the value that appears most often, and ${r.target} must appear more often than any other.`
            : `Range = largest − smallest = ${Math.max(...data)} − ${Math.min(...data)}.`;
    api.answer(ok, why);
  };
  return (
    <>
      <Scene camera={{ position: [0, 4, 8], fov: 45 }} target={[0, 1.4, 0]} bg="#F5F3FF" overlay={<PromptCard text={prompt} />}>
        <Floor color="#EDE9FE" />
        {data.map((v, i) => (
          <Bar key={i} x={-2.4 + i * 1.2} h={v} scale={0.28} color={C.purple} selected={sel === i} label={String(v)} onTap={() => setSel(i)} />
        ))}
        <Burst trigger={boom} position={[0, 2.5, 0]} />
      </Scene>
      <Controls>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {data.map((v, i) => (
            <Pill key={i} active={sel === i} onClick={() => setSel(i)}>
              {v}
            </Pill>
          ))}
          <Pill tone="ink" onClick={() => setData((d) => d.map((x, k) => (k === sel ? Math.max(1, x - 1) : x)))}>
            − 1
          </Pill>
          <Pill tone="ink" onClick={() => setData((d) => d.map((x, k) => (k === sel ? Math.min(12, x + 1) : x)))}>
            + 1
          </Pill>
        </div>
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Circle lab: parts of a circle, π with a rolling wheel, area by sectors,
// and chord / angle properties.
// ═════════════════════════════════════════════════════════════════════
const PARTS = [
  { id: "radius", label: "Radius", text: "A radius joins the centre to any point on the circle. All radii are equal." },
  { id: "diameter", label: "Diameter", text: "A diameter is a chord through the centre. Diameter = 2 × radius." },
  { id: "chord", label: "Chord", text: "A chord joins any two points on the circle. The diameter is the longest chord." },
  { id: "arc", label: "Arc", text: "An arc is a part of the circle between two points." },
  { id: "sector", label: "Sector", text: "A sector is the region between two radii and an arc, like a slice of pizza." },
  { id: "segment", label: "Segment", text: "A segment is the region between a chord and an arc." },
  { id: "tangent", label: "Tangent", text: "A tangent touches the circle at exactly one point and is perpendicular to the radius there." },
] as const;

export function CircleLab({ meta, config, onComplete }: SimProps<"circle">) {
  const tabs = (config as Extract<SimConfig, { engine: "circle"; mode: "sim" }>).tabs;
  const goals = [
    ...(tabs.includes("parts") ? [{ id: "parts", label: "Explore all seven parts of a circle" }] : []),
    ...(tabs.includes("pi") ? [{ id: "pi", label: "Roll two different wheels and compare circumference ÷ diameter" }] : []),
    ...(tabs.includes("area") ? [{ id: "area", label: "Cut a circle into 16+ sectors and rearrange it" }] : []),
    ...(tabs.includes("chords") ? [
      { id: "bisect", label: "See the perpendicular from the centre bisect a chord" },
      { id: "inscribed", label: "Compare an inscribed angle with the central angle" },
    ] : []),
  ];
  return (
    <SimShell meta={meta} icon={CircleIcon} goals={goals} onComplete={onComplete}>
      {(mark) => <CircleView tabs={tabs} mark={mark} />}
    </SimShell>
  );
}

function CircleView({ tabs, mark }: { tabs: ("parts" | "pi" | "area" | "chords")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = { parts: "Parts of a circle", pi: "Circumference and π", area: "Area", chords: "Chords and angles" };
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
      {tab === "parts" && <CircleParts mark={mark} />}
      {tab === "pi" && <PiWheel mark={mark} />}
      {tab === "area" && <CircleArea mark={mark} />}
      {tab === "chords" && <ChordLab mark={mark} />}
    </>
  );
}

/** A thin line segment in the XY plane. */
function Ln({ a, b, color, w = 0.04 }: { a: [number, number]; b: [number, number]; color: string; w?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]}>
      <boxGeometry args={[len, w, 0.02]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}
function Ring({ r, color = C.ink, from = 0, len = Math.PI * 2, w = 0.035 }: { r: number; color?: string; from?: number; len?: number; w?: number }) {
  return (
    <mesh rotation={[0, 0, from]}>
      <ringGeometry args={[r - w / 2, r + w / 2, 96, 1, 0, len]} />
      <meshBasicMaterial color={color} side={THREE.DoubleSide} />
    </mesh>
  );
}
const at = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];

function CircleParts({ mark }: { mark: (id: string) => void }) {
  const [part, setPart] = useState<(typeof PARTS)[number]["id"] | null>(null);
  const seen = useRef(new Set<string>());
  const pick = (id: (typeof PARTS)[number]["id"]) => {
    setPart(id);
    seen.current.add(id);
    if (seen.current.size === PARTS.length) mark("parts");
  };
  const R = 2;
  const hi = "#EA580C";
  return (
    <>
      <Scene camera={{ position: [0, 0, 7.5], fov: 45 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        <mesh>
          <circleGeometry args={[R, 96]} />
          <meshBasicMaterial color="#F0F9FF" />
        </mesh>
        <Ring r={R} />
        <mesh position={[0, 0, 0.03]}>
          <circleGeometry args={[0.06, 16]} />
          <meshBasicMaterial color={C.ink} />
        </mesh>
        <Label text="O" width={0.3} height={0.3} position={[-0.2, -0.2, 0.05]} bg="transparent" fg={C.ink} />
        {part === "radius" && <Ln a={[0, 0]} b={at(R, 0.6)} color={hi} />}
        {part === "diameter" && <Ln a={at(R, 2.6)} b={at(R, 2.6 + Math.PI)} color={hi} />}
        {part === "chord" && <Ln a={at(R, 2.2)} b={at(R, 0.4)} color={hi} />}
        {part === "arc" && <Ring r={R} color={hi} from={0.3} len={1.4} w={0.09} />}
        {part === "sector" && (
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[R, 48, 0.4, 1.2]} />
            <meshBasicMaterial color="#FDBA74" />
          </mesh>
        )}
        {part === "segment" && <SegmentShape R={R} a={-0.4} b={1.4} />}
        {part === "tangent" && (
          <>
            <Ln a={[R, -2]} b={[R, 2]} color={hi} />
            <Ln a={[0, 0]} b={[R, 0]} color={C.sky} />
            <Label text="90°" width={0.5} height={0.3} position={[R - 0.35, 0.22, 0.05]} bg="transparent" fg={C.ink} />
          </>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {PARTS.map((p) => (
            <Pill key={p.id} active={part === p.id} onClick={() => pick(p.id)}>
              {seen.current.has(p.id) ? "✓ " : ""}
              {p.label}
            </Pill>
          ))}
        </PillRow>
        <Note>{part ? PARTS.find((p) => p.id === part)!.text : "Tap each part to see it drawn on the circle."}</Note>
      </InfoBar>
    </>
  );
}

function SegmentShape({ R, a, b }: { R: number; a: number; b: number }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(...at(R, a));
    for (let t = a; t <= b; t += 0.02) s.lineTo(...at(R, t));
    s.lineTo(...at(R, b));
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, [R, a, b]);
  return (
    <mesh geometry={geo} position={[0, 0, 0.01]}>
      <meshBasicMaterial color="#FDBA74" />
    </mesh>
  );
}

function PiWheel({ mark }: { mark: (id: string) => void }) {
  const [d, setD] = useState(1.2);
  const [roll, setRoll] = useState(0);
  const [results, setResults] = useState<{ d: number; c: number }[]>([]);
  const onDone = (dd: number) => {
    setResults((r) => {
      const next = [...r.filter((x) => x.d !== dd), { d: dd, c: Math.PI * dd }];
      if (next.length >= 2) mark("pi");
      return next;
    });
  };
  return (
    <>
      <Scene camera={{ position: [0, 1.8, 8], fov: 45 }} target={[0, 1, 0]} bg="#F0FDF4">
        <Floor color="#BBF7D0" />
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[10, 0.04, 0.6]} />
          <meshStandardMaterial color="#D6D3D1" />
        </mesh>
        <RollingWheel key={`${roll}-${d}`} d={d} rolling={roll > 0} onDone={onDone} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Diameter" value={d} min={0.6} max={2.2} step={0.2} onChange={setD} format={(v) => `${v.toFixed(1)} m`} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={() => setRoll((r) => r + 1)}>Roll one full turn</CheckButton>
          {results.map((r) => (
            <Readout key={r.d} label={`d = ${r.d.toFixed(1)} m`} value={`C = ${round2(r.c)} m, C ÷ d = ${round2(r.c / r.d)}`} />
          ))}
        </div>
        <Note>In one full turn the wheel travels its circumference. For every circle, circumference ÷ diameter = π ≈ 3.14 (or 22/7), so C = πd = 2πr.</Note>
      </InfoBar>
    </>
  );
}

/** A wheel that rolls exactly one turn, painting the distance it covers. */
function RollingWheel({ d, rolling, onDone }: { d: number; rolling: boolean; onDone: (d: number) => void }) {
  const wheel = useRef<THREE.Group>(null);
  const trail = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const fired = useRef(false);
  const start = -4.4;
  useFrame((_, dt) => {
    const g = wheel.current;
    if (!g) return;
    if (rolling && t.current < 1) {
      t.current = Math.min(1, t.current + dt * 0.45);
      if (t.current >= 1 && !fired.current) {
        fired.current = true;
        onDone(d);
      }
    }
    const ang = t.current * Math.PI * 2;
    const dist = (ang * d) / 2;
    g.position.set(start + dist, d / 2, 0);
    g.rotation.z = -ang;
    if (trail.current) {
      trail.current.scale.x = Math.max(0.001, dist);
      trail.current.position.x = start + dist / 2;
    }
  });
  return (
    <>
      <mesh ref={trail} position={[start, 0.05, 0.31]} scale={[0.001, 1, 1]}>
        <boxGeometry args={[1, 0.02, 0.04]} />
        <meshBasicMaterial color={C.red} />
      </mesh>
      <group ref={wheel} position={[start, d / 2, 0]}>
        <mesh>
          <torusGeometry args={[d / 2, 0.05, 12, 48]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
            <boxGeometry args={[d, 0.03, 0.03]} />
            <meshStandardMaterial color="#94A3B8" />
          </mesh>
        ))}
        <mesh position={[d / 2, 0, 0.05]}>
          <sphereGeometry args={[0.07, 12, 10]} />
          <meshBasicMaterial color={C.red} />
        </mesh>
      </group>
    </>
  );
}

function CircleArea({ mark }: { mark: (id: string) => void }) {
  const [n, setN] = useState(8);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    if (flat && n >= 16) mark("area");
  }, [flat, n, mark]);
  const R = 1.4;
  const th = (Math.PI * 2) / n;
  return (
    <>
      <Scene camera={{ position: [0, 0, 8], fov: 45 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        {Array.from({ length: n }, (_, k) => (
          <Sector key={`${n}-${k}`} k={k} n={n} R={R} th={th} flat={flat} />
        ))}
        {flat && (
          <>
            <Label text={`πr ≈ ${round2(Math.PI * R)}`} width={1.6} height={0.35} position={[0, -0.95 - R / 2, 0]} bg="transparent" fg={C.ink} />
            <Label text="r" width={0.3} height={0.35} position={[-(Math.PI * R) / 2 - 0.55, 0, 0]} bg="transparent" fg={C.ink} />
          </>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Sectors" value={n} min={4} max={32} step={2} onChange={setN} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={() => setFlat((f) => !f)}>{flat ? "Put the circle back" : "Rearrange the sectors"}</CheckButton>
        </div>
        <Note>The more sectors you cut, the closer the shape gets to a rectangle with length πr (half the circumference) and height r. So the area of a circle = πr × r = πr².</Note>
      </InfoBar>
    </>
  );
}

function Sector({ k, n, R, th, flat }: { k: number; n: number; R: number; th: number; flat: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const half = (n / 2) * R * th;
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    t.current = THREE.MathUtils.damp(t.current, flat ? 1 : 0, 7, dt);
    if (Math.abs(t.current - (flat ? 1 : 0)) < 0.002) t.current = flat ? 1 : 0;
    const even = k % 2 === 0;
    const fx = (even ? (k / 2) * R * th : ((k - 1) / 2) * R * th + (R * th) / 2) - half / 2 + (R * th) / 4;
    const fy = even ? -R / 2 : R / 2;
    m.position.set(fx * t.current, fy * t.current, 0);
    // Turn the short way round to the target direction.
    const target = even ? Math.PI / 2 : -Math.PI / 2;
    let from = k * th;
    while (from - target > Math.PI) from -= Math.PI * 2;
    while (target - from > Math.PI) from += Math.PI * 2;
    m.rotation.z = THREE.MathUtils.lerp(from, target, t.current);
  });
  return (
    <mesh ref={ref}>
      <circleGeometry args={[R, 8, -th / 2, th]} />
      <meshBasicMaterial color={k % 2 ? C.sky : C.orange} side={THREE.DoubleSide} />
    </mesh>
  );
}

function ChordLab({ mark }: { mark: (id: string) => void }) {
  const [half, setHalf] = useState(50);
  const [p, setP] = useState(200);
  const seen = useRef(new Set<number>());
  const R = 2;
  const a = (half * Math.PI) / 180;
  const A = at(R, -Math.PI / 2 - a);
  const B = at(R, -Math.PI / 2 + a);
  const M: [number, number] = [0, -R * Math.cos(a)];
  const P = at(R, (p * Math.PI) / 180);
  const central = 2 * half;
  const ang = (u: [number, number], v: [number, number], w: [number, number]) => {
    const x1 = u[0] - v[0];
    const y1 = u[1] - v[1];
    const x2 = w[0] - v[0];
    const y2 = w[1] - v[1];
    return (Math.acos((x1 * x2 + y1 * y2) / (Math.hypot(x1, y1) * Math.hypot(x2, y2))) * 180) / Math.PI;
  };
  const inscribed = ang(A, P, B);
  useEffect(() => {
    mark("bisect");
  }, [mark]);
  useEffect(() => {
    seen.current.add(p);
    if (seen.current.size >= 3) mark("inscribed");
  }, [p, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 0, 7.5], fov: 45 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        <Ring r={R} />
        <Ln a={A} b={B} color={C.blue} />
        <Ln a={[0, 0]} b={M} color={C.green} />
        <Ln a={[0, 0]} b={A} color="#A8A29E" w={0.025} />
        <Ln a={[0, 0]} b={B} color="#A8A29E" w={0.025} />
        <Ln a={P} b={A} color={C.orange} />
        <Ln a={P} b={B} color={C.orange} />
        {[
          ["A", A],
          ["B", B],
          ["M", M],
          ["O", [0, 0] as [number, number]],
          ["P", P],
        ].map(([n, q]) => (
          <group key={n as string} position={[(q as [number, number])[0], (q as [number, number])[1], 0.05]}>
            <mesh>
              <circleGeometry args={[0.07, 16]} />
              <meshBasicMaterial color={C.ink} />
            </mesh>
            <Label text={n as string} width={0.3} height={0.3} position={[0.22, 0.18, 0]} bg="transparent" fg={C.ink} />
          </group>
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Chord size" value={half} min={20} max={80} step={5} onChange={setHalf} format={(v) => `${2 * v}°`} />
        <ValueSlider label="Move P" value={p} min={110} max={430} step={10} onChange={setP} format={(v) => `${v % 360}°`} />
        <div className="flex flex-wrap gap-2">
          <Readout label="AM = MB" value={`${round2(Math.hypot(A[0] - M[0], A[1] - M[1]))} = ${round2(Math.hypot(B[0] - M[0], B[1] - M[1]))}`} />
          <Readout label="Central ∠AOB" value={`${central}°`} />
          <Readout label="Inscribed ∠APB" value={`${round1(inscribed)}°`} />
        </div>
        <Note>The perpendicular from the centre O to a chord bisects it (AM = MB). An angle at the circle (∠APB) is half the angle at the centre (∠AOB), wherever P is on the major arc.</Note>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Compass-and-ruler constructions, one step at a time.
// ═════════════════════════════════════════════════════════════════════
type P2 = [number, number];
type Arc = { c: string; r: number; a0: number; a1: number };
type Step = { kind: "width"; text: string; min: number; max: number } | { kind: "arc"; text: string; center: string; arcs: number[] } | { kind: "line"; text: string; a: string; b: string; extend?: number };
type Built = { points: Record<string, P2>; given: [string, string][]; arcs: Arc[]; steps: Step[]; appear: Record<string, number>; done: string };

const ang2 = (p: P2, q: P2) => Math.atan2(q[1] - p[1], q[0] - p[0]);
const arcAround = (c: string, C0: P2, target: P2, r: number, spread = 0.3): Arc => {
  const a = ang2(C0, target);
  return { c, r, a0: a - spread, a1: a + spread };
};

function build(key: ConstructKey, w: number[]): Built {
  const r = w[0] ?? 2.5;
  switch (key) {
    case "perp_bisector": {
      const A: P2 = [-2, 0];
      const B: P2 = [2, 0];
      const h = Math.sqrt(Math.max(0.01, r * r - 4));
      const P: P2 = [0, h];
      const Q: P2 = [0, -h];
      return {
        points: { A, B, P, Q },
        given: [["A", "B"]],
        arcs: [arcAround("A", A, P, r), arcAround("A", A, Q, r), arcAround("B", B, P, r), arcAround("B", B, Q, r)],
        steps: [
          { kind: "width", text: "Open the compass to MORE than half of AB (AB = 4 cm).", min: 2.1, max: 3.6 },
          { kind: "arc", text: "Put the compass point on A and draw arcs above and below AB.", center: "A", arcs: [0, 1] },
          { kind: "arc", text: "Keep the same width. Put the point on B and draw arcs that cut the first ones.", center: "B", arcs: [2, 3] },
          { kind: "line", text: "Join the two crossing points P and Q with the ruler.", a: "P", b: "Q" },
        ],
        appear: { A: 0, B: 0, P: 3, Q: 3 },
        done: "PQ is the perpendicular bisector of AB: it meets AB at its midpoint at 90°.",
      };
    }
    case "angle_bisector": {
      const O: P2 = [-2.5, -1.5];
      const A: P2 = [2.5, -1.5];
      const t = (70 * Math.PI) / 180;
      const B: P2 = [O[0] + 4.6 * Math.cos(t), O[1] + 4.6 * Math.sin(t)];
      const P: P2 = [O[0] + r, O[1]];
      const Q: P2 = [O[0] + r * Math.cos(t), O[1] + r * Math.sin(t)];
      const d = 2 * r * Math.cos(t / 2);
      const R: P2 = [O[0] + d * Math.cos(t / 2), O[1] + d * Math.sin(t / 2)];
      return {
        points: { O, A, B, P, Q, R },
        given: [
          ["O", "A"],
          ["O", "B"],
        ],
        arcs: [{ c: "O", r, a0: -0.15, a1: t + 0.15 }, arcAround("P", P, R, r), arcAround("Q", Q, R, r)],
        steps: [
          { kind: "width", text: "Open the compass to any convenient width (1.2 to 3 cm).", min: 1.2, max: 3 },
          { kind: "arc", text: "Put the point on O and draw an arc cutting both arms at P and Q.", center: "O", arcs: [0] },
          { kind: "arc", text: "Put the point on P and draw an arc inside the angle.", center: "P", arcs: [1] },
          { kind: "arc", text: "Same width: put the point on Q and draw an arc cutting the last one at R.", center: "Q", arcs: [2] },
          { kind: "line", text: "Join O to R.", a: "O", b: "R", extend: 4.6 },
        ],
        appear: { O: 0, A: 0, B: 0, P: 2, Q: 2, R: 4 },
        done: "OR bisects ∠AOB: the 70° angle is split into two angles of 35°.",
      };
    }
    case "angle60": {
      const O: P2 = [-2, -1.5];
      const L: P2 = [3, -1.5];
      const P: P2 = [O[0] + r, O[1]];
      const Q: P2 = [O[0] + r * Math.cos(Math.PI / 3), O[1] + r * Math.sin(Math.PI / 3)];
      return {
        points: { O, L, P, Q },
        given: [["O", "L"]],
        arcs: [{ c: "O", r, a0: -0.1, a1: 1.5 }, arcAround("P", P, Q, r)],
        steps: [
          { kind: "width", text: "Open the compass to any width (1.5 to 3 cm).", min: 1.5, max: 3 },
          { kind: "arc", text: "Put the point on O and draw a big arc cutting the line at P.", center: "O", arcs: [0] },
          { kind: "arc", text: "Same width: put the point on P and cut the first arc at Q.", center: "P", arcs: [1] },
          { kind: "line", text: "Draw the ray from O through Q.", a: "O", b: "Q", extend: 4.2 },
        ],
        appear: { O: 0, L: 0, P: 2, Q: 3 },
        done: "∠QOP = 60°, because O, P and Q make an equilateral triangle (all sides equal the compass width).",
      };
    }
    case "perp_at_point": {
      const r2 = w[1] ?? r + 1;
      const L: P2 = [-3.2, -1.2];
      const Rr: P2 = [3.2, -1.2];
      const P: P2 = [0, -1.2];
      const A: P2 = [-r, -1.2];
      const B: P2 = [r, -1.2];
      const Q: P2 = [0, -1.2 + Math.sqrt(Math.max(0.01, r2 * r2 - r * r))];
      return {
        points: { L, R: Rr, P, A, B, Q },
        given: [["L", "R"]],
        arcs: [
          { c: "P", r, a0: Math.PI - 0.25, a1: Math.PI + 0.25 },
          { c: "P", r, a0: -0.25, a1: 0.25 },
          arcAround("A", A, Q, r2, 0.25),
          arcAround("B", B, Q, r2, 0.25),
        ],
        steps: [
          { kind: "width", text: "Open the compass to a small width (1 to 2 cm).", min: 1, max: 2 },
          { kind: "arc", text: "Put the point on P and cut the line on both sides at A and B.", center: "P", arcs: [0, 1] },
          { kind: "width", text: "Now open the compass WIDER than PA.", min: r + 0.4, max: r + 2 },
          { kind: "arc", text: "Put the point on A and draw an arc above P.", center: "A", arcs: [2] },
          { kind: "arc", text: "Same width: put the point on B and cut that arc at Q.", center: "B", arcs: [3] },
          { kind: "line", text: "Join P and Q.", a: "P", b: "Q" },
        ],
        appear: { L: 0, R: 0, P: 0, A: 2, B: 2, Q: 5 },
        done: "PQ is perpendicular to the line at P: ∠QPB = 90°.",
      };
    }
    case "triangle_sss": {
      const A: P2 = [-2.5, -1.5];
      const B: P2 = [2.5, -1.5];
      const Cc: P2 = [-0.7, 0.9];
      return {
        points: { A, B, C: Cc },
        given: [["A", "B"]],
        arcs: [arcAround("A", A, Cc, 3, 0.35), arcAround("B", B, Cc, 4, 0.35)],
        steps: [
          { kind: "width", text: "Triangle ABC has AB = 5 cm, AC = 3 cm, BC = 4 cm. Open the compass to 3 cm.", min: 2.95, max: 3.05 },
          { kind: "arc", text: "Put the point on A and draw an arc above AB.", center: "A", arcs: [0] },
          { kind: "width", text: "Now open the compass to 4 cm.", min: 3.95, max: 4.05 },
          { kind: "arc", text: "Put the point on B and cut the first arc at C.", center: "B", arcs: [1] },
          { kind: "line", text: "Join A to C.", a: "A", b: "C" },
          { kind: "line", text: "Join B to C.", a: "B", b: "C" },
        ],
        appear: { A: 0, B: 0, C: 4 },
        done: "Triangle ABC is constructed from its three sides (SSS). Measure ∠C: it is 90°, because 3² + 4² = 5².",
      };
    }
  }
}

const CONSTRUCT_NAMES: Record<ConstructKey, string> = {
  perp_bisector: "Perpendicular bisector",
  angle_bisector: "Angle bisector",
  angle60: "Angle of 60°",
  perp_at_point: "Perpendicular at a point",
  triangle_sss: "Triangle from 3 sides",
};

export function Construct({ meta, config, onComplete }: SimProps<"construct">) {
  const goals = config.items.map((k) => ({ id: k, label: `Construct: ${CONSTRUCT_NAMES[k].toLowerCase()}` }));
  return (
    <SimShell meta={meta} icon={Compass} goals={goals} onComplete={onComplete}>
      {(mark) => <ConstructBoard items={config.items} mark={mark} />}
    </SimShell>
  );
}

function ConstructBoard({ items, mark }: { items: ConstructKey[]; mark: (id: string) => void }) {
  const [key, setKey] = useState(items[0]!);
  const [widths, setWidths] = useState<number[]>([]);
  const [width, setWidth] = useState(2.5);
  const [step, setStep] = useState(0);
  const [drawn, setDrawn] = useState<{ arcs: number[]; lines: Step[] }>({ arcs: [], lines: [] });
  const [pending, setPending] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone?: "good" | "bad" } | null>(null);
  const b = build(key, widths.length ? widths : [width]);
  const cur = b.steps[step];
  const finished = step >= b.steps.length;

  useEffect(() => {
    if (finished) mark(key);
  }, [finished, key, mark]);

  const reset = (k: ConstructKey) => {
    setKey(k);
    setWidths([]);
    setWidth(2.5);
    setStep(0);
    setDrawn({ arcs: [], lines: [] });
    setPending(null);
    setMsg(null);
  };

  const setW = () => {
    if (cur?.kind !== "width") return;
    if (width < cur.min || width > cur.max) return setMsg({ text: `Not quite. ${cur.text}`, tone: "bad" });
    setWidths((w) => [...w, width]);
    setStep((s) => s + 1);
    setMsg(null);
  };
  const tapPoint = (id: string) => {
    if (!cur || cur.kind === "width") return;
    if (cur.kind === "arc") {
      if (id !== cur.center) return setMsg({ text: `Put the compass point on ${cur.center}.`, tone: "bad" });
      setDrawn((d) => ({ ...d, arcs: [...d.arcs, ...cur.arcs] }));
      setStep((s) => s + 1);
      setMsg(null);
      return;
    }
    if (!pending) {
      if (id !== cur.a && id !== cur.b) return setMsg({ text: `Start the line at ${cur.a} or ${cur.b}.`, tone: "bad" });
      setPending(id);
      return;
    }
    const other = pending === cur.a ? cur.b : cur.a;
    if (id !== other) return setMsg({ text: `Now tap ${other}.`, tone: "bad" });
    setDrawn((d) => ({ ...d, lines: [...d.lines, cur] }));
    setPending(null);
    setStep((s) => s + 1);
    setMsg(null);
  };

  const visible = Object.entries(b.points).filter(([id]) => (b.appear[id] ?? 0) <= step);
  const W = (p: P2): V3 => [p[0], 0.03, -p[1]];

  return (
    <>
      {items.length > 1 && (
        <PillRow className="mb-2">
          {items.map((k) => (
            <Pill key={k} active={k === key} onClick={() => reset(k)}>
              {CONSTRUCT_NAMES[k]}
            </Pill>
          ))}
        </PillRow>
      )}
      <Scene camera={{ position: [0, 8.5, 2.2], fov: 50 }} target={[0, 0, 0.2]} bg="#E7E5E4">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8.4, 6]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          {b.given.map(([p, q], i) => (
            <Ln key={`g${i}`} a={b.points[p]!} b={b.points[q]!} color={C.ink} w={0.035} />
          ))}
          {drawn.arcs.map((i) => {
            const a = b.arcs[i]!;
            const c = b.points[a.c]!;
            return (
              <group key={`a${i}`} position={[c[0], c[1], 0]}>
                <Ring r={a.r} from={a.a0} len={a.a1 - a.a0} color="#64748B" w={0.025} />
              </group>
            );
          })}
          {drawn.lines.map((s, i) => {
            if (s.kind !== "line") return null;
            const p = b.points[s.a]!;
            const q = b.points[s.b]!;
            const end: P2 = s.extend ? [p[0] + Math.cos(ang2(p, q)) * s.extend, p[1] + Math.sin(ang2(p, q)) * s.extend] : q;
            const start: P2 = !s.extend && s.a === "P" && s.b === "Q" && key === "perp_bisector" ? [p[0], p[1] + 0.4] : p;
            const fin: P2 = !s.extend && key === "perp_bisector" ? [q[0], q[1] - 0.4] : end;
            return <Ln key={`l${i}`} a={start} b={fin} color={C.orange} w={0.05} />;
          })}
        </group>
        {visible.map(([id, p]) => (
          <group
            key={id}
            position={W(p)}
            onClick={(e) => {
              e.stopPropagation();
              tapPoint(id);
            }}
          >
            <mesh>
              <sphereGeometry args={[0.1, 16, 12]} />
              <meshStandardMaterial color={pending === id ? C.orange : cur && cur.kind === "arc" && cur.center === id ? C.green : C.ink} />
            </mesh>
            <mesh visible={false}>
              <sphereGeometry args={[0.45, 8, 6]} />
            </mesh>
            <Label text={id} width={0.35} height={0.35} position={[0.25, 0.05, -0.25]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
          </group>
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        {cur?.kind === "width" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <ValueSlider label="Compass width" value={width} min={0.5} max={4.5} step={0.05} onChange={setWidth} format={(v) => `${v.toFixed(2)} cm`} />
            </div>
            <CheckButton onClick={setW}>Set width</CheckButton>
          </div>
        )}
        {cur && cur.kind !== "width" && (
          <PillRow>
            <span className="text-xs font-bold text-[#57534E]">Tap a point on the paper, or here:</span>
            {visible.map(([id]) => (
              <Pill key={id} active={pending === id} onClick={() => tapPoint(id)}>
                {id}
              </Pill>
            ))}
          </PillRow>
        )}
        <Note tone={finished ? "good" : msg?.tone}>
          {finished ? b.done : msg?.text ?? `Step ${step + 1} of ${b.steps.length}: ${cur!.text}${cur?.kind === "line" ? (pending ? ` (now tap ${pending === cur.a ? cur.b : cur.a})` : "") : ""}`}
        </Note>
        {finished && (
          <div>
            <Pill onClick={() => reset(key)}>Draw it again</Pill>
          </div>
        )}
      </InfoBar>
    </>
  );
}
