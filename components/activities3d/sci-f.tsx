"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Atom as AtomIcon, Beaker, Bug, Lightbulb } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { Rod, ValueSlider } from "./games-c";
import { Box, Cyl } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round2, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

function Tabs<T extends string>({ tabs, tab, setTab, names }: { tabs: T[]; tab: T; setTab: (t: T) => void; names: Record<T, string> }) {
  if (tabs.length < 2) return null;
  return (
    <PillRow className="mb-2">
      {tabs.map((t) => (
        <Pill key={t} active={tab === t} onClick={() => setTab(t)}>
          {names[t]}
        </Pill>
      ))}
    </PillRow>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Outbreak lab: how a disease spreads, and how vaccines and hygiene stop it.
// ═════════════════════════════════════════════════════════════════════
const N_PEOPLE = 120;
type Stats = { s: number; i: number; r: number; v: number; peak: number; t: number; done: boolean };

export function DiseaseLab({ meta, onComplete }: SimProps<"disease">) {
  const goals = [
    { id: "outbreak", label: "Run an outbreak with nobody vaccinated" },
    { id: "hygiene", label: "Run it with masks and hand-washing" },
    { id: "herd", label: "Vaccinate enough people to stop the spread" },
  ];
  return (
    <SimShell meta={meta} icon={Bug} goals={goals} onComplete={onComplete}>
      {(mark) => <DiseaseView mark={mark} />}
    </SimShell>
  );
}

function DiseaseView({ mark }: { mark: (id: string) => void }) {
  const [vax, setVax] = useState(0);
  const [hygiene, setHygiene] = useState(false);
  const [run, setRun] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [curve, setCurve] = useState<number[]>([]);
  const cfg = useRef({ vax, hygiene });
  const start = () => {
    cfg.current = { vax, hygiene };
    setCurve([]);
    setStats(null);
    setRun((r) => r + 1);
  };
  const onStats = (s: Stats) => {
    setStats(s);
    setCurve((c) => [...c, s.i]);
    if (s.done) {
      const peakPct = (s.peak / N_PEOPLE) * 100;
      if (cfg.current.vax === 0 && !cfg.current.hygiene && peakPct >= 25) mark("outbreak");
      if (cfg.current.hygiene) mark("hygiene");
      if (cfg.current.vax >= 70 && peakPct < 15) mark("herd");
    }
  };
  return (
    <>
      <Scene camera={{ position: [0, 9, 7], fov: 45 }} target={[0, 0, 0]} bg="#F8FAFC">
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 8]} />
          <meshStandardMaterial color="#E2E8F0" />
        </mesh>
        <Town key={run} vax={cfg.current.vax} hygiene={cfg.current.hygiene} paused={run === 0} onStats={onStats} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Vaccinated" value={vax} min={0} max={90} step={10} onChange={setVax} format={(v) => `${v}%`} />
        <div className="flex flex-wrap items-center gap-2">
          <Pill active={hygiene} tone="green" onClick={() => setHygiene((h) => !h)}>
            {hygiene ? "✓ " : ""}Masks and hand-washing
          </Pill>
          <CheckButton onClick={start}>{run ? "Run again" : "Start the outbreak"}</CheckButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <svg viewBox="0 0 200 60" className="h-16 w-52 rounded-lg bg-white ring-1 ring-[#FFEDD5]" aria-hidden>
            <polyline points={curve.map((v, i) => `${(i / Math.max(1, 60)) * 200},${58 - (v / N_PEOPLE) * 56}`).join(" ")} fill="none" stroke="#EF4444" strokeWidth={2} />
          </svg>
          {stats && (
            <div className="flex flex-wrap gap-1.5">
              <Readout label="Healthy" value={stats.s} />
              <Readout label="Ill" value={stats.i} tone={stats.i > 0 ? "bad" : undefined} />
              <Readout label="Recovered" value={stats.r} />
              <Readout label="Vaccinated" value={stats.v} />
              <Readout label="Peak ill" value={`${Math.round((stats.peak / N_PEOPLE) * 100)}%`} />
            </div>
          )}
        </div>
        <Note>Red people are ill and can pass germs to blue people nearby. Vaccinated people (grey) cannot catch it, so the germ runs out of people to infect: herd immunity.</Note>
      </InfoBar>
    </>
  );
}

function Town({ vax, hygiene, paused, onStats }: { vax: number; hygiene: boolean; paused: boolean; onStats: (s: Stats) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const sim = useMemo(() => {
    const pos = new Float32Array(N_PEOPLE * 2);
    const vel = new Float32Array(N_PEOPLE * 2);
    const state = new Uint8Array(N_PEOPLE); // 0 S, 1 I, 2 R, 3 V
    const sick = new Float32Array(N_PEOPLE);
    for (let i = 0; i < N_PEOPLE; i++) {
      pos[i * 2] = (Math.random() - 0.5) * 11;
      pos[i * 2 + 1] = (Math.random() - 0.5) * 7;
      const a = Math.random() * Math.PI * 2;
      vel[i * 2] = Math.cos(a) * 1.2;
      vel[i * 2 + 1] = Math.sin(a) * 1.2;
      state[i] = Math.random() * 100 < vax ? 3 : 0;
    }
    // A few unvaccinated people start ill.
    let seeded = 0;
    for (let i = 0; i < N_PEOPLE && seeded < 3; i++)
      if (state[i] === 0) {
        state[i] = 1;
        seeded++;
      }
    return { pos, vel, state, sick, t: 0, peak: 3, lastReport: 0, done: false };
  }, [vax]);
  const color = useMemo(() => new THREE.Color(), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const report = useRef(onStats);
  report.current = onStats;
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = sim;
    const m = mesh.current;
    if (!m || s.done) return;
    s.t += dt;
    const p = hygiene ? 0.12 : 1.4;
    for (let i = 0; i < N_PEOPLE; i++) {
      let x = s.pos[i * 2]! + s.vel[i * 2]! * dt;
      let z = s.pos[i * 2 + 1]! + s.vel[i * 2 + 1]! * dt;
      if (Math.abs(x) > 5.6) {
        s.vel[i * 2] = -s.vel[i * 2]!;
        x = Math.sign(x) * 5.6;
      }
      if (Math.abs(z) > 3.6) {
        s.vel[i * 2 + 1] = -s.vel[i * 2 + 1]!;
        z = Math.sign(z) * 3.6;
      }
      s.pos[i * 2] = x;
      s.pos[i * 2 + 1] = z;
      if (s.state[i] === 1 && !paused) {
        s.sick[i] = s.sick[i]! + dt;
        if (s.sick[i]! > 5) s.state[i] = 2;
        for (let j = 0; j < N_PEOPLE; j++) {
          if (s.state[j] !== 0) continue;
          const dx = s.pos[j * 2]! - x;
          const dz = s.pos[j * 2 + 1]! - z;
          if (dx * dx + dz * dz < 0.36 && Math.random() < p * dt) s.state[j] = 1;
        }
      }
      o.position.set(x, 0.25, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, color.set(["#3B82F6", "#EF4444", "#22C55E", "#94A3B8"][s.state[i]!]!));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    let ill = 0;
    for (let i = 0; i < N_PEOPLE; i++) if (s.state[i] === 1) ill++;
    s.peak = Math.max(s.peak, ill);
    if (paused) return;
    if (s.t - s.lastReport > 0.5 || ill === 0) {
      s.lastReport = s.t;
      const count = (k: number) => s.state.reduce((n, v) => n + (v === k ? 1 : 0), 0);
      s.done = ill === 0 || s.t > 25;
      report.current({ s: count(0), i: ill, r: count(2), v: count(3), peak: s.peak, t: s.t, done: s.done });
    }
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, N_PEOPLE]} castShadow>
      <capsuleGeometry args={[0.13, 0.25, 4, 8]} />
      <meshStandardMaterial />
    </instancedMesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Circuit lab: conductors, series and parallel, Ohm's law; circuit game.
// ═════════════════════════════════════════════════════════════════════
const LOOP: V3[] = [
  [-2.6, 0.1, -1.3],
  [2.6, 0.1, -1.3],
  [2.6, 0.1, 1.3],
  [-2.6, 0.1, 1.3],
];
const MATERIALS_E = [
  { id: "copper", label: "Copper wire", conducts: true, color: "#C2703D" },
  { id: "iron", label: "Iron nail", conducts: true, color: "#6B7280" },
  { id: "foil", label: "Aluminium foil", conducts: true, color: "#D4D4D8" },
  { id: "graphite", label: "Pencil lead (graphite)", conducts: true, color: "#374151" },
  { id: "coin", label: "Steel coin", conducts: true, color: "#A8A29E" },
  { id: "plastic", label: "Plastic ruler", conducts: false, color: "#3B82F6" },
  { id: "rubber", label: "Rubber eraser", conducts: false, color: "#F472B6" },
  { id: "wood", label: "Wooden stick", conducts: false, color: "#A16207" },
  { id: "glass", label: "Glass rod", conducts: false, color: "#BAE6FD" },
  { id: "paper", label: "Paper", conducts: false, color: "#FEF9C3" },
] as const;

function Wires({ current }: { current: number }) {
  return (
    <group>
      {LOOP.map((a, i) => (
        <Rod key={i} a={a} b={LOOP[(i + 1) % 4]!} color="#B45309" r={0.035} />
      ))}
      <Electrons current={current} />
    </group>
  );
}

/** Dots that flow around the loop at a speed set by the current. */
function Electrons({ current }: { current: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  const perim = 2 * (5.2 + 2.6);
  useFrame((_, dt) => {
    t.current += dt * Math.min(3, current) * 0.6;
    ref.current?.children.forEach((c, i) => {
      c.visible = current > 0.01;
      let d = ((i / 16) * perim + t.current) % perim;
      const seg = [5.2, 2.6, 5.2, 2.6];
      let k = 0;
      while (d > seg[k]!) {
        d -= seg[k]!;
        k++;
      }
      const a = LOOP[k]!;
      const b = LOOP[(k + 1) % 4]!;
      const f = d / seg[k]!;
      c.position.set(a[0] + (b[0] - a[0]) * f, 0.18, a[2] + (b[2] - a[2]) * f);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshBasicMaterial color="#FACC15" />
        </mesh>
      ))}
    </group>
  );
}

function Battery({ pos, volts }: { pos: V3; volts: number }) {
  return (
    <group position={pos}>
      <Cyl rt={0.28} h={1.1} p={[0, 0.2, 0]} r={[0, 0, Math.PI / 2]} c="#1F2937" />
      <Cyl rt={0.29} h={0.35} p={[0.38, 0.2, 0]} r={[0, 0, Math.PI / 2]} c={C.orange} />
      <Label text={`${volts} V`} width={0.8} height={0.3} position={[0, 0.62, 0]} bg="#FFFFFF" fg={C.ink} billboard />
    </group>
  );
}

function Bulb({ pos, glow, present = true, onTap, label }: { pos: V3; glow: number; present?: boolean; onTap?: () => void; label?: string }) {
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onTap?.();
      }}
    >
      <Cyl rt={0.16} h={0.25} p={[0, 0.25, 0]} c="#9CA3AF" />
      {present && (
        <>
          <mesh position={[0, 0.6, 0]}>
            <sphereGeometry args={[0.3, 24, 18]} />
            <meshStandardMaterial color={glow > 0.02 ? "#FEF08A" : "#F1F5F9"} emissive="#FACC15" emissiveIntensity={glow * 2.2} transparent opacity={0.9} />
          </mesh>
          {glow > 0.02 && <pointLight position={[0, 0.7, 0]} intensity={glow * 6} distance={3} color="#FDE68A" />}
        </>
      )}
      {label && <Label text={label} width={1} height={0.3} position={[0, 1.15, 0]} bg="#FFFFFF" fg={C.ink} billboard />}
    </group>
  );
}

function Switch({ pos, closed, onToggle }: { pos: V3; closed: boolean; onToggle: () => void }) {
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      <Box s={[0.7, 0.1, 0.4]} p={[0, 0.05, 0]} c="#57534E" />
      <group position={[-0.25, 0.15, 0]} rotation={[0, 0, closed ? 0 : 0.6]}>
        <Box s={[0.55, 0.05, 0.08]} p={[0.27, 0, 0]} c="#D4D4D8" />
      </group>
      <Label text={closed ? "ON" : "OFF"} width={0.5} height={0.25} position={[0, 0.5, 0]} bg={closed ? C.green : C.red} fg="#FFFFFF" billboard />
    </group>
  );
}

export function CircuitEngine(props: SimProps<"circuit"> | GameProps<"circuit">) {
  if (props.config.mode === "sim") return <CircuitSim {...(props as SimProps<"circuit">)} />;
  return <CircuitGame {...(props as GameProps<"circuit">)} />;
}

function CircuitSim({ meta, config, onComplete }: SimProps<"circuit">) {
  const tabs = (config as Extract<SimConfig, { engine: "circuit"; mode: "sim" }>).tabs;
  const goals = [
    ...(tabs.includes("materials")
      ? [
          { id: "cond", label: "Find 3 conductors that light the bulb" },
          { id: "ins", label: "Find 3 insulators that don't" },
        ]
      : []),
    ...(tabs.includes("series")
      ? [
          { id: "series_off", label: "Series: remove one bulb and see what happens" },
          { id: "parallel_on", label: "Parallel: remove one bulb and see what happens" },
        ]
      : []),
    ...(tabs.includes("ohm")
      ? [
          { id: "i2", label: "Make a current of exactly 2 A" },
          { id: "double", label: "Double the voltage and watch the current double" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={Lightbulb} goals={goals} onComplete={onComplete}>
      {(mark) => <CircuitView tabs={tabs} mark={mark} />}
    </SimShell>
  );
}

function CircuitView({ tabs, mark }: { tabs: ("materials" | "series" | "ohm")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      <Tabs tabs={tabs} tab={tab} setTab={setTab} names={{ materials: "Conductors and insulators", series: "Series and parallel", ohm: "Ohm's law" }} />
      {tab === "materials" && <MaterialTester mark={mark} />}
      {tab === "series" && <SeriesParallel mark={mark} />}
      {tab === "ohm" && <OhmLab mark={mark} />}
    </>
  );
}

function Board({ children }: { children: ReactNode }) {
  return (
    <Scene camera={{ position: [0, 5.5, 5.5], fov: 45 }} target={[0, 0.3, 0]} bg="#F5F5F4">
      <Floor color="#E7E5E4" />
      <Box s={[6.4, 0.12, 3.6]} p={[0, 0.03, 0]} c="#D6D3D1" />
      {children}
    </Scene>
  );
}

function MaterialTester({ mark }: { mark: (id: string) => void }) {
  const [mat, setMat] = useState<(typeof MATERIALS_E)[number]["id"]>("copper");
  const [closed, setClosed] = useState(false);
  const found = useRef({ c: new Set<string>(), i: new Set<string>() });
  const m = MATERIALS_E.find((x) => x.id === mat)!;
  useEffect(() => {
    if (!closed) return;
    (m.conducts ? found.current.c : found.current.i).add(m.id);
    if (found.current.c.size >= 3) mark("cond");
    if (found.current.i.size >= 3) mark("ins");
  }, [closed, m, mark]);
  const on = closed && m.conducts;
  return (
    <>
      <Board>
        <Wires current={on ? 1 : 0} />
        <Battery pos={[-1.2, 0.1, -1.3]} volts={3} />
        <Switch pos={[-2.6, 0.1, 0]} closed={closed} onToggle={() => setClosed((c) => !c)} />
        <Bulb pos={[1.2, 0.1, -1.3]} glow={on ? 1 : 0} />
        <group position={[0.6, 0.1, 1.3]}>
          <Box s={[1.4, 0.12, 0.3]} p={[0, 0.12, 0]} c={m.color} />
          <Label text={m.label} width={1.9} height={0.3} position={[0, 0.6, 0]} bg="#FFFFFF" fg={C.ink} billboard />
        </group>
      </Board>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {MATERIALS_E.map((x) => (
            <Pill key={x.id} active={mat === x.id} onClick={() => setMat(x.id)}>
              {found.current.c.has(x.id) || found.current.i.has(x.id) ? "✓ " : ""}
              {x.label}
            </Pill>
          ))}
        </PillRow>
        <div className="flex flex-wrap items-center gap-2">
          <Pill active={closed} tone="green" onClick={() => setClosed((c) => !c)}>
            {closed ? "Switch ON" : "Switch OFF"}
          </Pill>
        </div>
        <Note tone={closed ? (m.conducts ? "good" : "bad") : undefined}>
          {closed ? (m.conducts ? `${m.label} is a conductor: electric current flows through it and the bulb glows.` : `${m.label} is an insulator: no current flows, so the bulb stays dark.`) : "Put a material in the gap, then turn the switch on."}
        </Note>
      </InfoBar>
    </>
  );
}

function SeriesParallel({ mark }: { mark: (id: string) => void }) {
  const [parallel, setParallel] = useState(false);
  const [has, setHas] = useState([true, true]);
  const [closed, setClosed] = useState(true);
  useEffect(() => {
    if (!closed || has[0] === has[1]) return;
    mark(parallel ? "parallel_on" : "series_off");
  }, [parallel, has, closed, mark]);
  const both = has[0] && has[1];
  const glow = (i: number) => {
    if (!closed || !has[i]) return 0;
    if (parallel) return 1;
    return both ? 0.35 : 0;
  };
  const current = !closed ? 0 : parallel ? (has[0] ? 1 : 0) + (has[1] ? 1 : 0) : both ? 0.5 : 0;
  const toggle = (i: number) => setHas((h) => h.map((x, k) => (k === i ? !x : x)));
  return (
    <>
      <Board>
        <Wires current={current} />
        <Battery pos={[-1.2, 0.1, -1.3]} volts={3} />
        <Switch pos={[-2.6, 0.1, 0]} closed={closed} onToggle={() => setClosed((c) => !c)} />
        {parallel ? (
          <>
            <Rod a={[1.2, 0.1, -1.3]} b={[1.2, 0.1, 1.3]} color="#B45309" r={0.035} />
            <Bulb pos={[2.6, 0.1, 0]} glow={glow(0)} present={has[0]} onTap={() => toggle(0)} label="Bulb 1" />
            <Bulb pos={[1.2, 0.1, 0]} glow={glow(1)} present={has[1]} onTap={() => toggle(1)} label="Bulb 2" />
          </>
        ) : (
          <>
            <Bulb pos={[1.0, 0.1, -1.3]} glow={glow(0)} present={has[0]} onTap={() => toggle(0)} label="Bulb 1" />
            <Bulb pos={[1.0, 0.1, 1.3]} glow={glow(1)} present={has[1]} onTap={() => toggle(1)} label="Bulb 2" />
          </>
        )}
      </Board>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          <Pill active={!parallel} onClick={() => setParallel(false)}>
            Series
          </Pill>
          <Pill active={parallel} onClick={() => setParallel(true)}>
            Parallel
          </Pill>
          <Pill tone="ink" onClick={() => toggle(0)}>
            {has[0] ? "Remove bulb 1" : "Put back bulb 1"}
          </Pill>
          <Pill tone="ink" onClick={() => toggle(1)}>
            {has[1] ? "Remove bulb 2" : "Put back bulb 2"}
          </Pill>
          <Pill active={closed} tone="green" onClick={() => setClosed((c) => !c)}>
            {closed ? "Switch ON" : "Switch OFF"}
          </Pill>
        </PillRow>
        <Note>
          {parallel
            ? "In parallel, each bulb has its own path to the battery: both glow brightly, and if one is removed the other keeps glowing. Our homes are wired in parallel."
            : "In series, there is only one path: the current passes through both bulbs, so they share the voltage and glow dimly. Remove one and the whole circuit breaks."}
        </Note>
      </InfoBar>
    </>
  );
}

function OhmLab({ mark }: { mark: (id: string) => void }) {
  const [v, setV] = useState(6);
  const [r, setR] = useState(6);
  const prev = useRef({ v, r });
  const i = v / r;
  useEffect(() => {
    if (Math.abs(i - 2) < 1e-9) mark("i2");
    if (prev.current.r === r && Math.abs(v - prev.current.v * 2) < 1e-9) mark("double");
    prev.current = { v, r };
  }, [v, r, i, mark]);
  return (
    <>
      <Board>
        <Wires current={i} />
        <Battery pos={[-1.2, 0.1, -1.3]} volts={v} />
        <group position={[1.2, 0.1, -1.3]}>
          <Box s={[0.9, 0.3, 0.3]} p={[0, 0.2, 0]} c="#E7D3B8" />
          {[-0.25, -0.05, 0.15].map((x, k) => (
            <Box key={k} s={[0.06, 0.32, 0.32]} p={[x, 0.2, 0]} c={[C.red, C.purple, C.ink][k]!} />
          ))}
          <Label text={`${r} Ω`} width={0.8} height={0.3} position={[0, 0.62, 0]} bg="#FFFFFF" fg={C.ink} billboard />
        </group>
        <group position={[0, 0.1, 1.3]}>
          <Cyl rt={0.45} h={0.2} p={[0, 0.15, 0]} c="#F8FAFC" />
          <Label text={`${round2(i)} A`} width={1} height={0.36} position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
          <Label text="Ammeter" width={1} height={0.28} position={[0, 0.7, 0]} bg="#FFFFFF" fg={C.ink} billboard />
        </group>
        <Bulb pos={[-2.6, 0.1, 0]} glow={Math.min(1, (v * i) / 24)} />
      </Board>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Voltage" value={v} min={1.5} max={12} step={1.5} onChange={setV} format={(x) => `${x} V`} />
        <ValueSlider label="Resistance" value={r} min={1} max={12} onChange={setR} format={(x) => `${x} Ω`} />
        <div className="flex flex-wrap gap-2">
          <Readout label="Current I = V ÷ R" value={`${v} ÷ ${r} = ${round2(i)} A`} />
          <Readout label="Power P = V × I" value={`${round2(v * i)} W`} />
        </div>
        <Note>Ohm&apos;s law: the current through a conductor is proportional to the voltage across it (V = I × R). More resistance means less current for the same voltage.</Note>
      </InfoBar>
    </>
  );
}

type CircRound = { prompt: string; kind: "setR" | "setV" | "combo" | "pickR"; V: number; R1: number; R2: number; target: number; why: string };
function makeCircuits(level: 1 | 2): CircRound[] {
  const make = (i: number): CircRound => {
    const kind = level === 1 ? (i % 2 ? "setV" : "setR") : (["setR", "setV", "combo", "pickR"] as const)[i % 4];
    if (kind === "setR") {
      const [V, I] = pickOne([[6, 2], [12, 3], [9, 3], [12, 4], [6, 1.5], [12, 2]] as [number, number][]);
      return { prompt: `A ${V} V battery. Set the resistance so a current of ${I} A flows.`, kind, V, R1: 0, R2: 0, target: V / I, why: `R = V ÷ I = ${V} ÷ ${I} = ${V / I} Ω.` };
    }
    if (kind === "setV") {
      const [R, I] = pickOne([[4, 1.5], [3, 2], [2, 3], [6, 1], [4, 2], [5, 2]] as [number, number][]);
      return { prompt: `A ${R} Ω resistor. Set the battery voltage so ${I} A flows.`, kind, V: 0, R1: R, R2: 0, target: R * I, why: `V = I × R = ${I} × ${R} = ${R * I} V.` };
    }
    if (kind === "combo") {
      const [a, b] = pickOne([[6, 3], [4, 4], [12, 6], [6, 12], [10, 10]] as [number, number][]);
      const par = Math.random() < 0.5;
      const target = par ? (a * b) / (a + b) : a + b;
      return { prompt: `Connect ${a} Ω and ${b} Ω resistors to make a total of ${target} Ω.`, kind, V: 6, R1: a, R2: b, target: par ? 1 : 0, why: par ? `In parallel, 1/R = 1/${a} + 1/${b}, so R = ${target} Ω.` : `In series, R = ${a} + ${b} = ${target} Ω.` };
    }
    const [a, b] = pickOne([[12, 6], [6, 3], [12, 4], [6, 6]] as [number, number][]);
    const total = (a * b) / (a + b);
    return { prompt: `A ${a} Ω resistor is in parallel with another. Pick the other one so the total is ${total} Ω.`, kind, V: 6, R1: a, R2: 0, target: b, why: `1/${total} − 1/${a} = 1/${b}, so the other resistor is ${b} Ω.` };
  };
  return Array.from({ length: 10 }, (_, i) => make(i));
}

function CircuitGame({ meta, config, onScore }: GameProps<"circuit">) {
  return (
    <Game3DShell meta={meta} icon={Lightbulb} onScore={onScore}>
      {(api) => <CircuitPlay api={api} level={(config as Extract<GameConfig, { engine: "circuit" }>).level} />}
    </Game3DShell>
  );
}

function CircuitPlay({ api, level }: { api: GameApi; level: 1 | 2 }) {
  const [rounds] = useState(() => makeCircuits(level));
  const r = rounds[api.round % 10]!;
  const [x, setX] = useState(1);
  const [par, setPar] = useState(false);
  const [shown, setShown] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setX(r.kind === "setV" ? 1.5 : 1);
    setPar(false);
    setShown(false);
  }, [r]);
  const V = r.kind === "setV" ? x : r.V;
  const Rtot = r.kind === "setR" ? x : r.kind === "setV" ? r.R1 : r.kind === "combo" ? (par ? (r.R1 * r.R2) / (r.R1 + r.R2) : r.R1 + r.R2) : (r.R1 * x) / (r.R1 + x);
  const I = V / Rtot;
  const check = () => {
    if (api.locked) return;
    setShown(true);
    const ok = r.kind === "combo" ? (par ? 1 : 0) === r.target : Math.abs(x - r.target) < 1e-9;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <Scene camera={{ position: [0, 5.5, 5.5], fov: 45 }} target={[0, 0.3, 0]} bg="#F5F5F4" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#E7E5E4" />
        <Box s={[6.4, 0.12, 3.6]} p={[0, 0.03, 0]} c="#D6D3D1" />
        <Wires current={shown ? I : 0.3} />
        <Battery pos={[-1.2, 0.1, -1.3]} volts={V} />
        <group position={[1.4, 0.1, -1.3]}>
          <Box s={[0.9, 0.3, 0.3]} p={[0, 0.2, 0]} c="#E7D3B8" />
          <Label text={`${r.kind === "setR" ? x : r.R1} Ω`} width={0.8} height={0.3} position={[0, 0.62, 0]} bg="#FFFFFF" fg={C.ink} billboard />
        </group>
        {(r.kind === "combo" || r.kind === "pickR") && (
          <group position={par || r.kind === "pickR" ? [1.4, 0.1, -0.4] : [2.6, 0.1, 0]} rotation={[0, par || r.kind === "pickR" ? 0 : Math.PI / 2, 0]}>
            <Box s={[0.9, 0.3, 0.3]} p={[0, 0.2, 0]} c="#E7D3B8" />
            <Label text={`${r.kind === "pickR" ? x : r.R2} Ω`} width={0.8} height={0.3} position={[0, 0.62, 0]} bg="#FFFFFF" fg={C.ink} billboard />
          </group>
        )}
        <group position={[0, 0.1, 1.3]}>
          <Cyl rt={0.45} h={0.2} p={[0, 0.15, 0]} c="#F8FAFC" />
          <Label text={shown ? `${round2(I)} A` : "? A"} width={1} height={0.36} position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
        </group>
        <Burst trigger={boom} position={[0, 1.5, 0]} />
      </Scene>
      <Controls>
        {r.kind === "setR" && <ValueSlider label="Resistance" value={x} min={1} max={12} step={0.5} onChange={setX} format={(v) => `${v} Ω`} />}
        {r.kind === "setV" && <ValueSlider label="Voltage" value={x} min={1.5} max={12} step={0.5} onChange={setX} format={(v) => `${v} V`} />}
        {r.kind === "pickR" && <ValueSlider label="Other resistor" value={x} min={1} max={12} onChange={setX} format={(v) => `${v} Ω`} />}
        {r.kind === "combo" && (
          <PillRow className="justify-center">
            <Pill active={!par} onClick={() => setPar(false)}>
              Series
            </Pill>
            <Pill active={par} onClick={() => setPar(true)}>
              Parallel
            </Pill>
          </PillRow>
        )}
        <div className="flex justify-center">
          <CheckButton onClick={check}>Switch on and check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Atom builder: protons, neutrons and electrons in shells.
// ═════════════════════════════════════════════════════════════════════
const ELEMENTS = ["", "H Hydrogen", "He Helium", "Li Lithium", "Be Beryllium", "B Boron", "C Carbon", "N Nitrogen", "O Oxygen", "F Fluorine", "Ne Neon", "Na Sodium", "Mg Magnesium", "Al Aluminium", "Si Silicon", "P Phosphorus", "S Sulphur", "Cl Chlorine", "Ar Argon", "K Potassium", "Ca Calcium"];
const ATOM_GOALS: { id: string; label: string; p: number; n: number; e: number }[] = [
  { id: "h", label: "Build a hydrogen atom (1 proton, 1 electron)", p: 1, n: 0, e: 1 },
  { id: "c12", label: "Build carbon-12 (6 protons, 6 neutrons)", p: 6, n: 6, e: 6 },
  { id: "c14", label: "Build its isotope carbon-14", p: 6, n: 8, e: 6 },
  { id: "na", label: "Build a sodium ion, Na⁺ (mass number 23)", p: 11, n: 12, e: 10 },
  { id: "o", label: "Build an oxygen atom (mass number 16)", p: 8, n: 8, e: 8 },
];
const shellsOf = (e: number) => {
  const caps = [2, 8, 8, 2];
  const out: number[] = [];
  let left = e;
  for (const c of caps) {
    if (left <= 0) break;
    out.push(Math.min(c, left));
    left -= c;
  }
  return out;
};

export function AtomBuilder({ meta, onComplete }: SimProps<"atom">) {
  return (
    <SimShell meta={meta} icon={AtomIcon} goals={ATOM_GOALS.map(({ id, label }) => ({ id, label }))} onComplete={onComplete}>
      {(mark) => <AtomView mark={mark} />}
    </SimShell>
  );
}

function AtomView({ mark }: { mark: (id: string) => void }) {
  const [p, setP] = useState(1);
  const [n, setN] = useState(0);
  const [e, setE] = useState(1);
  useEffect(() => {
    ATOM_GOALS.forEach((g) => g.p === p && g.n === n && g.e === e && mark(g.id));
  }, [p, n, e, mark]);
  const [sym, name] = (ELEMENTS[p] ?? "? Unknown").split(" ");
  const shells = shellsOf(e);
  const charge = p - e;
  const valence = shells[shells.length - 1] ?? 0;
  const valency = charge !== 0 ? Math.abs(charge) : valence <= 4 ? valence : 8 - valence;
  const step = (set: (f: (v: number) => number) => void, d: number, max: number) => set((v) => Math.max(0, Math.min(max, v + d)));
  return (
    <>
      <Scene camera={{ position: [0, 4.5, 6], fov: 45 }} target={[0, 0.6, 0]} bg="#0F172A" fog={false} controls={{ minDistance: 4, maxDistance: 12 }}>
        <ambientLight intensity={0.4} />
        <Nucleus p={p} n={n} />
        {shells.map((count, k) => (
          <Shell key={k} radius={1.1 + k * 0.75} count={count} speed={0.8 - k * 0.15} />
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="grid gap-1.5 sm:grid-cols-3">
          {(
            [
              ["Protons", p, setP, 20, C.red],
              ["Neutrons", n, setN, 24, "#94A3B8"],
              ["Electrons", e, setE, 20, C.sky],
            ] as const
          ).map(([label, val, set, max, color]) => (
            <div key={label} className="flex items-center justify-between gap-1 rounded-xl bg-white px-2 py-1 ring-1 ring-[#FFEDD5]">
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <span className="size-3 rounded-full" style={{ background: color }} />
                {label}
              </span>
              <span className="flex items-center gap-1">
                <Pill onClick={() => step(set, -1, max)} label={`Remove a ${label.slice(0, -1).toLowerCase()}`}>
                  −
                </Pill>
                <span className="w-6 text-center font-bold tabular-nums">{val}</span>
                <Pill onClick={() => step(set, 1, max)} label={`Add a ${label.slice(0, -1).toLowerCase()}`}>
                  +
                </Pill>
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Readout label="Element" value={p ? `${name} (${sym}${charge > 0 ? `${charge > 1 ? charge : ""}⁺` : charge < 0 ? `${-charge > 1 ? -charge : ""}⁻` : ""})` : "none"} />
          <Readout label="Atomic number Z" value={p} />
          <Readout label="Mass number A = p + n" value={p + n} />
          <Readout label="Electronic configuration" value={shells.join(", ") || "–"} />
          <Readout label="Valency" value={p ? valency : "–"} />
        </div>
        <Note>The number of protons decides the element. Atoms of the same element with different numbers of neutrons are isotopes. If electrons and protons don&apos;t match, it is an ion.</Note>
      </InfoBar>
    </>
  );
}

function Nucleus({ p, n }: { p: number; n: number }) {
  const parts = useMemo(() => {
    const total = p + n;
    const list: { pos: V3; proton: boolean }[] = [];
    const r = 0.13 * Math.cbrt(Math.max(1, total)) * 1.3;
    for (let i = 0; i < total; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, total));
      const th = Math.PI * (1 + Math.sqrt(5)) * i;
      const rr = total === 1 ? 0 : r * (0.55 + 0.45 * ((i * 7) % 5) / 4);
      list.push({ pos: [rr * Math.sin(phi) * Math.cos(th), 0.6 + rr * Math.cos(phi), rr * Math.sin(phi) * Math.sin(th)], proton: i % Math.max(1, Math.round(total / Math.max(1, p))) === 0 && list.filter((x) => x.proton).length < p });
    }
    // Make sure exactly p protons are marked.
    let protons = list.filter((x) => x.proton).length;
    for (const x of list) {
      if (protons >= p) break;
      if (!x.proton) {
        x.proton = true;
        protons++;
      }
    }
    return list;
  }, [p, n]);
  return (
    <group>
      {parts.map((x, i) => (
        <mesh key={i} position={x.pos}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshStandardMaterial color={x.proton ? "#EF4444" : "#94A3B8"} emissive={x.proton ? "#7F1D1D" : "#1E293B"} emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Shell({ radius, count, speed }: { radius: number; count: number; speed: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed;
  });
  return (
    <group position={[0, 0.6, 0]} rotation={[0.35, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.01, radius + 0.01, 96]} />
        <meshBasicMaterial color="#475569" side={THREE.DoubleSide} />
      </mesh>
      <group ref={ref}>
        {Array.from({ length: count }, (_, i) => (
          <mesh key={i} position={[Math.cos((i / count) * Math.PI * 2) * radius, 0, Math.sin((i / count) * Math.PI * 2) * radius]}>
            <sphereGeometry args={[0.08, 12, 10]} />
            <meshBasicMaterial color="#38BDF8" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Acid–base lab: indicators and neutralisation.
// ═════════════════════════════════════════════════════════════════════
const SOLUTIONS = [
  { id: "hcl", label: "Dilute hydrochloric acid", ph: 1 },
  { id: "lemon", label: "Lemon juice", ph: 2 },
  { id: "vinegar", label: "Vinegar", ph: 3 },
  { id: "milk", label: "Milk", ph: 6.5 },
  { id: "water", label: "Pure water", ph: 7 },
  { id: "soda", label: "Baking soda solution", ph: 8.5 },
  { id: "soap", label: "Soap solution", ph: 10 },
  { id: "lime", label: "Lime water", ph: 12 },
  { id: "naoh", label: "Sodium hydroxide", ph: 13 },
] as const;
const INDICATORS = ["Blue litmus", "Red litmus", "Phenolphthalein", "Turmeric", "Universal indicator"] as const;
type Ind = (typeof INDICATORS)[number];
function universalColor(ph: number) {
  const stops = ["#DC2626", "#EA580C", "#F59E0B", "#FACC15", "#A3E635", "#22C55E", "#16A34A", "#14B8A6", "#0EA5E9", "#2563EB", "#4F46E5", "#7C3AED", "#9333EA", "#86198F"];
  return stops[Math.max(0, Math.min(13, Math.round(ph) - 1))]!;
}
function indicatorResult(ind: Ind, ph: number): { color: string; text: string } {
  switch (ind) {
    case "Blue litmus":
      return ph < 7 ? { color: "#EF4444", text: "Blue litmus turns red: the solution is acidic." } : { color: "#3B82F6", text: "Blue litmus stays blue: not acidic." };
    case "Red litmus":
      return ph > 7 ? { color: "#3B82F6", text: "Red litmus turns blue: the solution is basic." } : { color: "#EF4444", text: "Red litmus stays red: not basic." };
    case "Phenolphthalein":
      return ph > 8.2 ? { color: "#EC4899", text: "Phenolphthalein turns pink: the solution is basic." } : { color: "#F8FAFC", text: "Phenolphthalein stays colourless: acidic or neutral." };
    case "Turmeric":
      return ph > 8 ? { color: "#B91C1C", text: "Turmeric turns reddish-brown: the solution is basic." } : { color: "#FACC15", text: "Turmeric stays yellow: acidic or neutral." };
    case "Universal indicator":
      return { color: universalColor(ph), text: `Universal indicator shows pH ${ph}: ${ph < 7 ? "acidic" : ph > 7 ? "basic" : "neutral"}.` };
  }
}

export function PhLab({ meta, onComplete }: SimProps<"ph">) {
  const goals = [
    { id: "acid", label: "Use blue litmus to find an acid" },
    { id: "base", label: "Use red litmus to find a base" },
    { id: "phth", label: "Turn phenolphthalein pink" },
    { id: "neutral", label: "Neutralise the acid to pH 7" },
  ];
  return (
    <SimShell meta={meta} icon={Beaker} goals={goals} onComplete={onComplete}>
      {(mark) => <PhView mark={mark} />}
    </SimShell>
  );
}

function PhView({ mark }: { mark: (id: string) => void }) {
  const [tab, setTab] = useState<"test" | "neutral">("test");
  const [sol, setSol] = useState<(typeof SOLUTIONS)[number]["id"]>("lemon");
  const [ind, setInd] = useState<Ind | null>(null);
  const [drops, setDrops] = useState(0);
  const s = SOLUTIONS.find((x) => x.id === sol)!;
  const res = ind ? indicatorResult(ind, s.ph) : null;
  useEffect(() => {
    if (!ind) return;
    if (ind === "Blue litmus" && s.ph < 7) mark("acid");
    if (ind === "Red litmus" && s.ph > 7) mark("base");
    if (ind === "Phenolphthalein" && s.ph > 8.2) mark("phth");
  }, [ind, s, mark]);
  // Titration curve: slow rise, a steep jump at 20 drops, then levels off.
  const ph = drops < 18 ? 1 + drops * 0.15 : drops <= 22 ? 3.7 + (drops - 18) * 1.65 : Math.min(13, 10.3 + (drops - 22) * 0.2);
  const phR = Math.round(ph * 10) / 10;
  useEffect(() => {
    if (tab === "neutral" && phR >= 6.5 && phR <= 7.5) mark("neutral");
  }, [tab, phR, mark]);
  return (
    <>
      <PillRow className="mb-2">
        <Pill active={tab === "test"} onClick={() => setTab("test")}>
          Testing with indicators
        </Pill>
        <Pill active={tab === "neutral"} onClick={() => setTab("neutral")}>
          Neutralisation
        </Pill>
      </PillRow>
      <Scene camera={{ position: [0, 2.2, 4.6], fov: 45 }} target={[0, 1, 0]} bg="#F8FAFC">
        <Floor color="#E2E8F0" />
        <Box s={[4, 0.2, 1.6]} p={[0, 0.1, 0]} c="#A8A29E" />
        {tab === "test" ? (
          <group position={[0, 0.2, 0]}>
            <mesh position={[0, 0.9, 0]}>
              <cylinderGeometry args={[0.32, 0.32, 1.8, 24, 1, true]} />
              <meshStandardMaterial color="#E0F2FE" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.3, 0.3, 1.1, 24]} />
              <meshStandardMaterial color={res?.color ?? "#E0F2FE"} transparent opacity={0.85} />
            </mesh>
            {ind && (ind === "Blue litmus" || ind === "Red litmus") && <Box s={[0.12, 1.4, 0.02]} p={[0.5, 0.9, 0]} c={res!.color} />}
            <Label text={s.label} width={2.2} height={0.32} position={[0, 2.1, 0]} bg="#FFFFFF" fg={C.ink} />
          </group>
        ) : (
          <group position={[0, 0.2, 0]}>
            <mesh position={[0, 0.7, 0]}>
              <cylinderGeometry args={[0.7, 0.6, 1.4, 32, 1, true]} />
              <meshStandardMaterial color="#E0F2FE" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.66, 0.6, 0.9, 32]} />
              <meshStandardMaterial color={universalColor(ph)} transparent opacity={0.85} />
            </mesh>
            <Cyl rt={0.08} rb={0.02} h={0.9} p={[0, 2, 0]} c="#CBD5E1" />
            <Label text="Sodium hydroxide (base)" width={2.4} height={0.3} position={[0, 2.65, 0]} bg="#FFFFFF" fg={C.ink} />
          </group>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        {tab === "test" ? (
          <>
            <PillRow>
              {SOLUTIONS.map((x) => (
                <Pill key={x.id} active={sol === x.id} onClick={() => setSol(x.id)}>
                  {x.label}
                </Pill>
              ))}
            </PillRow>
            <PillRow>
              {INDICATORS.map((i) => (
                <Pill key={i} active={ind === i} tone="sky" onClick={() => setInd(i)}>
                  {i}
                </Pill>
              ))}
            </PillRow>
            <Note tone={res ? "info" : undefined}>{res?.text ?? "Choose a solution, then add an indicator."}</Note>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Pill onClick={() => setDrops((d) => Math.min(40, d + 1))}>+1 drop of base</Pill>
              <Pill onClick={() => setDrops((d) => Math.min(40, d + 5))}>+5 drops</Pill>
              <Pill tone="ink" onClick={() => setDrops(0)}>
                Start again
              </Pill>
              <Readout label="Drops added" value={drops} />
              <Readout label="pH" value={phR} tone={phR >= 6.5 && phR <= 7.5 ? "good" : undefined} />
            </div>
            <Note>Acid + base → salt + water. Add base to the hydrochloric acid drop by drop: near the end a single drop changes the pH a lot, so go slowly to stop exactly at neutral (green, pH 7).</Note>
          </>
        )}
        <div className="flex h-5 overflow-hidden rounded-full">
          {Array.from({ length: 14 }, (_, i) => (
            <div key={i} className={cn("flex flex-1 items-center justify-center text-[10px] font-bold text-white", (tab === "neutral" ? Math.round(ph) : ind === "Universal indicator" ? Math.round(s.ph) : -1) === i + 1 && "ring-2 ring-inset ring-black")} style={{ background: universalColor(i + 1) }}>
              {i + 1}
            </div>
          ))}
        </div>
      </InfoBar>
    </>
  );
}
