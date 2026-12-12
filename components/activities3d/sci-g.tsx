"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AudioLines, FlaskRound, Network, Trees } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type GameConfig, type OrgName, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Box, Cyl, Sph } from "./models";
import { Organism, orgLabel } from "./organisms";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round2, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = {
  meta: ActivityMeta;
  config: Extract<GameConfig, { engine: E }>;
  onScore: ActivityProps["onScore"];
};
type SimProps<E extends SimConfig["engine"]> = {
  meta: ActivityMeta;
  config: Extract<SimConfig, { engine: E }>;
} & ActivityProps;

// ═════════════════════════════════════════════════════════════════════
// Equation balancer: coefficients keep every atom on both sides equal.
// ═════════════════════════════════════════════════════════════════════
type Species = { f: string; atoms: Record<string, number> };
type Eq = { left: Species[]; right: Species[]; answer: number[]; name: string };
const EQS: Eq[] = [
  {
    name: "Formation of water",
    left: [
      { f: "H₂", atoms: { H: 2 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    right: [{ f: "H₂O", atoms: { H: 2, O: 1 } }],
    answer: [2, 1, 2],
  },
  {
    name: "Making ammonia",
    left: [
      { f: "N₂", atoms: { N: 2 } },
      { f: "H₂", atoms: { H: 2 } },
    ],
    right: [{ f: "NH₃", atoms: { N: 1, H: 3 } }],
    answer: [1, 3, 2],
  },
  {
    name: "Burning methane",
    left: [
      { f: "CH₄", atoms: { C: 1, H: 4 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    right: [
      { f: "CO₂", atoms: { C: 1, O: 2 } },
      { f: "H₂O", atoms: { H: 2, O: 1 } },
    ],
    answer: [1, 2, 1, 2],
  },
  {
    name: "Burning magnesium",
    left: [
      { f: "Mg", atoms: { Mg: 1 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    right: [{ f: "MgO", atoms: { Mg: 1, O: 1 } }],
    answer: [2, 1, 2],
  },
  {
    name: "Making common salt",
    left: [
      { f: "Na", atoms: { Na: 1 } },
      { f: "Cl₂", atoms: { Cl: 2 } },
    ],
    right: [{ f: "NaCl", atoms: { Na: 1, Cl: 1 } }],
    answer: [2, 1, 2],
  },
  {
    name: "Zinc and acid",
    left: [
      { f: "Zn", atoms: { Zn: 1 } },
      { f: "HCl", atoms: { H: 1, Cl: 1 } },
    ],
    right: [
      { f: "ZnCl₂", atoms: { Zn: 1, Cl: 2 } },
      { f: "H₂", atoms: { H: 2 } },
    ],
    answer: [1, 2, 1, 1],
  },
  {
    name: "Aluminium oxide",
    left: [
      { f: "Al", atoms: { Al: 1 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    right: [{ f: "Al₂O₃", atoms: { Al: 2, O: 3 } }],
    answer: [4, 3, 2],
  },
  {
    name: "Decomposing hydrogen peroxide",
    left: [{ f: "H₂O₂", atoms: { H: 2, O: 2 } }],
    right: [
      { f: "H₂O", atoms: { H: 2, O: 1 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    answer: [2, 2, 1],
  },
  {
    name: "Heating limestone",
    left: [{ f: "CaCO₃", atoms: { Ca: 1, C: 1, O: 3 } }],
    right: [
      { f: "CaO", atoms: { Ca: 1, O: 1 } },
      { f: "CO₂", atoms: { C: 1, O: 2 } },
    ],
    answer: [1, 1, 1],
  },
  {
    name: "Burning propane",
    left: [
      { f: "C₃H₈", atoms: { C: 3, H: 8 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    right: [
      { f: "CO₂", atoms: { C: 1, O: 2 } },
      { f: "H₂O", atoms: { H: 2, O: 1 } },
    ],
    answer: [1, 5, 3, 4],
  },
  {
    name: "Heating potassium chlorate",
    left: [{ f: "KClO₃", atoms: { K: 1, Cl: 1, O: 3 } }],
    right: [
      { f: "KCl", atoms: { K: 1, Cl: 1 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    answer: [2, 2, 3],
  },
  {
    name: "Rusting of iron",
    left: [
      { f: "Fe", atoms: { Fe: 1 } },
      { f: "O₂", atoms: { O: 2 } },
    ],
    right: [{ f: "Fe₂O₃", atoms: { Fe: 2, O: 3 } }],
    answer: [4, 3, 2],
  },
];
/** Class 10: metallurgy and carbon compounds. */
const METAL_EQS: Eq[] = [
  { name: "Roasting zinc blende", left: [{ f: "ZnS", atoms: { Zn: 1, S: 1 } }, { f: "O₂", atoms: { O: 2 } }], right: [{ f: "ZnO", atoms: { Zn: 1, O: 1 } }, { f: "SO₂", atoms: { S: 1, O: 2 } }], answer: [2, 3, 2, 2] },
  { name: "Reducing zinc oxide with carbon", left: [{ f: "ZnO", atoms: { Zn: 1, O: 1 } }, { f: "C", atoms: { C: 1 } }], right: [{ f: "Zn", atoms: { Zn: 1 } }, { f: "CO", atoms: { C: 1, O: 1 } }], answer: [1, 1, 1, 1] },
  { name: "Iron in the blast furnace", left: [{ f: "Fe₂O₃", atoms: { Fe: 2, O: 3 } }, { f: "CO", atoms: { C: 1, O: 1 } }], right: [{ f: "Fe", atoms: { Fe: 1 } }, { f: "CO₂", atoms: { C: 1, O: 2 } }], answer: [1, 3, 2, 3] },
  { name: "The thermite reaction", left: [{ f: "Fe₂O₃", atoms: { Fe: 2, O: 3 } }, { f: "Al", atoms: { Al: 1 } }], right: [{ f: "Fe", atoms: { Fe: 1 } }, { f: "Al₂O₃", atoms: { Al: 2, O: 3 } }], answer: [1, 2, 2, 1] },
  { name: "Electrolysis of alumina", left: [{ f: "Al₂O₃", atoms: { Al: 2, O: 3 } }], right: [{ f: "Al", atoms: { Al: 1 } }, { f: "O₂", atoms: { O: 2 } }], answer: [2, 4, 3] },
  { name: "Concentrating bauxite", left: [{ f: "Al₂O₃", atoms: { Al: 2, O: 3 } }, { f: "NaOH", atoms: { Na: 1, O: 1, H: 1 } }], right: [{ f: "NaAlO₂", atoms: { Na: 1, Al: 1, O: 2 } }, { f: "H₂O", atoms: { H: 2, O: 1 } }], answer: [1, 2, 2, 1] },
  { name: "Roasting copper glance", left: [{ f: "Cu₂S", atoms: { Cu: 2, S: 1 } }, { f: "O₂", atoms: { O: 2 } }], right: [{ f: "Cu₂O", atoms: { Cu: 2, O: 1 } }, { f: "SO₂", atoms: { S: 1, O: 2 } }], answer: [2, 3, 2, 2] },
  { name: "Burning methane", left: [{ f: "CH₄", atoms: { C: 1, H: 4 } }, { f: "O₂", atoms: { O: 2 } }], right: [{ f: "CO₂", atoms: { C: 1, O: 2 } }, { f: "H₂O", atoms: { H: 2, O: 1 } }], answer: [1, 2, 1, 2] },
  { name: "Burning ethanol", left: [{ f: "C₂H₅OH", atoms: { C: 2, H: 6, O: 1 } }, { f: "O₂", atoms: { O: 2 } }], right: [{ f: "CO₂", atoms: { C: 1, O: 2 } }, { f: "H₂O", atoms: { H: 2, O: 1 } }], answer: [1, 3, 2, 3] },
  { name: "Hydrogenation of ethene", left: [{ f: "C₂H₄", atoms: { C: 2, H: 4 } }, { f: "H₂", atoms: { H: 2 } }], right: [{ f: "C₂H₆", atoms: { C: 2, H: 6 } }], answer: [1, 1, 1] },
  { name: "Substitution: methane and chlorine", left: [{ f: "CH₄", atoms: { C: 1, H: 4 } }, { f: "Cl₂", atoms: { Cl: 2 } }], right: [{ f: "CH₃Cl", atoms: { C: 1, H: 3, Cl: 1 } }, { f: "HCl", atoms: { H: 1, Cl: 1 } }], answer: [1, 1, 1, 1] },
  { name: "Ethanol and sodium", left: [{ f: "C₂H₅OH", atoms: { C: 2, H: 6, O: 1 } }, { f: "Na", atoms: { Na: 1 } }], right: [{ f: "C₂H₅ONa", atoms: { C: 2, H: 5, O: 1, Na: 1 } }, { f: "H₂", atoms: { H: 2 } }], answer: [2, 2, 2, 1] },
];
const ATOM_COLOR: Record<string, string> = {
  S: "#FACC15",
  Cu: "#B45309",
  H: "#F8FAFC",
  O: "#EF4444",
  N: "#3B82F6",
  C: "#374151",
  Mg: "#CBD5E1",
  Na: "#A855F7",
  Cl: "#22C55E",
  Zn: "#64748B",
  Al: "#E5E7EB",
  Fe: "#92400E",
  Ca: "#FDE68A",
  K: "#7C3AED",
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

function tally(side: Species[], coef: number[]) {
  const t: Record<string, number> = {};
  side.forEach((s, i) => Object.entries(s.atoms).forEach(([el, n]) => (t[el] = (t[el] ?? 0) + n * coef[i]!)));
  return t;
}

export function ReactionBalancer({ meta, config, onScore }: GameProps<"reaction">) {
  return (
    <Game3DShell meta={meta} icon={FlaskRound} onScore={onScore}>
      {(api) => <ReactionPlay api={api} eqs={config.set === "metals" ? METAL_EQS : EQS} />}
    </Game3DShell>
  );
}

function ReactionPlay({ api, eqs }: { api: GameApi; eqs: Eq[] }) {
  const [order] = useState(() => shuffled(eqs).slice(0, 10));
  const eq = order[api.round % order.length]!;
  const all = [...eq.left, ...eq.right];
  const [coef, setCoef] = useState<number[]>(() => all.map(() => 1));
  const [boom, setBoom] = useState(0);
  useEffect(() => setCoef([...eq.left, ...eq.right].map(() => 1)), [eq]);
  const L = tally(eq.left, coef.slice(0, eq.left.length));
  const R = tally(eq.right, coef.slice(eq.left.length));
  const els = [...new Set([...Object.keys(L), ...Object.keys(R)])];
  const balanced = els.every((e) => L[e] === R[e]);
  const tilt = Math.max(-0.25, Math.min(0.25, (Object.values(R).reduce((a, b) => a + b, 0) - Object.values(L).reduce((a, b) => a + b, 0)) * 0.03));
  const check = () => {
    if (api.locked) return;
    const smallest = coef.reduce((a, b) => gcd(a, b)) === 1;
    const ok = balanced && smallest;
    if (ok) setBoom((b) => b + 1);
    api.answer(
      ok,
      `${eq.left.map((s, i) => `${eq.answer[i]! > 1 ? eq.answer[i] : ""}${s.f}`).join(" + ")} → ${eq.right.map((s, i) => `${eq.answer[eq.left.length + i]! > 1 ? eq.answer[eq.left.length + i] : ""}${s.f}`).join(" + ")}`,
    );
  };
  const eqText = (side: Species[], off: number) => side.map((s, i) => `${coef[off + i]! > 1 ? coef[off + i] : ""}${s.f}`).join(" + ");
  return (
    <>
      <Scene
        camera={{ position: [0, 3, 7], fov: 45 }}
        target={[0, 1.4, 0]}
        bg="#FAF5FF"
        overlay={<PromptCard text={`Balance: ${eqText(eq.left, 0)} → ${eqText(eq.right, eq.left.length)}`} />}
      >
        <Floor color="#F3E8FF" />
        <Cyl rt={0.12} h={2} p={[0, 1, 0]} c="#78716C" />
        <group position={[0, 2, 0]} rotation={[0, 0, tilt]}>
          <Box s={[5.4, 0.12, 0.25]} c="#A16207" />
          <AtomPile counts={L} position={[-2.2, 0.1, 0]} />
          <AtomPile counts={R} position={[2.2, 0.1, 0]} />
        </group>
        <Burst trigger={boom} position={[0, 2.5, 0]} />
      </Scene>
      <Controls>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {all.map((s, i) => (
            <span key={i} className="flex items-center gap-1 rounded-xl bg-white px-2 py-1 ring-1 ring-[#E9D5FF]">
              {i === eq.left.length && <span className="mr-1 font-bold">→</span>}
              <Pill onClick={() => setCoef((c) => c.map((x, k) => (k === i ? Math.max(1, x - 1) : x)))} label={`Fewer ${s.f}`}>
                −
              </Pill>
              <span className="min-w-14 text-center font-bold">
                {coef[i]} {s.f}
              </span>
              <Pill onClick={() => setCoef((c) => c.map((x, k) => (k === i ? Math.min(9, x + 1) : x)))} label={`More ${s.f}`}>
                +
              </Pill>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {els.map((e) => (
            <Readout key={e} label={e} value={`${L[e] ?? 0} | ${R[e] ?? 0}`} tone={L[e] === R[e] ? "good" : "bad"} />
          ))}
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

function AtomPile({ counts, position }: { counts: Record<string, number>; position: V3 }) {
  const atoms = Object.entries(counts).flatMap(([el, n]) => Array.from({ length: Math.min(n, 24) }, () => el));
  return (
    <group position={position}>
      <Cyl rt={0.9} h={0.06} c="#D6D3D1" />
      {atoms.map((el, i) => (
        <mesh key={i} position={[((i % 5) - 2) * 0.32, 0.18 + Math.floor(i / 10) * 0.3, (Math.floor(i / 5) % 2) * 0.3 - 0.15]}>
          <sphereGeometry args={[0.15, 14, 10]} />
          <meshStandardMaterial color={ATOM_COLOR[el] ?? "#888"} />
        </mesh>
      ))}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Ecosystem: a grass–deer–tiger food chain and the energy pyramid;
// plus a food-chain building game.
// ═════════════════════════════════════════════════════════════════════
type Pop = { g: number; d: number; t: number };
function stepPop({ g, d, t }: Pop, dt: number): Pop {
  const dg = 0.8 * g * (1 - g / 1000) - 0.008 * g * d;
  const dd = 0.000667 * g * d - 0.1 * d - 0.05 * d * t;
  const dT = 0.005 * d * t - 0.2 * t;
  return {
    g: Math.max(5, g + dg * dt),
    d: Math.max(0, d + dd * dt),
    t: Math.max(0, t + dT * dt),
  };
}

export function Ecosystem(props: SimProps<"ecosystem"> | GameProps<"ecosystem">) {
  if (props.config.mode === "sim") return <EcoSim {...(props as SimProps<"ecosystem">)} />;
  return <FoodChainGame {...(props as GameProps<"ecosystem">)} />;
}

function EcoSim({ meta, onComplete }: SimProps<"ecosystem">) {
  const goals = [
    { id: "stable", label: "Watch the food chain settle into balance" },
    { id: "hunt", label: "Remove the tigers: what happens to deer and grass?" },
    { id: "pyramid", label: "Explore the pyramid of energy" },
  ];
  return (
    <SimShell meta={meta} icon={Trees} goals={goals} onComplete={onComplete}>
      {(mark) => <EcoView mark={mark} />}
    </SimShell>
  );
}

function EcoView({ mark }: { mark: (id: string) => void }) {
  const [tab, setTab] = useState<"chain" | "pyramid">("chain");
  const [pop, setPop] = useState<Pop>({ g: 800, d: 25, t: 4 });
  const [hist, setHist] = useState<Pop[]>([]);
  const meta = useRef({ untouched: 0, hunted: -1, time: 0 });
  useEffect(() => {
    if (tab !== "chain") return;
    const id = setInterval(() => {
      setPop((p) => {
        let q = p;
        for (let k = 0; k < 8; k++) q = stepPop(q, 0.06);
        return q;
      });
      meta.current.time += 1;
      meta.current.untouched += 1;
    }, 120);
    return () => clearInterval(id);
  }, [tab]);
  useEffect(() => {
    setHist((h) => [...h.slice(-140), pop]);
    if (meta.current.untouched > 120) mark("stable");
    if (meta.current.hunted >= 0 && meta.current.time - meta.current.hunted > 60 && pop.d > 60) mark("hunt");
  }, [pop, mark]);
  useEffect(() => {
    if (tab === "pyramid") mark("pyramid");
  }, [tab, mark]);
  const act = (f: (p: Pop) => Pop, hunted = false) => {
    meta.current.untouched = 0;
    if (hunted) meta.current.hunted = meta.current.time;
    setPop(f);
  };
  const line = (key: keyof Pop, max: number) => hist.map((p, i) => `${(i / 140) * 260},${88 - Math.min(1, p[key] / max) * 84}`).join(" ");
  return (
    <>
      <PillRow className="mb-2">
        <Pill active={tab === "chain"} onClick={() => setTab("chain")}>
          Food chain in balance
        </Pill>
        <Pill active={tab === "pyramid"} onClick={() => setTab("pyramid")}>
          Pyramid of energy
        </Pill>
      </PillRow>
      {tab === "chain" ? (
        <>
          <Scene camera={{ position: [0, 6, 7.5], fov: 45 }} target={[0, 0, 0]} bg="#ECFCCB">
            <Floor color={pop.g > 400 ? "#86EFAC" : pop.g > 200 ? "#BEF264" : "#D9C68A"} />
            <Herd n={Math.round(pop.g / 25)} kind="grass" seed={1} />
            <Herd n={Math.min(40, Math.round(pop.d / 2))} kind="deer" seed={2} />
            <Herd n={Math.min(14, Math.round(pop.t))} kind="tiger" seed={3} />
          </Scene>
          <InfoBar className="flex-col items-stretch">
            <div className="flex flex-wrap items-center gap-2">
              <Readout label="Grass" value={Math.round(pop.g)} />
              <Readout label="Deer" value={Math.round(pop.d)} />
              <Readout label="Tigers" value={Math.round(pop.t)} />
              <Pill tone="ink" onClick={() => act((p) => ({ ...p, t: 0 }), true)}>
                Hunters remove all tigers
              </Pill>
              <Pill onClick={() => act((p) => ({ ...p, t: p.t + 6 }))}>Bring in 6 tigers</Pill>
              <Pill onClick={() => act(() => ({ g: 800, d: 25, t: 4 }))}>Reset</Pill>
            </div>
            <svg viewBox="0 0 260 90" className="h-24 w-full max-w-md rounded-lg bg-white ring-1 ring-[#FFEDD5]" aria-hidden>
              <polyline points={line("g", 1000)} fill="none" stroke="#16A34A" strokeWidth={2} />
              <polyline points={line("d", 100)} fill="none" stroke="#A16207" strokeWidth={2} />
              <polyline points={line("t", 15)} fill="none" stroke="#EA580C" strokeWidth={2} />
            </svg>
            <Note>
              Grass (green line) → deer (brown) → tigers (orange). Each population depends on the one below it and is kept in check by the one above. Remove the tigers and the deer
              multiply, then overgraze the grass.
            </Note>
          </InfoBar>
        </>
      ) : (
        <>
          <Scene camera={{ position: [0, 3.2, 7], fov: 45 }} target={[0, 1.6, 0]} bg="#FEFCE8">
            <Floor color="#FEF08A" />
            {[
              ["Producers (grass)", "10,000 J", 4.4, "#22C55E"],
              ["Herbivores (deer)", "1,000 J", 3.2, "#A16207"],
              ["Carnivores (tiger)", "100 J", 2, "#EA580C"],
              ["Top predators", "10 J", 0.9, "#DC2626"],
            ].map(([label, j, w, c], i) => (
              <group key={i} position={[0, 0.35 + i * 0.72, 0]}>
                <Box s={[w as number, 0.66, 1.4]} c={c as string} />
                <Label text={`${label}: ${j}`} width={3.4} height={0.36} position={[0, 0, 0.71]} bg="transparent" fg="#FFFFFF" />
              </group>
            ))}
          </Scene>
          <InfoBar className="flex-col items-stretch">
            <Note>
              Only about 10% of the energy at one level passes to the next; the rest is used for living and lost as heat. That is why food chains are short and there are far fewer
              tigers than deer.
            </Note>
          </InfoBar>
        </>
      )}
    </>
  );
}

function Herd({ n, kind, seed }: { n: number; kind: "grass" | "deer" | "tiger"; seed: number }) {
  const spots = useMemo(() => Array.from({ length: 60 }, (_, i) => [Math.sin(i * 12.9898 + seed * 78.233) * 4.6, Math.cos(i * 4.1 + seed * 3.3) * 3] as [number, number]), [seed]);
  return (
    <group>
      {spots
        .slice(0, n)
        .map(([x, z], i) =>
          kind === "grass" ? (
            <Organism key={i} name="grass" position={[x, 0, z]} scale={0.8} />
          ) : kind === "deer" ? (
            <Organism key={i} name="deer" position={[x, 0, z]} scale={0.55} rotation={[0, i, 0]} />
          ) : (
            <Tiger key={i} position={[x, 0, z]} rotation={[0, i * 1.7, 0]} />
          ),
        )}
    </group>
  );
}

function Tiger(props: { position: V3; rotation: V3 }) {
  return (
    <group {...props} scale={0.6}>
      <Sph rad={0.3} p={[0, 0.5, 0]} s={[1.6, 0.8, 0.8]} c="#EA580C" />
      {[-0.25, 0, 0.25].map((x) => (
        <Box key={x} s={[0.06, 0.5, 0.5]} p={[x, 0.55, 0]} c="#1C1917" />
      ))}
      <Sph rad={0.2} p={[0.55, 0.65, 0]} c="#F97316" />
      {[
        [0.3, 0.15],
        [0.3, -0.15],
        [-0.3, 0.15],
        [-0.3, -0.15],
      ].map(([x, z], i) => (
        <Cyl key={i} rt={0.06} h={0.35} p={[x!, 0.18, z!]} c="#C2410C" />
      ))}
    </group>
  );
}

const CHAINS: OrgName[][] = [
  ["grass", "rabbit", "snake", "eagle"],
  ["flower", "butterfly", "sparrow", "eagle"],
  ["algae", "snail", "fish", "eagle"],
  ["flower", "butterfly", "frog", "snake"],
  ["algae", "fish", "penguin"],
  ["grass", "rabbit", "eagle"],
  ["flower", "bee", "sparrow"],
  ["grass", "deer"],
  ["algae", "fish", "turtle"],
  ["grass", "rabbit", "snake"],
];
const DISTRACT: OrgName[] = ["mushroom", "cactus", "camel", "spider", "mould", "elephant"];

function FoodChainGame({ meta, onScore }: GameProps<"ecosystem">) {
  return (
    <Game3DShell meta={meta} icon={Network} onScore={onScore}>
      {(api) => <ChainPlay api={api} />}
    </Game3DShell>
  );
}

function ChainPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => shuffled(CHAINS.filter((c) => c.length >= 3)));
  const chain = order[api.round % order.length]!;
  const pool = useMemo(() => shuffled([...chain, ...shuffled(DISTRACT.filter((d) => !chain.includes(d))).slice(0, 2)]), [chain]);
  const [built, setBuilt] = useState<OrgName[]>([]);
  const [boom, setBoom] = useState(0);
  useEffect(() => setBuilt([]), [api.round]);
  const tap = (o: OrgName) => {
    if (api.locked || built.includes(o)) return;
    const next = chain[built.length]!;
    if (o !== next) {
      const why =
        built.length === 0
          ? `A food chain starts with a producer that makes its own food: here, the ${orgLabel(next).toLowerCase()}.`
          : `The ${orgLabel(o).toLowerCase()} doesn't eat the ${orgLabel(built[built.length - 1]!).toLowerCase()} here. Next is the ${orgLabel(next).toLowerCase()}.`;
      api.answer(false, why);
      return;
    }
    const b = [...built, o];
    setBuilt(b);
    if (b.length === chain.length) {
      setBoom((x) => x + 1);
      api.answer(true);
    }
  };
  return (
    <>
      <Scene
        camera={{ position: [0, 5.2, 7.5], fov: 48 }}
        target={[0, 0.5, 0]}
        bg="#F0FDF4"
        overlay={<PromptCard text={`Build a food chain with ${chain.length} links, starting with the producer`} />}
      >
        <Floor color="#BBF7D0" />
        {/* Chain slots at the back */}
        {chain.map((_, i) => {
          const x = (i - (chain.length - 1) / 2) * 2;
          const o = built[i];
          return (
            <group key={i} position={[x, 0, -2.2]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <ringGeometry args={[0.6, 0.72, 32]} />
                <meshBasicMaterial color={o ? C.green : "#FFFFFF"} />
              </mesh>
              {o && <Organism name={o} scale={1.2} />}
              {i < chain.length - 1 && <Label text="→" width={0.6} height={0.5} position={[1, 0.5, 0]} bg="transparent" fg={C.ink} />}
            </group>
          );
        })}
        {/* Pool of living things */}
        {pool.map((o, i) => {
          const x = (i - (pool.length - 1) / 2) * 1.5;
          const used = built.includes(o);
          return (
            <group
              key={o}
              position={[x, 0, 1.4]}
              onClick={(e) => {
                e.stopPropagation();
                tap(o);
              }}
            >
              {!used && <Organism name={o} scale={1.15} />}
              <mesh visible={false} position={[0, 0.5, 0]}>
                <boxGeometry args={[1.2, 1.2, 1.2]} />
              </mesh>
              <Label text={orgLabel(o)} width={1.4} height={0.3} position={[0, 0.03, 0.75]} rotation={[-1.2, 0, 0]} bg={used ? "#E2E8F0" : "#FFFFFF"} fg={C.ink} />
            </group>
          );
        })}
        <Burst trigger={boom} position={[0, 1.5, -2]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          {pool.map((o) => (
            <Pill key={o} onClick={() => tap(o)} disabled={built.includes(o)}>
              {orgLabel(o)}
            </Pill>
          ))}
        </PillRow>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Sound lab: frequency and amplitude, echoes, and speed in media.
// ═════════════════════════════════════════════════════════════════════
let audioCtx: AudioContext | null = null;
function playTone(freq: number, amp: number) {
  try {
    audioCtx ??= new AudioContext();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = freq;
    o.type = "sine";
    g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, amp * 0.25), audioCtx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.1);
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 1.2);
  } catch {
    // Audio may be unavailable (e.g. muted device); the visuals still work.
  }
}

export function SoundLab({ meta, config, onComplete }: SimProps<"sound">) {
  const goals = [
    ...(config.tabs.includes("wave")
      ? [
          { id: "high", label: "Play a high-pitched sound (800 Hz or more)" },
          { id: "low", label: "Play a low-pitched sound (200 Hz or less)" },
          { id: "loud", label: "Play a loud sound and a soft sound" },
        ]
      : []),
    ...(config.tabs.includes("echo")
      ? [
          { id: "echo", label: "Hear an echo from a far wall" },
          { id: "noecho", label: "Find a wall too close for an echo" },
        ]
      : []),
    ...(config.tabs.includes("media") ? [{ id: "media", label: "Race sound through air, water and steel" }] : []),
  ];
  return (
    <SimShell meta={meta} icon={AudioLines} goals={goals} onComplete={onComplete}>
      {(mark) => <SoundView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function SoundView({ tabs, mark }: { tabs: ("wave" | "echo" | "media")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = {
    wave: "Pitch and loudness",
    echo: "Echo",
    media: "Speed of sound",
  };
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
      {tab === "wave" && <WaveLab mark={mark} />}
      {tab === "echo" && <EchoLab mark={mark} />}
      {tab === "media" && <MediaLab mark={mark} />}
    </>
  );
}

function WaveLab({ mark }: { mark: (id: string) => void }) {
  const [freq, setFreq] = useState(400);
  const [amp, setAmp] = useState(0.6);
  const loudSoft = useRef(new Set<string>());
  const play = () => {
    playTone(freq, amp);
    if (freq >= 800) mark("high");
    if (freq <= 200) mark("low");
    if (amp >= 0.8) loudSoft.current.add("loud");
    if (amp <= 0.3) loudSoft.current.add("soft");
    if (loudSoft.current.size === 2) mark("loud");
  };
  const wave = Array.from({ length: 121 }, (_, i) => `${i * 2.5},${40 - Math.sin((i / 120) * Math.PI * 2 * (freq / 100)) * amp * 34}`).join(" ");
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 7], fov: 45 }} target={[0, 1, 0]} bg="#F0F9FF">
        <Floor color="#E0F2FE" />
        <Speaker freq={freq} amp={amp} />
        <AirParticles freq={freq} amp={amp} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Frequency (pitch)" value={freq} min={100} max={1000} step={50} onChange={setFreq} format={(v) => `${v} Hz`} />
        <ValueSlider label="Amplitude (loudness)" value={amp} min={0.1} max={1} step={0.1} onChange={setAmp} format={(v) => v.toFixed(1)} />
        <div className="flex flex-wrap items-center gap-3">
          <CheckButton onClick={play}>Play the sound</CheckButton>
          <svg viewBox="0 0 300 80" className="h-16 w-full max-w-xs rounded-lg bg-white ring-1 ring-[#BAE6FD]" aria-hidden>
            <line x1={0} y1={40} x2={300} y2={40} stroke="#CBD5E1" />
            <polyline points={wave} fill="none" stroke="#0284C7" strokeWidth={2} />
          </svg>
        </div>
        <Note>
          Sound is a vibration passed on by the particles of a medium as compressions and rarefactions. More vibrations per second (higher frequency) means a higher pitch; bigger
          vibrations (larger amplitude) mean a louder sound.
        </Note>
      </InfoBar>
    </>
  );
}

function Speaker({ freq, amp }: { freq: number; amp: number }) {
  const cone = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (cone.current) cone.current.position.x = -3.6 + Math.sin(clock.elapsedTime * (freq / 25)) * 0.06 * amp;
  });
  return (
    <group>
      <Box s={[0.5, 1.6, 1.6]} p={[-4, 1, 0]} c="#1F2937" />
      <group ref={cone} position={[-3.6, 1, 0]}>
        <mesh rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.55, 0.4, 32, 1, true]} />
          <meshStandardMaterial color="#475569" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

function AirParticles({ freq, amp }: { freq: number; amp: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cols = 34;
  const rows = 6;
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const k = (freq / 1000) * 5;
    let n = 0;
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const x0 = -3.2 + c * 0.22;
        const dx = Math.sin(k * x0 * 2 - t * 5) * 0.09 * amp;
        o.position.set(x0 + dx, 0.45 + r * 0.22, ((r * 7 + c) % 3) * 0.2 - 0.2);
        o.updateMatrix();
        m.setMatrixAt(n++, o.matrix);
      }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cols * rows]}>
      <sphereGeometry args={[0.05, 8, 6]} />
      <meshStandardMaterial color="#0EA5E9" />
    </instancedMesh>
  );
}

function EchoLab({ mark }: { mark: (id: string) => void }) {
  const [d, setD] = useState(50);
  const [clap, setClap] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const t = (2 * d) / 340;
  const go = () => {
    setClap((c) => c + 1);
    setResult(null);
    setTimeout(() => {
      if (t >= 0.1) {
        mark("echo");
        setResult(`The echo comes back after ${round2(t)} s, longer than 0.1 s, so you hear it separately.`);
      } else {
        mark("noecho");
        setResult(
          `The sound returns after only ${round2(t)} s. Our ears can't separate sounds less than 0.1 s apart, so there is no distinct echo. The wall must be at least 17 m away.`,
        );
      }
    }, 1600);
  };
  return (
    <>
      <Scene camera={{ position: [0, 3, 8], fov: 45 }} target={[0, 1, 0]} bg="#F5F5F4">
        <Floor color="#D6D3D1" />
        <Box s={[0.5, 0.9, 0.5]} p={[-4, 0.45, 0]} c={C.orange} />
        <Label text="You" width={0.8} height={0.3} position={[-4, 1.2, 0]} bg="#FFFFFF" fg={C.ink} billboard />
        <Box s={[0.5, 3, 3]} p={[-4 + (d / 170) * 8.2, 1.5, 0]} c="#78716C" />
        <Label text={`${d} m`} width={1} height={0.3} position={[-4 + (d / 170) * 4.1, 0.05, 1.2]} rotation={[-Math.PI / 2, 0, 0]} bg="#FFFFFF" fg={C.ink} />
        <Pulse key={clap} run={clap > 0} wallX={-4 + (d / 170) * 8.2} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Distance to wall" value={d} min={5} max={170} step={5} onChange={setD} format={(v) => `${v} m`} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={go}>Clap!</CheckButton>
          <Readout label="Time for echo = 2d ÷ 340" value={`${round2(t)} s`} />
        </div>
        <Note tone={result ? (t >= 0.1 ? "good" : "bad") : undefined}>{result ?? "Sound travels at about 340 m/s in air. Set the distance to the wall and clap."}</Note>
      </InfoBar>
    </>
  );
}

function Pulse({ run, wallX }: { run: boolean; wallX: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    m.visible = run && t.current < 1;
    if (!run) return;
    t.current = Math.min(1, t.current + dt / 1.5);
    const span = wallX - 0.3 - -3.7;
    const x = t.current < 0.5 ? -3.7 + span * (t.current * 2) : wallX - 0.3 - span * ((t.current - 0.5) * 2);
    m.position.set(x, 0.9, 0);
    m.scale.setScalar(1 + Math.sin(t.current * 30) * 0.15);
  });
  return (
    <mesh ref={ref} visible={false}>
      <torusGeometry args={[0.4, 0.05, 8, 24]} />
      <meshBasicMaterial color={C.sky} />
    </mesh>
  );
}

function MediaLab({ mark }: { mark: (id: string) => void }) {
  const [race, setRace] = useState(0);
  const MEDIA = [
    { label: "Air", v: 343, color: "#BAE6FD" },
    { label: "Water", v: 1500, color: "#38BDF8" },
    { label: "Steel", v: 5100, color: "#94A3B8" },
  ];
  return (
    <>
      <Scene camera={{ position: [0, 4, 7], fov: 45 }} target={[0, 0.6, 0]} bg="#F8FAFC">
        <Floor color="#E2E8F0" />
        {MEDIA.map((m, i) => (
          <group key={m.label} position={[0, 0.2, (i - 1) * 1.3]}>
            <Box s={[8.5, 0.3, 0.9]} c={m.color} />
            <Label text={`${m.label} · ${m.v} m/s`} width={2.2} height={0.32} position={[-4.4 - 1.2, 0.2, 0]} bg="#FFFFFF" fg={C.ink} />
            <RacePulse key={race} run={race > 0} speed={m.v} />
          </group>
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div>
          <CheckButton
            onClick={() => {
              setRace((r) => r + 1);
              mark("media");
            }}
          >
            Send a sound through 1 km of each
          </CheckButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {MEDIA.map((m) => (
            <Readout key={m.label} label={m.label} value={`${round2(1000 / m.v)} s for 1 km`} />
          ))}
        </div>
        <Note>
          Sound needs a medium. It travels fastest in solids, slower in liquids and slowest in gases, because particles are packed most closely in solids. It cannot travel through
          a vacuum.
        </Note>
      </InfoBar>
    </>
  );
}

function RacePulse({ run, speed }: { run: boolean; speed: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!ref.current || !run) return;
    t.current = Math.min(1, t.current + (dt * speed) / 1500);
    ref.current.position.x = -4 + t.current * 8.2;
  });
  return (
    <mesh ref={ref} position={[-4, 0.3, 0]}>
      <sphereGeometry args={[0.18, 14, 10]} />
      <meshBasicMaterial color={C.orange} />
    </mesh>
  );
}
