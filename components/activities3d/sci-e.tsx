"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Atom, Magnet as MagnetIcon, Microscope } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { Box } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

// ═════════════════════════════════════════════════════════════════════
// Cell explorer: find the organelles of plant and animal cells.
// ═════════════════════════════════════════════════════════════════════
type Org = { id: string; label: string; text: string };
const PLANT_ORGS: Org[] = [
  { id: "wall", label: "Cell wall", text: "A tough outer layer made of cellulose. It gives the plant cell a fixed shape and support. Animal cells don't have one." },
  { id: "membrane", label: "Cell membrane", text: "A thin, flexible layer that controls what enters and leaves the cell." },
  { id: "cytoplasm", label: "Cytoplasm", text: "Jelly-like fluid where most of the cell's chemical reactions happen." },
  { id: "nucleus", label: "Nucleus", text: "The control centre of the cell. It contains the genetic material (DNA)." },
  { id: "vacuole", label: "Vacuole", text: "A large sac of cell sap that keeps the plant cell firm. Animal cells have only small vacuoles." },
  { id: "chloroplast", label: "Chloroplast", text: "Contains green chlorophyll, which captures sunlight to make food by photosynthesis. Only plant cells have them." },
  { id: "mito", label: "Mitochondria", text: "The 'power house' of the cell, releasing energy from food (respiration)." },
];
const ANIMAL_ORGS: Org[] = PLANT_ORGS.filter((o) => !["wall", "chloroplast"].includes(o.id)).map((o) => (o.id === "vacuole" ? { ...o, text: "Animal cells have small, temporary vacuoles (plant cells have one large vacuole)." } : o));

export function CellExplorer({ meta, config, onComplete }: SimProps<"cell">) {
  const goals = config.cells.map((c) => ({ id: c, label: `Find every part of the ${c} cell` }));
  return (
    <SimShell meta={meta} icon={Microscope} goals={goals} onComplete={onComplete}>
      {(mark) => <CellView cells={config.cells} mark={mark} />}
    </SimShell>
  );
}

function CellView({ cells, mark }: { cells: ("plant" | "animal")[]; mark: (id: string) => void }) {
  const [cell, setCell] = useState(cells[0]!);
  const [sel, setSel] = useState<string | null>(null);
  const seen = useRef<Record<string, Set<string>>>({ plant: new Set(), animal: new Set() });
  const orgs = cell === "plant" ? PLANT_ORGS : ANIMAL_ORGS;
  const pick = (id: string) => {
    setSel(id);
    seen.current[cell]!.add(id);
    if (seen.current[cell]!.size === orgs.length) mark(cell);
  };
  const info = orgs.find((o) => o.id === sel);
  return (
    <>
      {cells.length > 1 && (
        <PillRow className="mb-2">
          {cells.map((c) => (
            <Pill
              key={c}
              active={c === cell}
              onClick={() => {
                setCell(c);
                setSel(null);
              }}
            >
              {c === "plant" ? "Plant cell" : "Animal cell"}
            </Pill>
          ))}
        </PillRow>
      )}
      <Scene camera={{ position: [0, 3.2, 5.6], fov: 45 }} target={[0, 0.6, 0]} bg="#F0FDFA" controls={{ minDistance: 3.5, maxDistance: 9 }}>
        <Floor color="#CCFBF1" />
        {cell === "plant" ? <PlantCell sel={sel} onPick={pick} /> : <AnimalCell sel={sel} onPick={pick} />}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {orgs.map((o) => (
            <Pill key={o.id} active={sel === o.id} onClick={() => pick(o.id)}>
              {seen.current[cell]!.has(o.id) ? "✓ " : ""}
              {o.label}
            </Pill>
          ))}
        </PillRow>
        <Note>{info ? `${info.label}: ${info.text}` : "Tap a part of the cell, or use the buttons. Drag to turn the cell around."}</Note>
      </InfoBar>
    </>
  );
}

function useTap(onPick: (id: string) => void) {
  return (id: string) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onPick(id);
  };
}
const hl = (sel: string | null, id: string, c: string) => (sel === id ? "#F97316" : c);

function PlantCell({ sel, onPick }: { sel: string | null; onPick: (id: string) => void }) {
  const tap = useTap(onPick);
  return (
    <group position={[0, 0.9, 0]}>
      <mesh onClick={tap("wall")}>
        <boxGeometry args={[3.2, 1.6, 2.2]} />
        <meshStandardMaterial color={hl(sel, "wall", "#16A34A")} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh onClick={tap("membrane")}>
        <boxGeometry args={[3.0, 1.45, 2.0]} />
        <meshStandardMaterial color={hl(sel, "membrane", "#86EFAC")} transparent opacity={0.2} depthWrite={false} wireframe={sel === "membrane"} />
      </mesh>
      <mesh position={[0, -0.55, 0]} onClick={tap("cytoplasm")}>
        <boxGeometry args={[2.9, 0.3, 1.9]} />
        <meshStandardMaterial color={hl(sel, "cytoplasm", "#D9F99D")} transparent opacity={0.6} />
      </mesh>
      <mesh position={[0.2, 0.05, 0]} scale={[1.6, 0.9, 1.1]} onClick={tap("vacuole")}>
        <sphereGeometry args={[0.6, 24, 18]} />
        <meshStandardMaterial color={hl(sel, "vacuole", "#7DD3FC")} transparent opacity={0.55} />
      </mesh>
      <mesh position={[-1.05, 0.25, 0.3]} onClick={tap("nucleus")}>
        <sphereGeometry args={[0.32, 24, 18]} />
        <meshStandardMaterial color={hl(sel, "nucleus", "#7C3AED")} />
      </mesh>
      <group onClick={tap("chloroplast")}>
        {[[-1.1, -0.35, -0.5], [1.15, 0.45, 0.6], [1.2, -0.3, -0.5], [-0.4, 0.5, -0.7], [0.5, -0.45, 0.75]].map(([x, y, z], i) => (
          <mesh key={i} position={[x!, y!, z!]} scale={[1.6, 0.7, 0.9]}>
            <sphereGeometry args={[0.13, 14, 10]} />
            <meshStandardMaterial color={hl(sel, "chloroplast", "#15803D")} />
          </mesh>
        ))}
      </group>
      <group onClick={tap("mito")}>
        {[[-0.5, -0.3, 0.7], [0.9, -0.4, -0.7]].map(([x, y, z], i) => (
          <mesh key={i} position={[x!, y!, z!]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.07, 0.22, 4, 10]} />
            <meshStandardMaterial color={hl(sel, "mito", "#F97316")} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function AnimalCell({ sel, onPick }: { sel: string | null; onPick: (id: string) => void }) {
  const tap = useTap(onPick);
  return (
    <group position={[0, 1, 0]}>
      <mesh scale={[1.3, 0.85, 1.1]} onClick={tap("membrane")}>
        <sphereGeometry args={[1.3, 32, 24]} />
        <meshStandardMaterial color={hl(sel, "membrane", "#FDA4AF")} transparent opacity={0.25} depthWrite={false} wireframe={sel === "membrane"} />
      </mesh>
      <mesh scale={[1.2, 0.3, 1.0]} position={[0, -0.45, 0]} onClick={tap("cytoplasm")}>
        <sphereGeometry args={[1.25, 24, 16]} />
        <meshStandardMaterial color={hl(sel, "cytoplasm", "#FECDD3")} transparent opacity={0.55} />
      </mesh>
      <mesh position={[0.1, 0.05, 0]} onClick={tap("nucleus")}>
        <sphereGeometry args={[0.38, 24, 18]} />
        <meshStandardMaterial color={hl(sel, "nucleus", "#7C3AED")} />
      </mesh>
      <group onClick={tap("vacuole")}>
        {[[-0.8, 0.2, 0.4], [0.9, -0.2, -0.3]].map(([x, y, z], i) => (
          <mesh key={i} position={[x!, y!, z!]}>
            <sphereGeometry args={[0.15, 14, 10]} />
            <meshStandardMaterial color={hl(sel, "vacuole", "#7DD3FC")} transparent opacity={0.7} />
          </mesh>
        ))}
      </group>
      <group onClick={tap("mito")}>
        {[[-0.7, -0.25, -0.5], [0.8, 0.3, 0.5], [0.3, -0.35, 0.8]].map(([x, y, z], i) => (
          <mesh key={i} position={[x!, y!, z!]} rotation={[0.5, i, Math.PI / 2]}>
            <capsuleGeometry args={[0.07, 0.22, 4, 10]} />
            <meshStandardMaterial color={hl(sel, "mito", "#F97316")} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Molecule builder: put the right atoms together.
// ═════════════════════════════════════════════════════════════════════
const ATOMS = {
  H: { name: "Hydrogen", color: "#F8FAFC", r: 0.2, valence: 1 },
  O: { name: "Oxygen", color: "#EF4444", r: 0.3, valence: 2 },
  C: { name: "Carbon", color: "#374151", r: 0.32, valence: 4 },
  N: { name: "Nitrogen", color: "#3B82F6", r: 0.3, valence: 3 },
  Na: { name: "Sodium", color: "#A855F7", r: 0.36, valence: 1 },
  Cl: { name: "Chlorine", color: "#22C55E", r: 0.34, valence: 1 },
} as const;
type El = keyof typeof ATOMS;
type MolRound = { name: string; formula: Partial<Record<El, number>>; display: string };
const MOLS_1: MolRound[] = [
  { name: "hydrogen gas", formula: { H: 2 }, display: "H₂" },
  { name: "oxygen gas", formula: { O: 2 }, display: "O₂" },
  { name: "nitrogen gas", formula: { N: 2 }, display: "N₂" },
  { name: "ozone", formula: { O: 3 }, display: "O₃" },
  { name: "water", formula: { H: 2, O: 1 }, display: "H₂O" },
  { name: "carbon dioxide", formula: { C: 1, O: 2 }, display: "CO₂" },
  { name: "common salt (sodium chloride)", formula: { Na: 1, Cl: 1 }, display: "NaCl" },
  { name: "methane", formula: { C: 1, H: 4 }, display: "CH₄" },
  { name: "ammonia", formula: { N: 1, H: 3 }, display: "NH₃" },
  { name: "hydrogen chloride", formula: { H: 1, Cl: 1 }, display: "HCl" },
];
const MOLS_2: MolRound[] = [
  { name: "methane", formula: { C: 1, H: 4 }, display: "CH₄" },
  { name: "ethane", formula: { C: 2, H: 6 }, display: "C₂H₆" },
  { name: "ethene", formula: { C: 2, H: 4 }, display: "C₂H₄" },
  { name: "ethyne (acetylene)", formula: { C: 2, H: 2 }, display: "C₂H₂" },
  { name: "propane", formula: { C: 3, H: 8 }, display: "C₃H₈" },
  { name: "methanol", formula: { C: 1, H: 4, O: 1 }, display: "CH₃OH" },
  { name: "ethanol", formula: { C: 2, H: 6, O: 1 }, display: "C₂H₅OH" },
  { name: "ethanoic acid (vinegar)", formula: { C: 2, H: 4, O: 2 }, display: "CH₃COOH" },
  { name: "carbon dioxide", formula: { C: 1, O: 2 }, display: "CO₂" },
  { name: "ammonia", formula: { N: 1, H: 3 }, display: "NH₃" },
];

function countOf(list: El[]) {
  const c: Partial<Record<El, number>> = {};
  list.forEach((e) => (c[e] = (c[e] ?? 0) + 1));
  return c;
}
const kindOf = (m: MolRound) => (Object.keys(m.formula).length === 1 ? "an element" : "a compound");

/** A simple, readable layout: heavy atoms in a chain, hydrogens around them. */
function layout(list: El[]): { pos: V3[]; bonds: [number, number][] } {
  const heavy = list.map((e, i) => ({ e, i })).filter((a) => a.e !== "H");
  const chain = heavy.length ? heavy : list.map((e, i) => ({ e, i }));
  const pos: V3[] = Array.from({ length: list.length }, () => [0, 0, 0]);
  const bonds: [number, number][] = [];
  chain.forEach((a, k) => {
    pos[a.i] = [(k - (chain.length - 1) / 2) * 1.05, 0, 0];
    if (k > 0) bonds.push([chain[k - 1]!.i, a.i]);
  });
  const dirs: V3[] = [[0, 0.95, 0], [0, -0.95, 0], [0, 0, 0.95], [0, 0, -0.95], [0.95, 0, 0], [-0.95, 0, 0]];
  const used = new Map<number, number>();
  list.forEach((e, i) => {
    if (chain.some((a) => a.i === i)) return;
    // Attach to the heavy atom with the most free space.
    let best = chain[0]!;
    let bestFree = -1;
    for (const a of chain) {
      const free = ATOMS[a.e].valence - (used.get(a.i) ?? 0);
      if (free > bestFree) {
        bestFree = free;
        best = a;
      }
    }
    const n = used.get(best.i) ?? 0;
    used.set(best.i, n + 1);
    const ends = chain.length > 1 && (best === chain[0] || best === chain[chain.length - 1]);
    const order = ends ? (best === chain[0] ? [5, 0, 1, 2, 3] : [4, 0, 1, 2, 3]) : [0, 1, 2, 3, 4, 5];
    const d = dirs[order[n % order.length]!]!;
    const b = pos[best.i]!;
    pos[i] = [b[0] + d[0], b[1] + d[1], b[2] + d[2]];
    bonds.push([best.i, i]);
  });
  return { pos, bonds };
}

export function MoleculeBuilder({ meta, config, onScore }: GameProps<"molecule">) {
  return (
    <Game3DShell meta={meta} icon={Atom} onScore={onScore}>
      {(api) => <MoleculePlay api={api} level={(config as Extract<GameConfig, { engine: "molecule" }>).level} />}
    </Game3DShell>
  );
}

function MoleculePlay({ api, level }: { api: GameApi; level: 1 | 2 }) {
  const [rounds] = useState(() => shuffled(level === 1 ? MOLS_1 : MOLS_2));
  const r = rounds[api.round % rounds.length]!;
  const [atoms, setAtoms] = useState<El[]>([]);
  const [boom, setBoom] = useState(0);
  useEffect(() => setAtoms([]), [api.round]);
  const palette = (level === 1 ? ["H", "O", "C", "N", "Na", "Cl"] : ["C", "H", "O", "N"]) as El[];
  const check = () => {
    if (api.locked || !atoms.length) return;
    const got = countOf(atoms);
    const keys = new Set([...Object.keys(got), ...Object.keys(r.formula)]) as Set<El>;
    const ok = [...keys].every((k) => (got[k] ?? 0) === (r.formula[k] ?? 0));
    if (ok) setBoom((b) => b + 1);
    const need = Object.entries(r.formula)
      .map(([k, n]) => `${n} ${ATOMS[k as El].name.toLowerCase()}`)
      .join(" + ");
    api.answer(ok, `${r.display} is ${kindOf(r)}: ${need} atom${Object.values(r.formula).reduce((a, b) => a + (b ?? 0), 0) > 1 ? "s" : ""}.`);
  };
  const { pos, bonds } = useMemo(() => layout(atoms), [atoms]);
  return (
    <>
      <Scene camera={{ position: [0, 1.6, 5.2], fov: 45 }} target={[0, 0.9, 0]} bg="#F5F3FF" overlay={<PromptCard text={`Build ${r.name}: ${r.display}`} />} controls={{ minDistance: 3, maxDistance: 9 }}>
        <Floor color="#EDE9FE" />
        <Spinner>
          {bonds.map(([a, b], i) => (
            <Bond key={i} a={pos[a]!} b={pos[b]!} />
          ))}
          {atoms.map((e, i) => (
            <mesh key={i} position={pos[i]} castShadow>
              <sphereGeometry args={[ATOMS[e].r, 28, 20]} />
              <meshStandardMaterial color={ATOMS[e].color} roughness={0.35} />
            </mesh>
          ))}
          {atoms.map((e, i) => (
            <Label key={`l${i}`} text={e} width={0.4} height={0.32} position={[pos[i]![0], pos[i]![1], pos[i]![2] + ATOMS[e].r + 0.02]} bg="transparent" fg={e === "H" ? C.ink : "#FFFFFF"} />
          ))}
        </Spinner>
        <Burst trigger={boom} position={[0, 2, 0]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          {palette.map((e) => (
            <Pill key={e} onClick={() => !api.locked && atoms.length < 12 && setAtoms((a) => [...a, e])} label={`Add ${ATOMS[e].name}`}>
              <span className="size-3 rounded-full ring-1 ring-black/20" style={{ background: ATOMS[e].color }} />
              {e} · {ATOMS[e].name}
            </Pill>
          ))}
          <Pill tone="ink" onClick={() => setAtoms((a) => a.slice(0, -1))}>
            Undo
          </Pill>
        </PillRow>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Readout
            label="Your molecule"
            value={
              Object.entries(countOf(atoms))
                .map(([k, n]) => `${k}${n! > 1 ? n : ""}`)
                .join(" ") || "empty"
            }
          />
          <CheckButton onClick={check} disabled={!atoms.length}>
            Check
          </CheckButton>
        </div>
      </Controls>
    </>
  );
}

function Spinner({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.4;
  });
  return (
    <group ref={ref} position={[0, 1.2, 0]}>
      {children}
    </group>
  );
}

function Bond({ a, b }: { a: V3; b: V3 }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va);
    return { pos: va.clone().add(vb).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), len: d.length() };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[0.06, 0.06, len, 10]} />
      <meshStandardMaterial color="#A8A29E" />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Magnet lab: field pattern, compass, attraction and repulsion.
// ═════════════════════════════════════════════════════════════════════
type Pole = { x: number; z: number; q: number };
function field(poles: Pole[], x: number, z: number): [number, number] {
  let bx = 0;
  let bz = 0;
  for (const p of poles) {
    const dx = x - p.x;
    const dz = z - p.z;
    const r3 = Math.pow(dx * dx + dz * dz + 0.02, 1.5);
    bx += (p.q * dx) / r3;
    bz += (p.q * dz) / r3;
  }
  return [bx, bz];
}

export function MagnetLab({ meta, onComplete }: SimProps<"magnet">) {
  const goals = [
    { id: "compass", label: "Move the compass to 4 places around the magnet" },
    { id: "attract", label: "Make two magnets attract" },
    { id: "repel", label: "Make two magnets repel" },
  ];
  return (
    <SimShell meta={meta} icon={MagnetIcon} goals={goals} onComplete={onComplete}>
      {(mark) => <MagnetView mark={mark} />}
    </SimShell>
  );
}

function MagnetView({ mark }: { mark: (id: string) => void }) {
  const [compass, setCompass] = useState<[number, number]>([0, 1.6]);
  const [second, setSecond] = useState<"none" | "S" | "N">("none");
  const spots = useRef(new Set<string>());
  const secondX = second === "none" ? 99 : second === "S" ? 2.25 : 4.4;
  // Facing pole "S" means the second magnet's S end faces our N end: they attract.
  const poles: Pole[] = [
    { x: 1, z: 0, q: 1 },
    { x: -1, z: 0, q: -1 },
    ...(second === "none" ? [] : second === "S" ? [{ x: secondX - 1, z: 0, q: -1 }, { x: secondX + 1, z: 0, q: 1 }] : [{ x: secondX - 1, z: 0, q: 1 }, { x: secondX + 1, z: 0, q: -1 }]),
  ];
  const place = (x: number, z: number) => {
    setCompass([x, z]);
    spots.current.add(`${Math.round(x)},${Math.round(z)}`);
    if (spots.current.size >= 4) mark("compass");
  };
  useEffect(() => {
    if (second === "S") mark("attract");
    if (second === "N") mark("repel");
  }, [second, mark]);
  const [bx, bz] = field(poles, compass[0], compass[1]);
  return (
    <>
      <Scene camera={{ position: [0.8, 7.5, 4.5], fov: 50 }} target={[0.8, 0, 0.2]} bg="#F8FAFC">
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            place(e.point.x, e.point.z);
          }}
        >
          <planeGeometry args={[12, 8]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        <Filings poles={poles} />
        <BarMagnet x={0} flip={false} />
        {second !== "none" && <BarMagnet x={secondX} flip={second === "N"} />}
        <Compass x={compass[0]} z={compass[1]} angle={Math.atan2(bz, bx)} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          <span className="text-xs font-bold text-[#57534E]">Move the compass (or tap the paper):</span>
          {[
            ["Above", 0, 1.6],
            ["Below", 0, -1.6],
            ["Left of S", -2.2, 0],
            ["Right of N", 1.8, 0],
            ["Corner", 1.6, 1.4],
          ].map(([l, x, z]) => (
            <Pill key={l as string} onClick={() => place(x as number, z as number)}>
              {l as string}
            </Pill>
          ))}
        </PillRow>
        <PillRow>
          <span className="text-xs font-bold text-[#57534E]">Second magnet:</span>
          <Pill active={second === "none"} tone="ink" onClick={() => setSecond("none")}>
            None
          </Pill>
          <Pill active={second === "S"} onClick={() => setSecond("S")}>
            Bring its S pole near N
          </Pill>
          <Pill active={second === "N"} onClick={() => setSecond("N")}>
            Bring its N pole near N
          </Pill>
        </PillRow>
        <Note>
          {second === "S"
            ? "Unlike poles attract: the magnets pull together and the field lines join from one magnet into the other."
            : second === "N"
              ? "Like poles repel: the magnets push apart and the field lines bend away from each other."
              : "Iron filings show the magnetic field lines, crowded near the poles where the field is strongest. A compass needle lines up along the field, its north end pointing away from N."}
        </Note>
        <Readout label="Field direction at the compass" value={`${Math.round(((Math.atan2(-bz, bx) * 180) / Math.PI + 360) % 360)}°`} />
      </InfoBar>
    </>
  );
}

function Filings({ poles }: { poles: Pole[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const grid = useMemo(() => {
    const pts: [number, number][] = [];
    for (let x = -5; x <= 6.6; x += 0.32) for (let z = -3.4; z <= 3.4; z += 0.32) pts.push([x, z]);
    return pts;
  }, []);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let n = 0;
    for (const [x, z] of grid) {
      // Leave the space under each magnet (centred between its two poles) clear.
      const centres = [0, ...(poles.length > 2 ? [(poles[2]!.x + poles[3]!.x) / 2] : [])];
      if (Math.abs(z) < 0.4 && centres.some((c) => Math.abs(x - c) < 1.1)) continue;
      const [bx, bz] = field(poles, x, z);
      o.position.set(x + Math.sin(x * 7 + z * 3) * 0.05, 0.02, z + Math.cos(x * 5 + z * 9) * 0.05);
      o.rotation.set(0, -Math.atan2(bz, bx), 0);
      o.updateMatrix();
      m.setMatrixAt(n++, o.matrix);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  }, [grid, poles]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, grid.length]}>
      <boxGeometry args={[0.2, 0.015, 0.025]} />
      <meshStandardMaterial color="#44403C" />
    </instancedMesh>
  );
}

function BarMagnet({ x, flip }: { x: number; flip: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, x, 5, dt);
  });
  const [l, r] = flip ? ["N", "S"] : ["S", "N"];
  return (
    <group ref={ref} position={[x, 0.15, 0]}>
      <Box s={[1, 0.3, 0.6]} p={[-0.5, 0, 0]} c={l === "N" ? C.red : C.blue} />
      <Box s={[1, 0.3, 0.6]} p={[0.5, 0, 0]} c={r === "N" ? C.red : C.blue} />
      <Label text={l!} width={0.4} height={0.4} position={[-0.5, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg="#FFFFFF" />
      <Label text={r!} width={0.4} height={0.4} position={[0.5, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg="#FFFFFF" />
    </group>
  );
}

function Compass({ x, z, angle }: { x: number; z: number; angle: number }) {
  const needle = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!needle.current) return;
    const target = -angle;
    let cur = needle.current.rotation.y;
    while (target - cur > Math.PI) cur += Math.PI * 2;
    while (cur - target > Math.PI) cur -= Math.PI * 2;
    needle.current.rotation.y = THREE.MathUtils.damp(cur, target, 6, dt);
  });
  return (
    <group position={[x, 0.1, z]} scale={1.45}>
      <mesh>
        <cylinderGeometry args={[0.42, 0.42, 0.1, 32]} />
        <meshStandardMaterial color="#F5F5F4" />
      </mesh>
      <group ref={needle} position={[0, 0.08, 0]}>
        <mesh position={[0.17, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.07, 0.34, 4]} />
          <meshStandardMaterial color={C.red} />
        </mesh>
        <mesh position={[-0.17, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.07, 0.34, 4]} />
          <meshStandardMaterial color="#94A3B8" />
        </mesh>
      </group>
    </group>
  );
}
