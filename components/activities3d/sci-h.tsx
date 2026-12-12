"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Dna, Glasses, Zap } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { ValueSlider } from "./games-c";
import { Box, Cyl, Sph } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round1, round2, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;
type P2 = [number, number];
const G = 9.8;

function Ln({ a, b, color, w = 0.04, z = 0.02 }: { a: P2; b: P2; color: string; w?: number; z?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 1e-6) return null;
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]}>
      <boxGeometry args={[len, w, 0.02]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Energy ramp: potential and kinetic energy swap; friction turns it to heat.
// ═════════════════════════════════════════════════════════════════════
const K = 0.32; // track y = K x²

export function EnergyLab({ meta, onComplete }: SimProps<"energy">) {
  const goals = [
    { id: "release", label: "Release the ball from 2 m or higher" },
    { id: "bottom", label: "Watch kinetic energy peak at the bottom" },
    { id: "friction", label: "Turn on friction and watch the ball come to rest" },
  ];
  return (
    <SimShell meta={meta} icon={Zap} goals={goals} onComplete={onComplete}>
      {(mark) => <EnergyView mark={mark} />}
    </SimShell>
  );
}

type EState = { pe: number; ke: number; h: number; v: number };

function EnergyView({ mark }: { mark: (id: string) => void }) {
  const [h0, setH0] = useState(2);
  const [m, setM] = useState(1);
  const [friction, setFriction] = useState(false);
  const [run, setRun] = useState(0);
  const [st, setSt] = useState<EState>({ pe: 0, ke: 0, h: 0, v: 0 });
  const total = m * G * h0;
  const go = () => {
    setRun((r) => r + 1);
    if (h0 >= 2) mark("release");
  };
  const onState = (s: EState) => {
    setSt(s);
    if (s.ke > 0.97 * total && s.h < 0.05) mark("bottom");
  };
  const onRest = () => {
    if (friction) mark("friction");
  };
  const bar = (v: number, color: string) => <span className="block h-3 rounded-full" style={{ width: `${Math.max(1, Math.min(100, (v / Math.max(1, total)) * 100))}%`, background: color }} />;
  return (
    <>
      <Scene camera={{ position: [0, 2, 8.5], fov: 45 }} target={[0, 1.5, 0]} bg="#F0F9FF">
        <Floor color="#E0F2FE" />
        <Track />
        <RampBall key={`${run}-${h0}-${friction}`} h0={h0} running={run > 0} friction={friction} onState={onState} onRest={onRest} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Release height" value={h0} min={0.5} max={3} step={0.5} onChange={setH0} format={(v) => `${v} m`} />
        <ValueSlider label="Mass" value={m} min={1} max={5} onChange={setM} format={(v) => `${v} kg`} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={go}>Release the ball</CheckButton>
          <Pill active={friction} tone="ink" onClick={() => setFriction((f) => !f)}>
            {friction ? "Friction ON" : "Friction OFF"}
          </Pill>
        </div>
        <div className="grid gap-1.5 text-xs sm:grid-cols-[110px_1fr_80px]">
          <span className="font-bold">Potential (mgh)</span>
          <span className="rounded-full bg-[#F1F5F9]">{bar(st.pe * m, C.orange)}</span>
          <span className="tabular-nums">{round1(st.pe * m)} J</span>
          <span className="font-bold">Kinetic (½mv²)</span>
          <span className="rounded-full bg-[#F1F5F9]">{bar(st.ke * m, C.sky)}</span>
          <span className="tabular-nums">{round1(st.ke * m)} J</span>
          <span className="font-bold">Total</span>
          <span className="rounded-full bg-[#F1F5F9]">{bar((st.pe + st.ke) * m, C.green)}</span>
          <span className="tabular-nums">{round1((st.pe + st.ke) * m)} J</span>
        </div>
        <Note>Without friction the total energy stays the same: potential energy at the top turns into kinetic energy at the bottom and back. Friction turns some energy into heat each time, so the ball rises less and less.</Note>
      </InfoBar>
    </>
  );
}

function Track() {
  const pts = useMemo(() => Array.from({ length: 61 }, (_, i) => -3.2 + (i / 60) * 6.4).map((x) => [x, K * x * x] as P2), []);
  return (
    <group position={[0, 0.3, 0]}>
      {pts.slice(1).map((p, i) => (
        <Ln key={i} a={pts[i]!} b={p} color="#64748B" w={0.08} />
      ))}
      {[1, 2, 3].map((h) => (
        <group key={h}>
          <Ln a={[-3.4, h]} b={[-3.1, h]} color={C.ink} w={0.02} />
          <Label text={`${h} m`} width={0.6} height={0.28} position={[-3.75, h, 0]} bg="transparent" fg={C.ink} />
        </group>
      ))}
    </group>
  );
}

function RampBall({ h0, running, friction, onState, onRest }: { h0: number; running: boolean; friction: boolean; onState: (s: EState) => void; onRest: () => void }) {
  const ref = useRef<THREE.Mesh>(null);
  const s = useRef({ x: -Math.sqrt(h0 / K), dir: 1, E: h0, rested: false, t: 0 });
  const report = useRef(onState);
  report.current = onState;
  const rest = useRef(onRest);
  rest.current = onRest;
  useFrame((_, dtRaw) => {
    const st = s.current;
    const dt = Math.min(dtRaw, 0.03);
    if (running && !st.rested) {
      for (let k = 0; k < 4; k++) {
        const y = K * st.x * st.x;
        const v = Math.sqrt(Math.max(0, 2 * G * (st.E - y)));
        const slope = 2 * K * st.x;
        let nx = st.x + (st.dir * v * (dt / 4)) / Math.sqrt(1 + slope * slope);
        const xmax = Math.sqrt(st.E / K);
        if (Math.abs(nx) >= xmax || v < 0.05) {
          nx = Math.sign(nx || st.dir) * xmax * 0.999;
          st.dir = -Math.sign(nx);
          if (friction) st.E *= 0.82;
        }
        st.x = nx;
      }
      if (friction && st.E < 0.03) {
        st.rested = true;
        st.x = 0;
        rest.current();
      }
      st.t += dt;
    }
    const y = K * st.x * st.x;
    const ke = Math.max(0, st.E - y) * G;
    if (ref.current) ref.current.position.set(st.x, y + 0.3 + 0.18, 0);
    if (running) report.current({ pe: G * y, ke, h: y, v: Math.sqrt(2 * ke) });
  });
  return (
    <mesh ref={ref} position={[-Math.sqrt(h0 / K), K * (h0 / K) + 0.48, 0]} castShadow>
      <sphereGeometry args={[0.18, 24, 18]} />
      <meshStandardMaterial color={C.orange} />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Heredity: Mendel's pea plants and Punnett squares; breeding game.
// ═════════════════════════════════════════════════════════════════════
type Geno = "TT" | "Tt" | "tt";
const GENOS: Geno[] = ["TT", "Tt", "tt"];
/** The four children of a cross, one gene from each parent; the dominant T is written first. */
const cross = (a: Geno, b: Geno): Geno[] =>
  [a[0]! + b[0]!, a[0]! + b[1]!, a[1]! + b[0]!, a[1]! + b[1]!].map((g) => [...g].sort((x, y) => (x === "T" ? -1 : y === "T" ? 1 : 0)).join("") as Geno);
const tall = (g: Geno) => g !== "tt";

function PeaPlant({ g, position }: { g: Geno; position: V3 }) {
  const h = tall(g) ? 1.6 : 0.6;
  return (
    <group position={position}>
      <Cyl rt={0.28} rb={0.22} h={0.35} p={[0, 0.17, 0]} c="#C2410C" />
      <Cyl rt={0.035} h={h} p={[0, 0.35 + h / 2, 0]} c="#16A34A" />
      {Array.from({ length: tall(g) ? 4 : 2 }, (_, i) => (
        <group key={i} position={[0, 0.5 + i * 0.32, 0]} rotation={[0, i * 2.2, 0.6]}>
          <Sph rad={0.11} p={[0.14, 0, 0]} s={[1.6, 0.35, 0.9]} c="#22C55E" />
        </group>
      ))}
      <Sph rad={0.09} p={[0, 0.4 + h, 0]} c="#F0ABFC" />
      <Label text={g} width={0.5} height={0.28} position={[0, 0.05, 0.4]} rotation={[-1.1, 0, 0]} bg="#FFFFFF" fg={C.ink} />
    </group>
  );
}

function PunnettGrid({ a, b }: { a: Geno; b: Geno }) {
  const kids = cross(a, b);
  return (
    <div className="inline-grid grid-cols-3 overflow-hidden rounded-xl text-center text-sm ring-1 ring-[#E9D5FF]">
      <span className="bg-[#FAF5FF] p-1.5" />
      {[b[0], b[1]].map((x, i) => (
        <span key={i} className="bg-[#FAF5FF] p-1.5 font-bold">
          {x}
        </span>
      ))}
      {[a[0], a[1]].map((x, r) => (
        <span key={r} className="contents">
          <span className="bg-[#FAF5FF] p-1.5 font-bold">{x}</span>
          {[0, 1].map((c) => {
            const k = kids[r * 2 + c]!;
            return (
              <span key={c} className={cn("p-1.5 font-bold", tall(k) ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FEF3C7] text-[#92400E]")}>
                {k}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

export function Genetics(props: SimProps<"genetics"> | GameProps<"genetics">) {
  if (props.config.mode === "sim") return <GeneticsSim {...(props as SimProps<"genetics">)} />;
  return <GeneticsGame {...(props as GameProps<"genetics">)} />;
}

function GeneticsSim({ meta, onComplete }: SimProps<"genetics">) {
  const goals = [
    { id: "f1", label: "Cross a pure tall plant with a pure dwarf plant" },
    { id: "f2", label: "Cross two hybrid tall plants (Tt × Tt)" },
    { id: "test", label: "Do a test cross: hybrid tall × dwarf" },
  ];
  return (
    <SimShell meta={meta} icon={Dna} goals={goals} onComplete={onComplete}>
      {(mark) => <GeneticsLab mark={mark} />}
    </SimShell>
  );
}

function GeneticsLab({ mark }: { mark: (id: string) => void }) {
  const [a, setA] = useState<Geno>("TT");
  const [b, setB] = useState<Geno>("tt");
  const [bred, setBred] = useState(0);
  const kids = cross(a, b);
  const nTall = kids.filter(tall).length;
  const breed = () => {
    setBred((x) => x + 1);
    const pair = [a, b].sort().join("×");
    if (pair === "TT×tt") mark("f1");
    if (a === "Tt" && b === "Tt") mark("f2");
    if (pair === "Tt×tt") mark("test");
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 6.5], fov: 45 }} target={[0, 0.9, 0]} bg="#F0FDF4">
        <Floor color="#DCFCE7" />
        <PeaPlant g={a} position={[-2.6, 0, -1]} />
        <Label text="×" width={0.5} height={0.5} position={[-1.95, 1, -1]} bg="transparent" fg={C.ink} />
        <PeaPlant g={b} position={[-1.3, 0, -1]} />
        {bred > 0 && kids.map((k, i) => <PeaPlant key={`${bred}-${i}`} g={k} position={[0.6 + i * 0.9, 0, 0.6]} />)}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold">Parent 1:</span>
          {GENOS.map((g) => (
            <Pill key={`a${g}`} active={a === g} onClick={() => setA(g)}>
              {g}
            </Pill>
          ))}
          <span className="ml-2 text-xs font-bold">Parent 2:</span>
          {GENOS.map((g) => (
            <Pill key={`b${g}`} active={b === g} tone="green" onClick={() => setB(g)}>
              {g}
            </Pill>
          ))}
          <CheckButton onClick={breed}>Breed</CheckButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PunnettGrid a={a} b={b} />
          <div className="flex flex-col gap-1.5">
            <Readout label="Tall : dwarf" value={`${nTall} : ${4 - nTall}`} />
            <Readout label="Genotypes" value={["TT", "Tt", "tt"].map((g) => `${g} ${kids.filter((k) => k === g).length}`).join(", ")} />
          </div>
        </div>
        <Note>T (tall) is dominant over t (dwarf): a plant is dwarf only if it has two t genes. Each parent passes one gene to each child, so a Tt × Tt cross gives tall : dwarf = 3 : 1 (Mendel&apos;s monohybrid ratio).</Note>
      </InfoBar>
    </>
  );
}

type GenRound = { prompt: string; ok: (a: Geno, b: Geno) => boolean; why: string };
const GEN_ROUNDS: GenRound[] = [
  { prompt: "Breed parents whose children are tall : dwarf = 3 : 1", ok: (a, b) => a === "Tt" && b === "Tt", why: "Tt × Tt gives TT, Tt, Tt, tt: 3 tall to 1 dwarf." },
  { prompt: "Breed parents whose children are all dwarf", ok: (a, b) => a === "tt" && b === "tt", why: "Only tt × tt gives only dwarf plants." },
  { prompt: "Breed parents whose children are all tall hybrids (Tt)", ok: (a, b) => [a, b].sort().join() === "TT,tt", why: "TT × tt gives Tt every time." },
  { prompt: "Breed parents whose children are half tall, half dwarf", ok: (a, b) => [a, b].sort().join() === "Tt,tt", why: "Tt × tt gives Tt, Tt, tt, tt: a 1 : 1 ratio." },
  { prompt: "Breed parents whose children are all pure tall (TT)", ok: (a, b) => a === "TT" && b === "TT", why: "Only TT × TT gives only TT." },
  { prompt: "Breed a pure tall and a hybrid: what do you get? Make all tall, half of them pure", ok: (a, b) => [a, b].sort().join() === "TT,Tt", why: "TT × Tt gives TT, TT, Tt, Tt: all tall, half pure." },
];

function GeneticsGame({ meta, onScore }: GameProps<"genetics">) {
  return (
    <Game3DShell meta={meta} icon={Dna} onScore={onScore}>
      {(api) => <GenPlay api={api} />}
    </Game3DShell>
  );
}

function GenPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => Array.from({ length: 10 }, (_, i) => shuffled(GEN_ROUNDS)[i % GEN_ROUNDS.length]!));
  const r = order[api.round % 10]!;
  const [a, setA] = useState<Geno>("Tt");
  const [b, setB] = useState<Geno>("TT");
  const [shown, setShown] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setA(pickOne(GENOS));
    setB(pickOne(GENOS));
    setShown(false);
  }, [r, api.round]);
  const breed = () => {
    if (api.locked) return;
    setShown(true);
    const ok = r.ok(a, b);
    if (ok) setBoom((x) => x + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 6.5], fov: 45 }} target={[0, 0.9, 0]} bg="#F0FDF4" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#DCFCE7" />
        <PeaPlant g={a} position={[-2.6, 0, -1]} />
        <PeaPlant g={b} position={[-1.3, 0, -1]} />
        {shown && cross(a, b).map((k, i) => <PeaPlant key={i} g={k} position={[0.6 + i * 0.9, 0, 0.6]} />)}
        <Burst trigger={boom} position={[1.5, 1.8, 0]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          <span className="text-xs font-bold">Parent 1:</span>
          {GENOS.map((g) => (
            <Pill key={`a${g}`} active={a === g} onClick={() => !api.locked && setA(g)}>
              {g}
            </Pill>
          ))}
          <span className="ml-2 text-xs font-bold">Parent 2:</span>
          {GENOS.map((g) => (
            <Pill key={`b${g}`} active={b === g} tone="green" onClick={() => !api.locked && setB(g)}>
              {g}
            </Pill>
          ))}
        </PillRow>
        <div className="flex justify-center">
          <CheckButton onClick={breed}>Breed</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Optics: refraction through a glass slab, lens ray diagrams, and a
// "focus the projector" game.
// ═════════════════════════════════════════════════════════════════════
const MEDIA = { water: { label: "Water", n: 1.33 }, glass: { label: "Glass", n: 1.5 }, diamond: { label: "Diamond", n: 2.42 } } as const;
type MediumKey = keyof typeof MEDIA;

export function Optics(props: SimProps<"optics"> | GameProps<"optics">) {
  if (props.config.mode === "sim") return <OpticsSim {...(props as SimProps<"optics">)} />;
  return <OpticsGame {...(props as GameProps<"optics">)} />;
}

function OpticsSim({ meta, config, onComplete }: SimProps<"optics">) {
  const tabs = (config as Extract<SimConfig, { engine: "optics"; mode: "sim" }>).tabs;
  const goals = [
    ...(tabs.includes("refraction")
      ? [
          { id: "bend", label: "Shine light at an angle into glass and see it bend" },
          { id: "straight", label: "Find the angle at which light does not bend" },
          { id: "diamond", label: "Compare water, glass and diamond" },
        ]
      : []),
    ...(tabs.includes("lens")
      ? [
          { id: "real", label: "Make a real, inverted image with a convex lens" },
          { id: "virtual", label: "Make a virtual, magnified image (like a magnifying glass)" },
          { id: "concave", label: "See the image formed by a concave lens" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={Glasses} goals={goals} onComplete={onComplete}>
      {(mark) => <OpticsView tabs={tabs} mark={mark} />}
    </SimShell>
  );
}

function OpticsView({ tabs, mark }: { tabs: ("refraction" | "lens")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      {tabs.length > 1 && (
        <PillRow className="mb-2">
          <Pill active={tab === "refraction"} onClick={() => setTab("refraction")}>
            Refraction
          </Pill>
          <Pill active={tab === "lens"} onClick={() => setTab("lens")}>
            Lenses and images
          </Pill>
        </PillRow>
      )}
      {tab === "refraction" ? <RefractionLab mark={mark} /> : <LensLab mark={mark} />}
    </>
  );
}

function RefractionLab({ mark }: { mark: (id: string) => void }) {
  const [i, setI] = useState(40);
  const [med, setMed] = useState<MediumKey>("glass");
  const seen = useRef(new Set<MediumKey>());
  const n = MEDIA[med].n;
  const ri = (i * Math.PI) / 180;
  const rr = Math.asin(Math.sin(ri) / n);
  useEffect(() => {
    if (i > 0) mark("bend");
    if (i === 0) mark("straight");
    seen.current.add(med);
    if (seen.current.size === 3) mark("diamond");
  }, [i, med, mark]);
  const T = 1.6; // slab thickness
  const A: P2 = [-Math.tan(ri) * 2.2, 2.2 + T / 2];
  const B: P2 = [0, T / 2];
  const Cp: P2 = [Math.tan(rr) * T, -T / 2];
  const D: P2 = [Cp[0] + Math.tan(ri) * 2.2, -T / 2 - 2.2];
  return (
    <>
      <Scene camera={{ position: [0, 0, 8], fov: 50 }} target={[0, 0, 0]} bg="#0F172A" fog={false}>
        <mesh>
          <planeGeometry args={[8, T]} />
          <meshBasicMaterial color={med === "water" ? "#38BDF8" : med === "glass" ? "#A5F3FC" : "#E0E7FF"} transparent opacity={0.35} />
        </mesh>
        <Ln a={[0, 3.2]} b={[0, -0.4]} color="#64748B" w={0.02} />
        <Ln a={[Cp[0], 0.4]} b={[Cp[0], -3.2]} color="#64748B" w={0.02} />
        <Ln a={A} b={B} color="#FDE047" w={0.06} />
        <Ln a={B} b={Cp} color="#FDE047" w={0.06} />
        <Ln a={Cp} b={D} color="#FDE047" w={0.06} />
        <Label text={`i = ${i}°`} width={1.2} height={0.34} position={[-0.8, 1.6, 0.05]} bg="transparent" fg="#FFFFFF" />
        <Label text={`r = ${round1((rr * 180) / Math.PI)}°`} width={1.4} height={0.34} position={[0.9, 0, 0.05]} bg="transparent" fg="#FFFFFF" />
        <Label text={MEDIA[med].label} width={1.4} height={0.34} position={[-3, -0.5, 0.05]} bg="transparent" fg="#E0F2FE" />
        <Label text="Air" width={0.8} height={0.34} position={[-3, 1.4, 0.05]} bg="transparent" fg="#E0F2FE" />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Angle of incidence" value={i} min={0} max={75} step={5} onChange={setI} format={(v) => `${v}°`} />
        <PillRow>
          {(Object.keys(MEDIA) as MediumKey[]).map((k) => (
            <Pill key={k} active={med === k} onClick={() => setMed(k)}>
              {MEDIA[k].label} (n = {MEDIA[k].n})
            </Pill>
          ))}
        </PillRow>
        <Note>
          Light slows down in a denser medium and bends towards the normal (Snell&apos;s law: sin i ÷ sin r = n). It bends away again on leaving, so the ray comes out parallel to where it went in, but shifted sideways. At 0° it goes straight through.
        </Note>
      </InfoBar>
    </>
  );
}

function LensLab({ mark }: { mark: (id: string) => void }) {
  const [u, setU] = useState(-6);
  const [convex, setConvex] = useState(true);
  const f = convex ? 2 : -2;
  const v = 1 / (1 / f + 1 / u);
  const mag = v / u;
  const real = v > 0;
  useEffect(() => {
    if (convex && real) mark("real");
    if (convex && !real && Math.abs(mag) > 1) mark("virtual");
    if (!convex) mark("concave");
  }, [convex, real, mag, mark]);
  const H = 0.9;
  const imgH = H * mag;
  const scale = 0.55;
  const X = (x: number) => x * scale;
  const objTop: P2 = [X(u), H];
  // Ray 1: parallel to axis, then through (or away from) the focus.
  const r1a: P2 = [0, H];
  const r1end: P2 = convex ? [X(Math.min(12, Math.max(-12, real ? v : 12))), real ? imgH : H - (H / f) * 12] : [X(12), H + (H / -f) * 12];
  // Ray 2: straight through the optical centre.
  const slope2 = H / X(u);
  const r2end: P2 = [X(12), slope2 * X(12)];
  const r2start: P2 = [X(u), H];
  return (
    <>
      <Scene camera={{ position: [0, 0, 8.5], fov: 50 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        <Ln a={[-4.6, 0]} b={[4.6, 0]} color="#94A3B8" w={0.02} />
        {[f, -f, 2 * f, -2 * f].map((x, k) => (
          <group key={k} position={[X(x), 0, 0.03]}>
            <mesh>
              <circleGeometry args={[0.05, 12]} />
              <meshBasicMaterial color={C.ink} />
            </mesh>
            <Label text={k < 2 ? "F" : "2F"} width={0.5} height={0.28} position={[0, -0.25, 0]} bg="transparent" fg={C.ink} />
          </group>
        ))}
        <mesh scale={[convex ? 0.18 : 0.12, 1.5, 1]}>
          <circleGeometry args={[1, 40]} />
          <meshBasicMaterial color="#BAE6FD" transparent opacity={0.6} />
        </mesh>
        {!convex && (
          <>
            <Ln a={[-0.15, 1.5]} b={[0.15, 1.5]} color="#0284C7" w={0.04} />
            <Ln a={[-0.15, -1.5]} b={[0.15, -1.5]} color="#0284C7" w={0.04} />
          </>
        )}
        <Ln a={[X(u), 0]} b={objTop} color={C.green} w={0.08} />
        <Ln a={objTop} b={r1a} color="#F59E0B" w={0.03} />
        <Ln a={r1a} b={r1end} color="#F59E0B" w={0.03} />
        <Ln a={r2start} b={r2end} color="#EF4444" w={0.03} />
        {Math.abs(X(v)) < 4.6 && Math.abs(imgH) < 2.6 && <Ln a={[X(v), 0]} b={[X(v), imgH]} color={real ? C.orange : "#A78BFA"} w={0.08} />}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Object distance u" value={u} min={-8} max={-1} step={0.5} onChange={setU} format={(x) => `${x * 5} cm`} />
        <PillRow>
          <Pill active={convex} onClick={() => setConvex(true)}>
            Convex lens (f = +10 cm)
          </Pill>
          <Pill active={!convex} onClick={() => setConvex(false)}>
            Concave lens (f = −10 cm)
          </Pill>
        </PillRow>
        <div className="flex flex-wrap gap-2">
          <Readout label="Image distance v" value={Number.isFinite(v) ? `${round1(v * 5)} cm` : "at infinity"} />
          <Readout label="Magnification m = v/u" value={Number.isFinite(mag) ? round2(mag) : "∞"} />
          <Readout label="Image" value={!Number.isFinite(v) ? "at infinity" : real ? "real, inverted" : `virtual, upright, ${Math.abs(mag) > 1 ? "magnified" : "diminished"}`} />
        </div>
        <Note>Lens formula: 1/v − 1/u = 1/f. A convex lens makes a real, inverted image when the object is beyond F, and a virtual, magnified image when it is inside F. A concave lens always makes a virtual, upright, diminished image.</Note>
      </InfoBar>
    </>
  );
}

type FocusRound = { f: number; u: number; v: number };
const FOCUS: FocusRound[] = [
  { f: 10, u: 15, v: 30 },
  { f: 10, u: 20, v: 20 },
  { f: 10, u: 30, v: 15 },
  { f: 15, u: 30, v: 30 },
  { f: 15, u: 20, v: 60 },
  { f: 20, u: 30, v: 60 },
  { f: 20, u: 40, v: 40 },
  { f: 20, u: 60, v: 30 },
  { f: 12, u: 18, v: 36 },
  { f: 12, u: 24, v: 24 },
];

function OpticsGame({ meta, onScore }: GameProps<"optics">) {
  return (
    <Game3DShell meta={meta} icon={Glasses} onScore={onScore}>
      {(api) => <FocusPlay api={api} />}
    </Game3DShell>
  );
}

function FocusPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(() => shuffled(FOCUS));
  const r = rounds[api.round % rounds.length]!;
  const [v, setV] = useState(10);
  const [boom, setBoom] = useState(0);
  useEffect(() => setV(10), [r]);
  const err = Math.abs(v - r.v);
  const blur = Math.min(1, err / 15);
  const S = 0.06;
  const check = () => {
    if (api.locked) return;
    const ok = err === 0;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, `1/v = 1/f + 1/u = 1/${r.f} − 1/${r.u}, so v = ${r.v} cm.`);
  };
  const m = -r.v / r.u;
  return (
    <>
      <Scene camera={{ position: [0, 1.9, 6], fov: 45 }} target={[0, 1, 0]} bg="#334155" overlay={<PromptCard text={`Lens f = ${r.f} cm. The candle is ${r.u} cm away. Slide the screen until the image is sharp.`} />}>
        <Floor color="#475569" />
        <ambientLight intensity={0.6} />
        <Box s={[8.5, 0.1, 0.5]} p={[0, 0.5, 0]} c="#94A3B8" />
        <Label text="Lens" width={0.8} height={0.28} position={[0, 0.25, 0.55]} bg="#FFFFFF" fg={C.ink} />
        <group position={[-r.u * S, 0.55, 0]}>
          <Cyl rt={0.08} h={0.5} p={[0, 0.25, 0]} c="#FFFBEB" />
          <mesh position={[0, 0.62, 0]}>
            <coneGeometry args={[0.06, 0.2, 12]} />
            <meshBasicMaterial color="#FB923C" />
          </mesh>
          <pointLight position={[0, 0.7, 0]} intensity={2} distance={3} color="#FDBA74" />
        </group>
        <mesh position={[0, 1.1, 0]} scale={[0.12, 0.6, 0.6]}>
          <sphereGeometry args={[1, 24, 18]} />
          <meshStandardMaterial color="#BAE6FD" transparent opacity={0.55} />
        </mesh>
        <group position={[v * S, 1.1, 0]}>
          <Box s={[0.05, 1.4, 1.2]} c="#F8FAFC" />
          <Label text="Screen" width={1} height={0.28} position={[0, 0.95, 0]} bg="#FFFFFF" fg={C.ink} />
          {/* Image of the flame: inverted, sharp only when in focus. */}
          <group position={[-0.04, 0, 0]} scale={[1, Math.max(0.2, Math.min(2, Math.abs(m))), 1]}>
            <mesh position={[0, -0.22, 0]} rotation={[0, -Math.PI / 2, Math.PI]}>
              <coneGeometry args={[0.05 + blur * 0.25, 0.16 + blur * 0.2, 12]} />
              <meshBasicMaterial color="#FB923C" transparent opacity={1 - blur * 0.8} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[0.02, 0.4, 0.06 + blur * 0.3]} />
              <meshBasicMaterial color="#FEF3C7" transparent opacity={1 - blur * 0.85} />
            </mesh>
          </group>
        </group>
        <Burst trigger={boom} position={[v * S, 1.8, 0]} />
      </Scene>
      <Controls>
        <ValueSlider label="Screen distance v" value={v} min={5} max={70} onChange={setV} format={(x) => `${x} cm`} />
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check the focus</CheckButton>
        </div>
      </Controls>
    </>
  );
}
