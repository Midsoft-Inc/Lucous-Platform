"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Gauge, Moon, Scale, Zap } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Box, Cyl } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round1, round2, useLatest, type V3 } from "./parts";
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

/** Arrow along +x of the given length (flip with rotation). */
export function Arrow({ length, color, position, rotation, r = 0.06 }: { length: number; color: string; position?: V3; rotation?: V3; r?: number }) {
  if (length <= 0.02) return null;
  const head = Math.min(0.35, length * 0.4);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[(length - head) / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[r, r, length - head, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[length - head / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[r * 2.4, head, 14]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Space lab: the solar system and the phases of the Moon.
// ═════════════════════════════════════════════════════════════════════
const PLANETS = [
  {
    name: "Mercury",
    color: "#A8A29E",
    size: 0.22,
    r: 2.3,
    speed: 4.1,
    kind: "Rocky planet",
    fact: "Closest to the Sun. A year lasts only 88 Earth days. No moons.",
  },
  {
    name: "Venus",
    color: "#FCD34D",
    size: 0.34,
    r: 3.1,
    speed: 1.6,
    kind: "Rocky planet",
    fact: "The hottest planet (about 465 °C) because its thick clouds trap heat. The brightest planet in our sky: the morning and evening 'star'.",
  },
  {
    name: "Earth",
    color: "#3B82F6",
    size: 0.36,
    r: 4.0,
    speed: 1,
    kind: "Rocky planet",
    fact: "Our home: the only planet known to have life, with liquid water and air to breathe. One moon.",
  },
  {
    name: "Mars",
    color: "#DC2626",
    size: 0.27,
    r: 4.9,
    speed: 0.53,
    kind: "Rocky planet",
    fact: "The red planet: its soil contains iron oxide (rust). It has two tiny moons.",
  },
  {
    name: "Jupiter",
    color: "#D97706",
    size: 0.85,
    r: 6.4,
    speed: 0.084,
    kind: "Gas giant",
    fact: "The largest planet: more than 1,300 Earths would fit inside. Its Great Red Spot is a giant storm.",
  },
  {
    name: "Saturn",
    color: "#FDE68A",
    size: 0.7,
    r: 8.1,
    speed: 0.034,
    kind: "Gas giant",
    fact: "Famous for its bright rings made of ice and rock. It is so light it would float in water!",
  },
  {
    name: "Uranus",
    color: "#67E8F9",
    size: 0.5,
    r: 9.5,
    speed: 0.012,
    kind: "Ice giant",
    fact: "An ice giant that spins tipped over on its side.",
  },
  {
    name: "Neptune",
    color: "#2563EB",
    size: 0.48,
    r: 10.7,
    speed: 0.006,
    kind: "Ice giant",
    fact: "The farthest planet from the Sun, with the fastest winds in the solar system.",
  },
] as const;
const SOLAR_GOALS = [
  { id: "Venus", label: "Find the hottest planet" },
  { id: "Jupiter", label: "Find the largest planet" },
  { id: "Saturn", label: "Find the planet with bright rings" },
  { id: "Earth", label: "Find the only planet with life" },
];
const MOON_GOALS = [
  { id: "new", label: "Show a New Moon" },
  { id: "first", label: "Show the First Quarter" },
  { id: "full", label: "Show a Full Moon" },
  { id: "crescent", label: "Show a crescent Moon" },
];

function phaseOf(theta: number): { name: string; id: string | null } {
  const t = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const near = (a: number) => Math.abs(t - a) < 0.2 || Math.abs(t - a - Math.PI * 2) < 0.2;
  if (near(0)) return { name: "New Moon", id: "new" };
  if (near(Math.PI / 2)) return { name: "First Quarter (half Moon)", id: "first" };
  if (near(Math.PI)) return { name: "Full Moon", id: "full" };
  if (near((3 * Math.PI) / 2)) return { name: "Last Quarter (half Moon)", id: "last" };
  if (t < Math.PI / 2) return { name: "Waxing Crescent", id: "crescent" };
  if (t < Math.PI) return { name: "Waxing Gibbous", id: "gibbous" };
  if (t < (3 * Math.PI) / 2) return { name: "Waning Gibbous", id: "gibbous" };
  return { name: "Waning Crescent", id: "crescent" };
}

/** The Moon as seen from Earth for a given angle (0 = new moon). */
function MoonFace({ theta, size = 96 }: { theta: number; size?: number }) {
  const r = size / 2 - 4;
  const cx = size / 2;
  const cy = size / 2;
  const t = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const waxing = t < Math.PI;
  const crescent = Math.cos(t) > 0;
  const rx = Math.max(0.01, r * Math.abs(Math.cos(t)));
  const s1 = waxing ? 1 : 0;
  const s2 = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  const lit = `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${s1} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${s2} ${cx} ${cy - r} Z`;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0">
      <circle cx={cx} cy={cy} r={r + 3} fill="#0F172A" />
      <circle cx={cx} cy={cy} r={r} fill="#334155" />
      {t > 0.05 && t < Math.PI * 2 - 0.05 && <path d={lit} fill="#FEF3C7" />}
    </svg>
  );
}

export function SpaceLab({ meta, config, onComplete }: SimProps<"space">) {
  const goals = [...(config.tabs.includes("solar") ? SOLAR_GOALS : []), ...(config.tabs.includes("moon") ? MOON_GOALS : []), ...(config.tabs.includes("stars") ? STAR_GOALS : [])];
  return (
    <SimShell meta={meta} icon={Moon} goals={goals} onComplete={onComplete}>
      {(mark) => <SpaceView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function SpaceView({ tabs, mark }: { tabs: ("solar" | "moon" | "stars")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const [speed, setSpeed] = useState(1);
  const [sel, setSel] = useState<string | null>(null);
  const [day, setDay] = useState(4);
  const theta = (day / 29.5) * Math.PI * 2;
  const phase = phaseOf(theta);
  useEffect(() => {
    if (tab === "moon" && phase.id) mark(phase.id);
  }, [tab, phase.id, mark]);
  const planet = PLANETS.find((p) => p.name === sel);

  return (
    <>
      {tabs.length > 1 && (
        <PillRow className="mb-2">
          {tabs.map((t) => (
            <Pill key={t} active={tab === t} onClick={() => setTab(t)}>
              {
                {
                  solar: "Solar system",
                  moon: "Phases of the Moon",
                  stars: "Life of a star",
                }[t]
              }
            </Pill>
          ))}
        </PillRow>
      )}
      {tab === "stars" ? (
        <StarLife mark={mark} />
      ) : tab === "solar" ? (
        <>
          <Scene
            camera={{ position: [0, 13, 14], fov: 50 }}
            target={[0, 0, 0]}
            bg="#0B1120"
            fog={false}
            controls={{
              minDistance: 6,
              maxDistance: 30,
              minPolar: 0.2,
              maxPolar: 1.45,
            }}
          >
            <Stars />
            <pointLight position={[0, 0, 0]} intensity={60} distance={40} decay={1.2} />
            <mesh>
              <sphereGeometry args={[1.2, 32, 24]} />
              <meshBasicMaterial color="#FDBA74" />
            </mesh>
            <mesh>
              <sphereGeometry args={[1.45, 32, 24]} />
              <meshBasicMaterial color="#F97316" transparent opacity={0.25} />
            </mesh>
            {PLANETS.map((p, i) => (
              <Planet
                key={p.name}
                p={p}
                start={i * 1.7}
                speed={speed}
                selected={sel === p.name}
                onPick={() => {
                  setSel(p.name);
                  mark(p.name);
                }}
              />
            ))}
          </Scene>
          <InfoBar className="flex-col items-stretch">
            <ValueSlider label="Time speed" value={speed} min={0} max={5} step={0.5} onChange={setSpeed} format={(v) => (v === 0 ? "paused" : `${v}×`)} />
            {planet ? (
              <Note tone="info">
                <strong>
                  {planet.name} · {planet.kind} · planet {PLANETS.indexOf(planet) + 1} from the Sun.
                </strong>{" "}
                {planet.fact}
              </Note>
            ) : (
              <Note>Tap a planet to learn about it. Drag to turn the view, pinch or scroll to zoom. (Sizes and distances are not to scale.)</Note>
            )}
          </InfoBar>
        </>
      ) : (
        <>
          <Scene camera={{ position: [0, 7.5, 6.5], fov: 45 }} target={[0, 0, 0]} bg="#0B1120" fog={false}>
            <Stars />
            <directionalLight position={[-20, 0, 0]} intensity={3} />
            <ambientLight intensity={0.05} />
            <mesh>
              <sphereGeometry args={[0.9, 32, 24]} />
              <meshStandardMaterial color="#3B82F6" />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[2.98, 3.02, 96]} />
              <meshBasicMaterial color="#475569" />
            </mesh>
            <mesh position={[-3 * Math.cos(theta), 0, 3 * Math.sin(theta)]}>
              <sphereGeometry args={[0.35, 32, 24]} />
              <meshStandardMaterial color="#E7E5E4" />
            </mesh>
            {[-1, 0, 1].map((z) => (
              <Arrowish key={z} z={z * 1.2} />
            ))}
            <Label text="Sunlight" width={1.6} height={0.4} position={[-5.4, 0.9, -2]} bg="#FDBA74" fg={C.ink} />
            <Label text="Earth" width={1.1} height={0.35} position={[0, 1.4, 0]} bg="#FFFFFF" fg={C.ink} billboard />
          </Scene>
          <InfoBar className="flex-col items-stretch">
            <div className="flex items-center gap-3">
              <MoonFace theta={theta} />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#78716C]">Seen from Earth</p>
                <p className="text-lg font-bold text-[#1C1917]">{phase.name}</p>
                <p className="text-xs text-[#57534E]">Day {round1(day)} of the 29½-day cycle. Half the Moon is always lit by the Sun; we see different amounts of the lit half.</p>
              </div>
            </div>
            <ValueSlider label="Day" value={day} min={0} max={29.5} step={0.5} onChange={setDay} format={(v) => `Day ${v}`} />
          </InfoBar>
        </>
      )}
    </>
  );
}

const STAR_GOALS = [
  { id: "dwarf", label: "Follow a Sun-like star to the end of its life" },
  { id: "hole", label: "Follow a massive star to the end of its life" },
];
const STAGES = {
  low: [
    {
      name: "Nebula",
      size: 1.6,
      color: "#A78BFA",
      text: "A huge cloud of gas and dust. Gravity pulls parts of it together.",
    },
    {
      name: "Protostar",
      size: 0.7,
      color: "#FB923C",
      text: "The collapsing cloud heats up and starts to glow.",
    },
    {
      name: "Main-sequence star",
      size: 0.9,
      color: "#FDE047",
      text: "Hydrogen fuses into helium in the core. Our Sun is here, and will stay for about 10 billion years.",
    },
    {
      name: "Red giant",
      size: 1.9,
      color: "#EF4444",
      text: "When the core's hydrogen runs out, the star swells into a huge, cooler red giant.",
    },
    {
      name: "Planetary nebula",
      size: 1.5,
      color: "#22D3EE",
      text: "The outer layers drift away as a glowing shell of gas.",
    },
    {
      name: "White dwarf",
      size: 0.3,
      color: "#F8FAFC",
      text: "The hot, dense core left behind slowly cools. This is how the Sun will end.",
    },
  ],
  high: [
    {
      name: "Nebula",
      size: 1.8,
      color: "#A78BFA",
      text: "A huge cloud of gas and dust. Gravity pulls parts of it together.",
    },
    {
      name: "Protostar",
      size: 0.9,
      color: "#FB923C",
      text: "A very massive protostar forms and heats up fast.",
    },
    {
      name: "Massive blue star",
      size: 1.3,
      color: "#93C5FD",
      text: "Much hotter and brighter than the Sun, it burns its fuel in only a few million years.",
    },
    {
      name: "Red supergiant",
      size: 2.2,
      color: "#DC2626",
      text: "It swells into a red supergiant, one of the largest stars in the universe.",
    },
    {
      name: "Supernova",
      size: 2.6,
      color: "#FEF3C7",
      text: "The core collapses and the star explodes in a supernova, brighter than a whole galaxy for a while.",
    },
    {
      name: "Black hole",
      size: 0.6,
      color: "#020617",
      text: "The leftover core is so dense that not even light can escape: a black hole (or, for smaller stars, a neutron star).",
    },
  ],
};

function StarLife({ mark }: { mark: (id: string) => void }) {
  const [kind, setKind] = useState<"low" | "high">("low");
  const [stage, setStage] = useState(0);
  const list = STAGES[kind];
  const st = list[stage]!;
  useEffect(() => {
    if (stage === list.length - 1) mark(kind === "low" ? "dwarf" : "hole");
  }, [stage, kind, list.length, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 1, 6], fov: 45 }} target={[0, 0.5, 0]} bg="#020617" fog={false}>
        <Stars />
        <StarBody key={`${kind}-${stage}`} size={st.size} color={st.color} hole={st.name === "Black hole"} ring={st.name === "Planetary nebula"} />
        <Label text={st.name} width={2.6} height={0.42} position={[0, -1.8, 0]} bg="#FFFFFF" fg={C.ink} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          <Pill
            active={kind === "low"}
            onClick={() => {
              setKind("low");
              setStage(0);
            }}
          >
            A Sun-like star
          </Pill>
          <Pill
            active={kind === "high"}
            onClick={() => {
              setKind("high");
              setStage(0);
            }}
          >
            A massive star (20× the Sun)
          </Pill>
        </PillRow>
        <ValueSlider label="Stage" value={stage} min={0} max={list.length - 1} onChange={setStage} format={(v) => `${v + 1} of ${list.length}`} />
        <Note>{st.text}</Note>
      </InfoBar>
    </>
  );
}

function StarBody({ size, color, hole, ring }: { size: number; color: string; hole: boolean; ring: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.3;
    const s = THREE.MathUtils.damp(ref.current.scale.x, 1, 3, dt);
    ref.current.scale.setScalar(s);
    ref.current.position.y = 0.5 + Math.sin(clock.elapsedTime) * 0.03;
  });
  return (
    <group position={[0, 0, 0]} scale={0.6}>
      <group ref={ref} position={[0, 0.5, 0]} scale={0.3}>
        <mesh>
          <sphereGeometry args={[size, 40, 30]} />
          {hole ? <meshBasicMaterial color={color} /> : <meshBasicMaterial color={color} transparent opacity={ring ? 0.25 : 1} />}
        </mesh>
        {!hole && !ring && (
          <mesh>
            <sphereGeometry args={[size * 1.25, 32, 24]} />
            <meshBasicMaterial color={color} transparent opacity={0.18} />
          </mesh>
        )}
        {(hole || ring) && (
          <mesh rotation={[Math.PI / 2.4, 0, 0]}>
            <torusGeometry args={[size * 1.8, size * 0.25, 16, 64]} />
            <meshBasicMaterial color={hole ? "#F97316" : "#22D3EE"} transparent opacity={0.8} />
          </mesh>
        )}
      </group>
    </group>
  );
}

function Arrowish({ z }: { z: number }) {
  return <Arrow length={1.6} color="#FDBA74" position={[-6, 0, z]} r={0.04} />;
}

function Stars() {
  const pts = useMemo(() => {
    const arr = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 20);
      arr.set([v.x, v.y, v.z], i * 3);
    }
    return arr;
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pts, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#FFFFFF" size={0.15} sizeAttenuation />
    </points>
  );
}

function Planet({ p, start, speed, selected, onPick }: { p: (typeof PLANETS)[number]; start: number; speed: number; selected: boolean; onPick: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const ang = useRef(start);
  useFrame((_, dt) => {
    ang.current += dt * speed * p.speed * 0.35;
    if (ref.current) ref.current.position.set(Math.cos(ang.current) * p.r, 0, Math.sin(ang.current) * p.r);
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[p.r - 0.015, p.r + 0.015, 128]} />
        <meshBasicMaterial color={selected ? "#FDBA74" : "#334155"} />
      </mesh>
      <group ref={ref}>
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onPick();
          }}
        >
          <sphereGeometry args={[p.size, 28, 20]} />
          <meshStandardMaterial color={p.color} roughness={0.7} />
        </mesh>
        <mesh
          visible={false}
          onClick={(e) => {
            e.stopPropagation();
            onPick();
          }}
        >
          <sphereGeometry args={[Math.max(0.5, p.size + 0.2), 8, 6]} />
        </mesh>
        {p.name === "Saturn" && (
          <mesh rotation={[-Math.PI / 2 + 0.4, 0, 0]}>
            <ringGeometry args={[p.size * 1.3, p.size * 2, 48]} />
            <meshBasicMaterial color="#FDE68A" side={THREE.DoubleSide} transparent opacity={0.8} />
          </mesh>
        )}
        {selected && <Label text={p.name} width={1.4} height={0.4} position={[0, p.size + 0.5, 0]} bg="#FFFFFF" fg={C.ink} billboard />}
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Laser maze: turn mirrors so the beam reflects onto the target.
// ═════════════════════════════════════════════════════════════════════
const LW = 7;
const LH = 5;
const LS = 1.15;
type Dir = [number, number];
const E: Dir = [1, 0];
const DIRS: Dir[] = [E, [-1, 0], [0, -1], [0, 1]];
type Mirror = "/" | "\\";
const reflect = (m: Mirror, d: Dir): Dir => (m === "/" ? [-d[1], -d[0]] : [d[1], d[0]]) as Dir;
const mirrorFor = (din: Dir, dout: Dir): Mirror => (reflect("/", din)[0] === dout[0] && reflect("/", din)[1] === dout[1] ? "/" : "\\");
const key = (x: number, z: number) => `${x},${z}`;
const cellPos = (x: number, z: number): V3 => [(x - (LW - 1) / 2) * LS, 0, (z - (LH - 1) / 2) * LS];

type LaserPuzzle = {
  row: number;
  mirrors: Record<string, Mirror>;
  walls: string[];
  target: [number, number];
  budget: number;
};

function makeLaser(level: 1 | 2 | 3): LaserPuzzle {
  const turns = level + 1;
  for (let attempt = 0; attempt < 400; attempt++) {
    const row = rnd(0, LH - 1);
    let x = 0;
    let z = row;
    let d: Dir = E;
    const visited = new Set([key(x, z)]);
    const sol: Record<string, Mirror> = {};
    let ok = true;
    for (let t = 0; t <= turns && ok; t++) {
      const steps = rnd(1, 3);
      for (let s = 0; s < steps; s++) {
        x += d[0];
        z += d[1];
        if (x < 0 || x >= LW || z < 0 || z >= LH || visited.has(key(x, z))) {
          ok = false;
          break;
        }
        visited.add(key(x, z));
      }
      if (!ok) break;
      if (t < turns) {
        const opts = DIRS.filter((n) => n[0] !== d[0] && n[1] !== d[1] && n[0] !== -d[0] && n[1] !== -d[1]).filter((n) => {
          const nx = x + n[0];
          const nz = z + n[1];
          return nx >= 0 && nx < LW && nz >= 0 && nz < LH && !visited.has(key(nx, nz));
        });
        if (!opts.length) {
          ok = false;
          break;
        }
        const n = pickOne(opts);
        sol[key(x, z)] = mirrorFor(d, n);
        d = n;
      }
    }
    if (!ok || sol[key(x, z)]) continue;
    const target: [number, number] = [x, z];
    // Scramble: at least one mirror starts the wrong way.
    const mirrors: Record<string, Mirror> = {};
    const ks = Object.keys(sol);
    ks.forEach((k) => (mirrors[k] = Math.random() < 0.5 ? sol[k]! : sol[k] === "/" ? "\\" : "/"));
    if (ks.every((k) => mirrors[k] === sol[k])) mirrors[ks[0]!] = sol[ks[0]!] === "/" ? "\\" : "/";
    const wrong = ks.filter((k) => mirrors[k] !== sol[k]).length;
    const free: string[] = [];
    for (let i = 0; i < LW; i++) for (let j = 0; j < LH; j++) if (!visited.has(key(i, j)) && !(i === 0 && j === row)) free.push(key(i, j));
    const extra = shuffled(free);
    const decoys = extra.slice(0, level);
    decoys.forEach((k) => (mirrors[k] = Math.random() < 0.5 ? "/" : "\\"));
    const walls = extra.slice(level, level + 1 + level);
    return { row, mirrors, walls, target, budget: wrong + 2 };
  }
  return {
    row: 2,
    mirrors: { "3,2": "/", "3,0": "\\" },
    walls: [],
    target: [5, 0],
    budget: 3,
  };
}

function trace(p: LaserPuzzle, mirrors: Record<string, Mirror>) {
  const pts: V3[] = [];
  const start = cellPos(-0.6, p.row);
  pts.push(start);
  let x = 0;
  let z = p.row;
  let d: Dir = E;
  const bounces: string[] = [];
  for (let i = 0; i < 60; i++) {
    if (x < 0 || x >= LW || z < 0 || z >= LH) {
      pts.push(cellPos(x - d[0] * 0.5, z - d[1] * 0.5));
      return { pts, hit: false, bounces };
    }
    const k = key(x, z);
    if (p.walls.includes(k)) {
      pts.push(cellPos(x - d[0] * 0.45, z - d[1] * 0.45));
      return { pts, hit: false, bounces };
    }
    if (x === p.target[0] && z === p.target[1]) {
      pts.push(cellPos(x, z));
      return { pts, hit: true, bounces };
    }
    const m = mirrors[k];
    if (m) {
      pts.push(cellPos(x, z));
      bounces.push(k);
      d = reflect(m, d);
    }
    x += d[0];
    z += d[1];
  }
  return { pts, hit: false, bounces };
}

function Beam({ pts }: { pts: V3[] }) {
  return (
    <group position={[0, 0.45, 0]}>
      {pts.slice(1).map((b, i) => {
        const a = pts[i]!;
        const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
        if (len < 0.01) return null;
        const ang = Math.atan2(b[2] - a[2], b[0] - a[0]);
        return (
          <group key={i} position={[(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]} rotation={[0, -ang, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, len, 8]} />
              <meshBasicMaterial color="#EF4444" />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.1, 0.1, len, 8]} />
              <meshBasicMaterial color="#FCA5A5" transparent opacity={0.35} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function LaserMaze({ meta, config, onScore }: GameProps<"laser">) {
  return (
    <Game3DShell meta={meta} icon={Zap} onScore={onScore}>
      {(api) => <LaserPlay api={api} level={config.level} />}
    </Game3DShell>
  );
}

function LaserPlay({ api, level }: { api: GameApi; level: 1 | 2 | 3 }) {
  const lv = Math.min(3, level + (api.round >= 6 ? 1 : 0)) as 1 | 2 | 3;
  // A fresh layout every round, even when a round's settings repeat.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const puzzle = useMemo(() => makeLaser(lv), [api.round, lv]);
  const [mirrors, setMirrors] = useState(puzzle.mirrors);
  const [moves, setMoves] = useState(puzzle.budget);
  const [boom, setBoom] = useState(0);
  const answer = useLatest(api.answer);
  const done = useRef(false);
  useEffect(() => {
    setMirrors(puzzle.mirrors);
    setMoves(puzzle.budget);
    done.current = false;
  }, [puzzle]);
  const res = useMemo(() => trace(puzzle, mirrors), [puzzle, mirrors]);
  useEffect(() => {
    if (done.current) return;
    if (res.hit) {
      done.current = true;
      setBoom((b) => b + 1);
      const t = setTimeout(() => answer.current(true), 700);
      return () => clearTimeout(t);
    }
    if (moves <= 0) {
      done.current = true;
      const t = setTimeout(() => answer.current(false, "Out of turns! Follow the beam: at each mirror it turns through a right angle."), 500);
      return () => clearTimeout(t);
    }
  }, [res.hit, moves, answer]);

  const turn = (k: string) => {
    if (done.current || api.locked || moves <= 0) return;
    setMirrors((m) => ({ ...m, [k]: m[k] === "/" ? "\\" : "/" }));
    setMoves((n) => n - 1);
  };

  return (
    <Scene camera={{ position: [0, 8.2, 5.6], fov: 48 }} target={[0, 0, 0.3]} bg="#1E1B4B" overlay={<PromptCard text={`Light the target. Turns left: ${moves}`} />}>
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[LW * LS + 1.6, 0.3, LH * LS + 0.6]} />
        <meshStandardMaterial color="#312E81" />
      </mesh>
      {Array.from({ length: LW }, (_, x) =>
        Array.from({ length: LH }, (_, z) => (
          <mesh key={key(x, z)} position={[cellPos(x, z)[0], 0.01, cellPos(x, z)[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[LS - 0.08, LS - 0.08]} />
            <meshStandardMaterial color={(x + z) % 2 ? "#3730A3" : "#4338CA"} />
          </mesh>
        )),
      )}
      {/* Laser */}
      <group position={cellPos(-0.95, puzzle.row)}>
        <Box s={[0.7, 0.5, 0.5]} p={[0, 0.35, 0]} c="#E5E7EB" />
        <Cyl rt={0.12} h={0.2} p={[0.42, 0.45, 0]} r={[0, 0, Math.PI / 2]} c="#EF4444" />
      </group>
      {/* Target */}
      <group position={cellPos(puzzle.target[0], puzzle.target[1])}>
        <Cyl rt={0.38} h={0.12} p={[0, 0.06, 0]} c={res.hit ? C.green : "#FDE047"} />
        <mesh position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.22, 20, 16]} />
          <meshStandardMaterial color={res.hit ? C.green : "#FACC15"} emissive={res.hit ? C.green : "#000000"} emissiveIntensity={res.hit ? 1 : 0} />
        </mesh>
      </group>
      {puzzle.walls.map((w) => {
        const [x, z] = w.split(",").map(Number) as [number, number];
        return <Box key={w} s={[LS - 0.15, 0.9, LS - 0.15]} p={[cellPos(x, z)[0], 0.45, cellPos(x, z)[2]]} c="#78716C" />;
      })}
      {Object.entries(mirrors).map(([k, m]) => {
        const [x, z] = k.split(",").map(Number) as [number, number];
        const p = cellPos(x, z);
        const lit = res.bounces.includes(k);
        return (
          <group
            key={k}
            position={p}
            onClick={(e) => {
              e.stopPropagation();
              turn(k);
            }}
          >
            <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.48, 24]} />
              <meshBasicMaterial color={lit ? "#FDE68A" : "#6366F1"} transparent opacity={0.5} />
            </mesh>
            <mesh position={[0, 0.45, 0]} rotation={[0, m === "/" ? Math.PI / 4 : -Math.PI / 4, 0]} castShadow>
              <boxGeometry args={[1.05, 0.7, 0.07]} />
              <meshStandardMaterial color="#BAE6FD" metalness={0.25} roughness={0.15} emissive="#0EA5E9" emissiveIntensity={0.25} />
            </mesh>
            {lit && <Label text="i = r" width={0.75} height={0.3} position={[0, 1.05, 0]} bg="#FFFFFF" fg={C.ink} billboard />}
            <mesh visible={false} position={[0, 0.45, 0]}>
              <boxGeometry args={[LS, 1, LS]} />
            </mesh>
          </group>
        );
      })}
      <Beam pts={res.pts} />
      <Burst trigger={boom} position={[...cellPos(puzzle.target[0], puzzle.target[1])].map((v, i) => (i === 1 ? 1 : v)) as V3} />
    </Scene>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Force lab: pushing against friction, pressure, and F = ma.
// ═════════════════════════════════════════════════════════════════════
const SURFACES = {
  ice: { label: "Ice", mu: 0.03, color: "#BAE6FD" },
  wood: { label: "Wooden floor", mu: 0.25, color: "#D6A56B" },
  carpet: { label: "Carpet", mu: 0.45, color: "#B91C1C" },
  sand: { label: "Sand", mu: 0.6, color: "#FDE68A" },
} as const;
type SurfaceKey = keyof typeof SURFACES;
const G = 10;
const FORCE_GOALS = {
  push: [
    { id: "push_ice", label: "Slide the block across ice" },
    { id: "push_stuck", label: "Push too gently to move the block" },
    { id: "push_three", label: "Move the block on 3 different surfaces" },
  ],
  pressure: [
    { id: "pres_max", label: "Make a pressure of 1 N/cm² or more" },
    { id: "pres_min", label: "Make the smallest possible pressure" },
  ],
  newton: [
    { id: "newton_a2", label: "Accelerate the cart at exactly 2 m/s²" },
    {
      id: "newton_half",
      label: "Double the mass with the same force: see a halve",
    },
  ],
};

export function ForceLab({ meta, config, onComplete }: SimProps<"forces">) {
  const goals = config.tabs.flatMap((t) => FORCE_GOALS[t]);
  return (
    <SimShell meta={meta} icon={Gauge} goals={goals} onComplete={onComplete}>
      {(mark) => <ForceView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function ForceView({ tabs, mark }: { tabs: ("push" | "pressure" | "newton")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = {
    push: "Push and friction",
    pressure: "Pressure",
    newton: "Force and acceleration",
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
      {tab === "push" && <PushLab mark={mark} />}
      {tab === "pressure" && <PressureLab mark={mark} />}
      {tab === "newton" && <NewtonLab mark={mark} />}
    </>
  );
}

type Motion = {
  x: number;
  v: number;
  t: number;
  force: number;
  running: boolean;
};

function PushLab({ mark }: { mark: (id: string) => void }) {
  const [surface, setSurface] = useState<SurfaceKey>("wood");
  const [mass, setMass] = useState(5);
  const [force, setForce] = useState(30);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<{ moved: boolean; dist: number } | null>(null);
  const moved = useRef(new Set<SurfaceKey>());
  const fric = SURFACES[surface].mu * mass * G;

  const push = () => {
    setResult(null);
    if (force <= fric) {
      setResult({ moved: false, dist: 0 });
      if (force > 0) mark("push_stuck");
      setRun((r) => r + 1);
      return;
    }
    setRun((r) => r + 1);
  };
  const onStop = (dist: number) => {
    setResult({ moved: true, dist });
    moved.current.add(surface);
    if (surface === "ice") mark("push_ice");
    if (moved.current.size >= 3) mark("push_three");
  };

  return (
    <>
      <Scene camera={{ position: [0, 7.4, 7.9], fov: 52 }} target={[0, 0, 0.3]} bg="#F5F5F4">
        <Floor color="#E7E5E4" />
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[12.6, 0.1, 2.2]} />
          <meshStandardMaterial color={SURFACES[surface].color} roughness={surface === "ice" ? 0.05 : 0.95} metalness={surface === "ice" ? 0.2 : 0} />
        </mesh>
        {Array.from({ length: 13 }, (_, i) => (
          <group key={i} position={[-6 + i, 0.11, 1.15]}>
            <Box s={[0.03, 0.02, 0.25]} c={C.ink} />
            {i % 2 === 0 && <Label text={`${i}m`} width={0.6} height={0.25} position={[0, 0.01, 0.35]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />}
          </group>
        ))}
        <PushBlock key={`${run}-${surface}`} run={run} mass={mass} force={force} mu={SURFACES[surface].mu} onStop={onStop} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(SURFACES) as SurfaceKey[]).map((s) => (
            <Pill
              key={s}
              active={surface === s}
              onClick={() => {
                setSurface(s);
                setResult(null);
              }}
            >
              {SURFACES[s].label}
            </Pill>
          ))}
        </PillRow>
        <ValueSlider
          label="Mass"
          value={mass}
          min={1}
          max={20}
          onChange={(v) => {
            setMass(v);
            setResult(null);
          }}
          format={(v) => `${v} kg`}
        />
        <ValueSlider
          label="Push force"
          value={force}
          min={0}
          max={200}
          step={5}
          onChange={(v) => {
            setForce(v);
            setResult(null);
          }}
          format={(v) => `${v} N`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={push}>Push for 1 second</CheckButton>
          <Readout label="Friction can hold up to" value={`${round1(fric)} N`} />
        </div>
        {result && (
          <Note tone={result.moved ? "good" : "bad"}>
            {result.moved
              ? `The block slid ${round1(result.dist)} m. Friction (${round1(fric)} N) slowed it down and stopped it.`
              : `The block didn't move: friction matched your ${force} N push (it can hold up to ${round1(fric)} N).`}
          </Note>
        )}
      </InfoBar>
    </>
  );
}

function PushBlock({ run, mass, force, mu, onStop }: { run: number; mass: number; force: number; mu: number; onStop: (d: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  const st = useRef<Motion>({ x: -6, v: 0, t: 0, force, running: false });
  const [arrows, setArrows] = useState({ push: 0, fric: 0 });
  const stopRef = useLatest(onStop);
  const fric = mu * mass * G;
  useEffect(() => {
    if (run > 0 && force > fric) st.current = { x: -6, v: 0, t: 0, force, running: true };
    setArrows({
      push: run > 0 ? force : 0,
      fric: run > 0 ? Math.min(force, fric) : 0,
    });
  }, [run, force, fric]);
  useFrame((_, dt) => {
    const s = st.current;
    if (s.running) {
      const step = Math.min(dt, 0.05);
      const a = s.t < 1 ? (s.force - fric) / mass : -mu * G;
      s.v = Math.max(0, s.v + a * step);
      s.x += s.v * step;
      s.t += step;
      if (s.t >= 1 && arrows.push) setArrows({ push: 0, fric });
      if ((s.t >= 1 && s.v <= 0) || s.x >= 5.6) {
        s.running = false;
        s.x = Math.min(s.x, 5.6);
        setArrows({ push: 0, fric: 0 });
        stopRef.current(s.x + 6);
      }
    }
    if (ref.current) ref.current.position.x = s.x;
  });
  const size = 0.6 + mass * 0.03;
  return (
    <group ref={ref} position={[-6, 0.1, 0]}>
      <mesh position={[0, size / 2, 0]} castShadow>
        <boxGeometry args={[size * 1.3, size, size]} />
        <meshStandardMaterial color={C.orange} />
      </mesh>
      <Label text={`${mass} kg`} width={0.8} height={0.3} position={[0, size / 2, size / 2 + 0.01]} bg="transparent" fg="#FFFFFF" />
      <Arrow length={Math.min(3, arrows.push / 40)} color="#16A34A" position={[-size * 0.65 - Math.min(3, arrows.push / 40), size / 2, 0]} />
      <Arrow length={Math.min(3, arrows.fric / 40)} color="#DC2626" position={[0, 0.06, 0.6]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

const ORIENT = {
  flat: { label: "Lying flat", area: 200, size: [2, 0.5, 1] as V3 },
  side: { label: "On its side", area: 100, size: [2, 1, 0.5] as V3 },
  end: { label: "Standing on end", area: 50, size: [1, 2, 0.5] as V3 },
};

function PressureLab({ mark }: { mark: (id: string) => void }) {
  const [o, setO] = useState<keyof typeof ORIENT>("flat");
  const [n, setN] = useState(1);
  const force = n * 20;
  const p = force / ORIENT[o].area;
  useEffect(() => {
    if (p >= 1) mark("pres_max");
    if (o === "flat" && n === 1) mark("pres_min");
  }, [p, o, n, mark]);
  const dent = Math.min(0.55, p * 0.45);
  const [w, h, d] = ORIENT[o].size;
  return (
    <>
      <Scene camera={{ position: [0, 4.5, 6.5], fov: 45 }} target={[0, 0.6, 0]} bg="#F5F5F4">
        <Floor color="#E7E5E4" />
        <mesh position={[0, 0.3, 0]} receiveShadow>
          <boxGeometry args={[5, 0.6, 3.5]} />
          <meshStandardMaterial color="#FDE68A" roughness={1} />
        </mesh>
        <mesh position={[0, 0.605 - dent / 2, 0]}>
          <boxGeometry args={[w * 0.5 + 0.06, dent + 0.01, d * 0.5 + 0.06]} />
          <meshStandardMaterial color="#CA8A04" />
        </mesh>
        {Array.from({ length: n }, (_, i) => (
          <mesh key={i} position={[0, 0.6 - dent + (h * 0.5) / 2 + i * h * 0.5, 0]} castShadow>
            <boxGeometry args={[w * 0.5, h * 0.5, d * 0.5]} />
            <meshStandardMaterial color="#B45309" roughness={0.9} />
          </mesh>
        ))}
        <Label text={`${round2(p)} N/cm²`} width={1.8} height={0.45} position={[1.9, 1.6, 0]} bg="#FFFFFF" fg={C.ink} billboard />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(ORIENT) as (keyof typeof ORIENT)[]).map((k) => (
            <Pill key={k} active={o === k} onClick={() => setO(k)}>
              {ORIENT[k].label} ({ORIENT[k].area} cm²)
            </Pill>
          ))}
        </PillRow>
        <ValueSlider label="Bricks" value={n} min={1} max={3} onChange={setN} format={(v) => `${v} (${v * 20} N)`} />
        <Note>
          Pressure = force ÷ area = {force} N ÷ {ORIENT[o].area} cm² = <strong>{round2(p)} N/cm²</strong>. A smaller area or a bigger force makes a deeper dent.
        </Note>
      </InfoBar>
    </>
  );
}

function NewtonLab({ mark }: { mark: (id: string) => void }) {
  const [mass, setMass] = useState(2);
  const [force, setForce] = useState(6);
  const [run, setRun] = useState(0);
  const [last, setLast] = useState<{ m: number; f: number; a: number } | null>(null);
  const prev = useRef<{ m: number; f: number; a: number } | null>(null);
  const a = force / mass;
  const go = () => {
    const r = { m: mass, f: force, a };
    setRun((x) => x + 1);
    setLast(r);
    if (Math.abs(a - 2) < 1e-9) mark("newton_a2");
    const p = prev.current;
    if (p && p.f === r.f && r.m === p.m * 2) mark("newton_half");
    prev.current = r;
  };
  return (
    <>
      <Scene camera={{ position: [0, 4.5, 10], fov: 45 }} target={[0, 0.6, 0]} bg="#F5F5F4">
        <Floor color="#E7E5E4" />
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <boxGeometry args={[17, 0.3, 1.2]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.3} />
        </mesh>
        <NewtonCart key={run} run={run} a={a} mass={mass} force={force} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Mass" value={mass} min={1} max={10} onChange={setMass} format={(v) => `${v} kg`} />
        <ValueSlider label="Force" value={force} min={0} max={20} onChange={setForce} format={(v) => `${v} N`} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={go} disabled={force === 0}>
            Run for 2 seconds
          </CheckButton>
          {last && (
            <>
              <Readout label="a = F ÷ m" value={`${round2(last.a)} m/s²`} />
              <Readout label="Speed after 2 s" value={`${round2(last.a * 2)} m/s`} />
              <Readout label="Distance" value={`${round2(last.a * 2)} m`} />
            </>
          )}
        </div>
        <Note>The track has no friction. Newton&apos;s second law: acceleration = force ÷ mass. Try doubling the force, then doubling the mass.</Note>
      </InfoBar>
    </>
  );
}

function NewtonCart({ run, a, mass, force }: { run: number; a: number; mass: number; force: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (run === 0 || !ref.current) return;
    t.current = Math.min(2, t.current + dt);
    ref.current.position.x = Math.min(7.5, -7 + 0.5 * a * t.current * t.current);
  });
  return (
    <group ref={ref} position={[-7, 0.3, 0]}>
      <Box s={[1.2, 0.5, 0.9]} p={[0, 0.4, 0]} c={C.sky} />
      {[
        [-0.4, 0.45],
        [0.4, 0.45],
        [-0.4, -0.45],
        [0.4, -0.45],
      ].map(([x, z], i) => (
        <Cyl key={i} rt={0.15} h={0.08} p={[x!, 0.15, z!]} r={[Math.PI / 2, 0, 0]} c={C.ink} />
      ))}
      <Label text={`${mass} kg`} width={0.8} height={0.3} position={[0, 0.4, 0.46]} bg="transparent" fg="#FFFFFF" />
      {run > 0 && <Arrow length={Math.min(3, force / 6)} color="#16A34A" position={[-0.65 - Math.min(3, force / 6), 0.4, 0]} />}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Puck slide: push a puck so friction stops it inside the target ring.
// ═════════════════════════════════════════════════════════════════════
const CURL_SURF = [
  { label: "ice", mu: 0.05, color: "#E0F2FE" },
  { label: "polished wood", mu: 0.15, color: "#E9C893" },
  { label: "concrete", mu: 0.3, color: "#D6D3D1" },
  { label: "sand", mu: 0.5, color: "#FDE68A" },
];
type CurlRound = {
  surf: (typeof CURL_SURF)[number];
  mass: number;
  dist: number;
};
function makeCurl(): CurlRound[] {
  return Array.from({ length: 10 }, (_, i) => ({
    surf: CURL_SURF[i % 4]!,
    mass: pickOne([1, 2, 4]),
    dist: rnd(5, 13),
  }));
}
const ZONE = 0.6;

export function Curling({ meta, onScore }: GameProps<"curling">) {
  return (
    <Game3DShell meta={meta} icon={Scale} onScore={onScore}>
      {(api) => <CurlPlay api={api} />}
    </Game3DShell>
  );
}

function CurlPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(() => shuffled(makeCurl()));
  const r = rounds[api.round % rounds.length]!;
  const [push, setPush] = useState(10);
  const [tries, setTries] = useState<number[]>([]);
  const [shot, setShot] = useState(0);
  const [sliding, setSliding] = useState(false);
  const [boom, setBoom] = useState(0);
  const answer = useLatest(api.answer);
  useEffect(() => {
    setTries([]);
    setShot(0);
    setSliding(false);
  }, [api.round]);
  const need = r.mass * Math.sqrt(2 * r.surf.mu * G * r.dist);

  const fire = () => {
    if (sliding || api.locked || tries.length >= 3) return;
    setSliding(true);
    setShot((s) => s + 1);
  };
  const onStop = (d: number) => {
    setSliding(false);
    const next = [...tries, d];
    setTries(next);
    if (Math.abs(d - r.dist) <= ZONE) {
      setBoom((b) => b + 1);
      answer.current(true);
    } else if (next.length >= 3) {
      answer.current(false, `A push of about ${round1(need)} N·s would have stopped it on the target. More friction or more mass needs a bigger push.`);
    }
  };
  const v0 = push / r.mass;
  const last = tries[tries.length - 1];

  return (
    <>
      <Scene
        camera={{ position: [0, 5.2, 8.6], fov: 50 }}
        target={[0, 0, 0]}
        bg="#F0F9FF"
        overlay={<PromptCard text={`Stop the ${r.mass} kg puck on the target, ${r.dist} m away, on ${r.surf.label}.`} />}
      >
        <Floor color="#E2E8F0" />
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[17, 0.1, 2.6]} />
          <meshStandardMaterial color={r.surf.color} roughness={r.surf.mu < 0.1 ? 0.05 : 0.9} metalness={r.surf.mu < 0.1 ? 0.2 : 0} />
        </mesh>
        {Array.from({ length: 17 }, (_, i) => (
          <group key={i} position={[-8 + i, 0.11, 1.35]}>
            <Box s={[0.03, 0.02, 0.25]} c={C.ink} />
            {i % 2 === 1 && <Label text={`${i - 1}m`} width={0.6} height={0.25} position={[0, 0.01, 0.35]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />}
          </group>
        ))}
        <group position={[-7 + r.dist, 0.11, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[ZONE - 0.12, ZONE, 40]} />
            <meshBasicMaterial color={C.red} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.2, 24]} />
            <meshBasicMaterial color={C.red} />
          </mesh>
        </group>
        {tries.map((d, i) => (
          <mesh key={i} position={[-7 + d, 0.12, -0.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.12, 16]} />
            <meshBasicMaterial color="#64748B" />
          </mesh>
        ))}
        <Puck key={`${api.round}-${shot}`} go={shot > 0} v0={v0} mu={r.surf.mu} mass={r.mass} onStop={onStop} />
        <Burst trigger={boom} position={[-7 + r.dist, 1, 0]} />
      </Scene>
      <Controls>
        <ValueSlider
          label="Push strength"
          value={push}
          min={1}
          max={60}
          step={0.1}
          onChange={(v) => setPush(Math.round(v * 10) / 10)}
          format={(v) => `${v.toFixed(1)} N·s`}
          disabled={sliding}
        />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <CheckButton onClick={fire} disabled={sliding || tries.length >= 3}>
            {sliding ? "Sliding…" : `Push! (try ${Math.min(3, tries.length + 1)} of 3)`}
          </CheckButton>
          <Readout label="Friction" value={`μ = ${r.surf.mu}`} />
          {last != null && <Readout label="Last try stopped at" value={`${round1(last)} m`} tone={Math.abs(last - r.dist) <= ZONE ? "good" : "bad"} />}
        </div>
        {last != null && Math.abs(last - r.dist) > ZONE && tries.length < 3 && <Note>{last < r.dist ? "Too short: push harder." : "Too far: push more gently."}</Note>}
      </Controls>
    </>
  );
}

function Puck({ go, v0, mu, mass, onStop }: { go: boolean; v0: number; mu: number; mass: number; onStop: (d: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  const st = useRef({ x: 0, v: v0, done: !go });
  const stop = useLatest(onStop);
  useFrame((_, dt) => {
    const s = st.current;
    if (!s.done) {
      const step = Math.min(dt, 0.05) * 1.6;
      s.v = Math.max(0, s.v - mu * G * step);
      s.x += s.v * step;
      if (s.v <= 0 || s.x >= 15.4) {
        s.done = true;
        stop.current(Math.min(s.x, 15.4));
      }
    }
    if (ref.current) {
      ref.current.position.x = -7 + s.x;
      ref.current.rotation.y += s.v * dt * 0.8;
    }
  });
  const r = 0.32 + mass * 0.03;
  return (
    <group ref={ref} position={[-7, 0.1, 0]}>
      <Cyl rt={r} h={0.22} p={[0, 0.11, 0]} c="#475569" />
      <Cyl rt={r * 0.9} h={0.05} p={[0, 0.24, 0]} c={C.orange} />
      <Cyl rt={0.06} h={0.25} p={[0, 0.38, 0]} c="#1E293B" />
    </group>
  );
}
