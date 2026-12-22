"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Atom, Orbit, Zap } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Box, Cone, Cyl, Sph } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round1, round2, useLatest, type V3 } from "./parts";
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
// Gravity lab: free fall on different worlds, launching satellites into
// orbit (or out of Earth's pull), and Kepler's third law.
// ═════════════════════════════════════════════════════════════════════
const WORLDS = {
  earth: { label: "Earth", g: 9.8, ground: "#86EFAC", sky: "#E0F2FE" },
  moon: { label: "Moon", g: 1.6, ground: "#D6D3D1", sky: "#CBD5E1" },
  mars: { label: "Mars", g: 3.7, ground: "#FDBA74", sky: "#FFEDD5" },
  jupiter: { label: "Jupiter", g: 24.8, ground: "#E7C8A0", sky: "#FEF3C7" },
} as const;
type World = keyof typeof WORLDS;
const DROP_M = 20;
const DROP_U = 4;
const fallTime = (g: number) => Math.sqrt((2 * DROP_M) / g);

type GravTab = "fall" | "orbit" | "kepler";

export function GravityLab({ meta, config, onComplete }: SimProps<"gravity">) {
  const goals = [
    ...(config.tabs.includes("fall")
      ? [
          { id: "earth", label: "Drop the ball and the feather on Earth" },
          { id: "moon", label: "Drop them on the Moon and compare the fall time" },
          { id: "mass", label: "Change the mass: does the fall time change?" },
        ]
      : []),
    ...(config.tabs.includes("orbit")
      ? [
          { id: "crash", label: "Launch too slowly: the satellite falls back to Earth" },
          { id: "circle", label: "Put the satellite in a circular orbit" },
          { id: "escape", label: "Launch fast enough to escape Earth's gravity" },
        ]
      : []),
    ...(config.tabs.includes("kepler")
      ? [
          { id: "kepler", label: "Compare T² and r³ for three planets" },
          { id: "newplanet", label: "Put a new planet at 4 AU and find the length of its year" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={Orbit} goals={goals} onComplete={onComplete}>
      {(mark) => <GravityView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function GravityView({ tabs, mark }: { tabs: GravTab[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      <Tabs tabs={tabs} tab={tab} setTab={setTab} names={{ fall: "Free fall", orbit: "Satellite launch", kepler: "Planets and Kepler" }} />
      {tab === "fall" && <FallView mark={mark} />}
      {tab === "orbit" && <OrbitView mark={mark} />}
      {tab === "kepler" && <KeplerView mark={mark} />}
    </>
  );
}

function FallView({ mark }: { mark: (id: string) => void }) {
  const [world, setWorld] = useState<World>("earth");
  const [mass, setMass] = useState(2);
  const [drop, setDrop] = useState(0);
  const [landed, setLanded] = useState<number | null>(null);
  const masses = useRef<Partial<Record<World, Set<number>>>>({});
  const w = WORLDS[world];
  const onLand = (t: number) => {
    setLanded(t);
    if (world === "earth") mark("earth");
    if (world === "moon") mark("moon");
    const s = (masses.current[world] ??= new Set());
    s.add(mass);
    if (s.size >= 2) mark("mass");
  };
  const reset = () => {
    setDrop(0);
    setLanded(null);
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 7.4], fov: 45 }} target={[0, 2.2, 0]} bg={w.sky} fog={false}>
        <Floor color={w.ground} />
        <Label text={`${w.label}: g = ${w.g} m/s²`} width={2.6} height={0.42} position={[0, 5.3, -0.6]} bg="#FFFFFF" fg={C.ink} />
        <mesh position={[0, 2.5, 0]}>
          <cylinderGeometry args={[1.1, 1.1, 5, 40, 1, true]} />
          <meshStandardMaterial color="#E0F2FE" transparent opacity={0.16} side={THREE.DoubleSide} />
        </mesh>
        <Box s={[2.6, 0.12, 0.5]} p={[0, DROP_U + 0.55, 0]} c="#57534E" />
        <Cyl rt={1.15} h={0.1} p={[0, 0.05, 0]} c="#78716C" />
        {[0, 5, 10, 15, 20].map((m) => (
          <group key={m} position={[1.5, 0.1 + (m / DROP_M) * DROP_U, 0]}>
            <Box s={[0.2, 0.03, 0.03]} c={C.ink} />
            <Label text={`${m} m`} width={0.7} height={0.28} position={[0.5, 0, 0]} bg="transparent" fg={C.ink} />
          </group>
        ))}
        <Label text="Vacuum: no air" width={1.5} height={0.3} position={[-1.7, 0.4, 0.6]} bg="#FFFFFF" fg={C.ink} />
        <FallingPair key={`${drop}-${world}-${mass}`} g={w.g} mass={mass} running={drop > 0} onLand={onLand} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(WORLDS) as World[]).map((k) => (
            <Pill
              key={k}
              active={world === k}
              tone="sky"
              onClick={() => {
                setWorld(k);
                reset();
              }}
            >
              {WORLDS[k].label}
            </Pill>
          ))}
        </PillRow>
        <ValueSlider
          label="Mass of ball"
          value={mass}
          min={1}
          max={10}
          onChange={(v) => {
            setMass(v);
            reset();
          }}
          format={(v) => `${v} kg`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton
            onClick={() => {
              setLanded(null);
              setDrop((d) => d + 1);
            }}
          >
            Drop both
          </CheckButton>
          <Readout label="g" value={`${w.g} m/s²`} />
          <Readout label="Weight W = mg" value={`${round1(mass * w.g)} N`} />
          <Readout label="Fall time from 20 m" value={landed === null ? "…" : `${round2(landed)} s`} tone={landed === null ? undefined : "good"} />
        </div>
        <Note>
          With no air, the heavy ball and the light feather land together: every object falls with the same acceleration g, whatever its mass. g = GM/R² depends on the planet&apos;s mass M and
          radius R, so the same ball weighs less on the Moon (W = mg) but its mass does not change.
        </Note>
      </InfoBar>
    </>
  );
}

function FallingPair({ g, mass, running, onLand }: { g: number; mass: number; running: boolean; onLand: (t: number) => void }) {
  const pair = useRef<THREE.Group>(null);
  const t = useRef(0);
  const done = useRef(false);
  const land = useLatest(onLand);
  const top = DROP_U + 0.1;
  const r = 0.12 + mass * 0.018;
  useFrame((_, dt) => {
    if (!running || done.current || !pair.current) return;
    t.current += Math.min(dt, 0.05);
    let y = top - 0.5 * g * t.current ** 2 * (DROP_U / DROP_M);
    if (y <= 0.1) {
      y = 0.1;
      done.current = true;
      land.current(fallTime(g));
    }
    pair.current.position.y = y;
  });
  return (
    <group ref={pair} position={[0, top, 0]}>
      <mesh position={[-0.45, r, 0]} castShadow>
        <sphereGeometry args={[r, 28, 20]} />
        <meshStandardMaterial color="#64748B" metalness={0.6} roughness={0.3} />
      </mesh>
      <group position={[0.45, 0.06, 0]} rotation={[0, 0, 0.25]}>
        <Sph rad={0.12} s={[0.45, 0.08, 1.9]} p={[0, 0.03, 0]} c="#FFFFFF" />
        <Cyl rt={0.01} h={0.5} p={[0, 0.03, 0]} r={[Math.PI / 2, 0, 0]} c="#D6D3D1" />
      </group>
    </group>
  );
}

const GM = 398600; // km³/s², Earth
const RE = 6400; // km
const KM = 1 / 3200; // scene units per km
const WARP = 700;
type Outcome = "crash" | "circle" | "ellipse" | "escape";

function OrbitView({ mark }: { mark: (id: string) => void }) {
  const [h, setH] = useState(400);
  const [v, setV] = useState(7);
  const [launch, setLaunch] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const r = RE + h;
  const vc = Math.sqrt(GM / r);
  const ve = Math.SQRT2 * vc;
  const period = (2 * Math.PI * r) / vc / 60;
  const done = (o: Outcome) => {
    setOutcome(o);
    if (o === "crash" || o === "circle" || o === "escape") mark(o);
  };
  const msg: Record<Outcome, string> = {
    crash: "Too slow: gravity pulls the satellite down faster than it moves sideways, so it falls back to Earth.",
    circle: `Circular orbit! At ${h} km the satellite needs v = √(GM/r) ≈ ${round2(vc)} km/s and goes round once in about ${Math.round(period)} minutes.`,
    ellipse: "An elliptical orbit: the speed is between the crash speed and the escape speed but not exactly the circular speed, so the height keeps changing.",
    escape: `Escape! At or above the escape speed √(2GM/r) ≈ ${round2(ve)} km/s the satellite leaves Earth's gravity for good, like a mission to Mars.`,
  };
  const reset = () => {
    setLaunch(0);
    setOutcome(null);
  };
  return (
    <>
      <Scene camera={{ position: [0, 10.5, 7.5], fov: 45 }} target={[0, 0, 0.6]} bg="#0F172A" fog={false}>
        <Stars />
        <EarthGlobe />
        <OrbitSim key={`${launch}-${h}-${v}`} r0={r} v0={v} running={launch > 0} onDone={done} />
        <Label text={`Launch height ${h} km`} width={2.6} height={0.4} position={[r * KM + 1.6, 0.4, 0.5]} bg="#1E293B" fg="#FFFFFF" billboard />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider
          label="Height"
          value={h}
          min={200}
          max={2000}
          step={100}
          onChange={(x) => {
            setH(x);
            reset();
          }}
          format={(x) => `${x} km`}
        />
        <ValueSlider
          label="Launch speed"
          value={v}
          min={5}
          max={12}
          step={0.1}
          onChange={(x) => {
            setV(round1(x));
            reset();
          }}
          format={(x) => `${x.toFixed(1)} km/s`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton
            onClick={() => {
              setOutcome(null);
              setLaunch((l) => l + 1);
            }}
          >
            Launch
          </CheckButton>
          <Readout label="Orbital speed √(GM/r)" value={`${round2(vc)} km/s`} />
          <Readout label="Escape speed √(2GM/r)" value={`${round2(ve)} km/s`} />
        </div>
        <Note tone={outcome === "circle" || outcome === "escape" ? "good" : outcome === "crash" ? "bad" : "info"}>
          {outcome
            ? msg[outcome]
            : "A satellite is always falling towards Earth, but it moves sideways so fast that it keeps missing. Choose a height and a launch speed, then press Launch. (Time is sped up 700 times.)"}
        </Note>
      </InfoBar>
    </>
  );
}

function Stars() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = 14 + Math.random() * 16;
      p.set([Math.cos(a) * rr, -3 - Math.random() * 6, Math.sin(a) * rr], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.08} color="#FFFFFF" />
    </points>
  );
}

function EarthGlobe() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.15;
  });
  const R = RE * KM;
  // Continents as patches of a slightly larger sphere: [phiStart, phiLength, thetaStart, thetaLength].
  const land: [number, number, number, number][] = [
    [0.2, 1.1, 0.5, 0.9],
    [2.0, 0.9, 1.2, 1.0],
    [3.6, 1.3, 0.4, 0.8],
    [4.9, 0.8, 1.5, 0.9],
    [1.0, 0.7, 1.9, 0.6],
  ];
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[R, 48, 32]} />
        <meshStandardMaterial color="#2563EB" roughness={0.7} />
      </mesh>
      {land.map((l, i) => (
        <mesh key={i}>
          <sphereGeometry args={[R * 1.004, 24, 16, ...l]} />
          <meshStandardMaterial color="#16A34A" roughness={0.9} />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[R * 1.06, 40, 28]} />
        <meshStandardMaterial color="#BAE6FD" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

const TRAIL = 3000;

function OrbitSim({ r0, v0, running, onDone }: { r0: number; v0: number; running: boolean; onDone: (o: Outcome) => void }) {
  const sat = useRef<THREE.Group>(null);
  const s = useRef({ x: r0, z: 0, vx: 0, vz: -v0, ang: 0, rmin: r0, rmax: r0, n: 0, acc: 0, over: false, told: false, gone: false });
  const done = useLatest(onDone);
  const line = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    g.setDrawRange(0, 0);
    return new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#FDBA74" }));
  }, []);
  useEffect(() => () => line.geometry.dispose(), [line]);
  useFrame((_, dtRaw) => {
    const st = s.current;
    if (running && !st.over) {
      const total = Math.min(dtRaw, 0.05) * WARP;
      const n = Math.max(1, Math.ceil(total / 5));
      const dt = total / n;
      for (let i = 0; i < n && !st.over; i++) {
        const r1 = Math.hypot(st.x, st.z);
        const a1 = -GM / r1 ** 3;
        const ax = a1 * st.x;
        const az = a1 * st.z;
        const prev = Math.atan2(st.z, st.x);
        st.x += st.vx * dt + 0.5 * ax * dt * dt;
        st.z += st.vz * dt + 0.5 * az * dt * dt;
        const r2 = Math.hypot(st.x, st.z);
        const a2 = -GM / r2 ** 3;
        st.vx += 0.5 * (ax + a2 * st.x) * dt;
        st.vz += 0.5 * (az + a2 * st.z) * dt;
        let d = Math.atan2(st.z, st.x) - prev;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        st.ang += Math.abs(d);
        st.rmin = Math.min(st.rmin, r2);
        st.rmax = Math.max(st.rmax, r2);
        st.acc += dt;
        if (st.acc > 30 && st.n < TRAIL) {
          st.acc = 0;
          (line.geometry.attributes.position as THREE.BufferAttribute).setXYZ(st.n++, st.x * KM, 0, st.z * KM);
          line.geometry.attributes.position!.needsUpdate = true;
          line.geometry.setDrawRange(0, st.n);
        }
        const energy = 0.5 * (st.vx ** 2 + st.vz ** 2) - GM / r2;
        if (r2 < RE) {
          st.over = true;
          done.current("crash");
        } else if (!st.told && energy >= 0 && r2 > 3 * RE) {
          st.told = true;
          done.current("escape");
        } else if (!st.told && st.ang > Math.PI * 1.05) {
          st.told = true;
          done.current((st.rmax - st.rmin) / st.rmax < 0.03 ? "circle" : "ellipse");
        }
        if (r2 > 16 * RE) {
          st.over = true;
          st.gone = true;
        }
      }
    }
    if (sat.current) {
      sat.current.position.set(st.x * KM, 0, st.z * KM);
      sat.current.visible = !st.gone;
      sat.current.rotation.y = Math.atan2(-st.vz, st.vx);
    }
  });
  return (
    <>
      <primitive object={line} />
      <group ref={sat} position={[r0 * KM, 0, 0]}>
        <Box s={[0.18, 0.14, 0.14]} c="#E5E7EB" />
        <Box s={[0.04, 0.02, 0.5]} p={[0, 0, 0.3]} c="#1D4ED8" />
        <Box s={[0.04, 0.02, 0.5]} p={[0, 0, -0.3]} c="#1D4ED8" />
      </group>
    </>
  );
}

const SOLAR = [
  { id: "mercury", label: "Mercury", r: 0.39, T: 0.24, color: "#A8A29E", size: 0.12 },
  { id: "venus", label: "Venus", r: 0.72, T: 0.62, color: "#FCD34D", size: 0.17 },
  { id: "earth", label: "Earth", r: 1, T: 1, color: "#3B82F6", size: 0.18 },
  { id: "mars", label: "Mars", r: 1.52, T: 1.88, color: "#EF4444", size: 0.14 },
  { id: "jupiter", label: "Jupiter", r: 5.2, T: 11.86, color: "#D6A77A", size: 0.34 },
] as const;
const showR = (au: number) => 2.1 * au ** 0.55;
const YEAR_S = 6;

function KeplerView({ mark }: { mark: (id: string) => void }) {
  const [sel, setSel] = useState<string>("earth");
  const [xr, setXr] = useState(2);
  const seen = useRef(new Set<string>());
  const planets = [...SOLAR.map((p) => ({ ...p })), { id: "x", label: "Planet X", r: xr, T: round2(xr ** 1.5), color: C.green, size: 0.2 }];
  const p = planets.find((q) => q.id === sel)!;
  const pick = (id: string) => {
    setSel(id);
    seen.current.add(id);
    if (seen.current.size >= 3) mark("kepler");
  };
  return (
    <>
      <Scene camera={{ position: [0, 13, 7.5], fov: 45 }} target={[0, 0, 0.6]} bg="#0F172A" fog={false}>
        <Stars />
        <mesh>
          <sphereGeometry args={[0.6, 32, 24]} />
          <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={1.2} />
        </mesh>
        <pointLight intensity={30} distance={30} color="#FFF7ED" />
        <PlanetSystem planets={planets} sel={sel} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {planets.map((q) => (
            <Pill key={q.id} active={sel === q.id} tone="sky" onClick={() => pick(q.id)}>
              {q.label}
            </Pill>
          ))}
        </PillRow>
        <ValueSlider
          label="Planet X distance"
          value={xr}
          min={2}
          max={9}
          onChange={(v) => {
            setXr(v);
            if (v === 4) mark("newplanet");
          }}
          format={(v) => `${v} AU`}
        />
        <div className="flex flex-wrap gap-2">
          <Readout label={`${p.label}: r`} value={`${p.r} AU`} />
          <Readout label="Year T" value={`${p.T} years`} />
          <Readout label="r³" value={round2(p.r ** 3)} />
          <Readout label="T²" value={round2(p.T ** 2)} />
          <Readout label="T² ÷ r³" value={round2(p.T ** 2 / p.r ** 3)} tone="good" />
        </div>
        <Note>
          Kepler&apos;s third law: the square of a planet&apos;s year is proportional to the cube of its distance from the Sun (T² ∝ r³). Measured in years and AU, T² ÷ r³ is about 1 for every planet.
          Newton showed this follows from gravity: F = GMm/r². (Distances are not to scale.)
        </Note>
      </InfoBar>
    </>
  );
}

function PlanetSystem({ planets, sel }: { planets: { id: string; r: number; T: number; color: string; size: number; label: string }[]; sel: string }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const ang = useRef<number[]>(planets.map((_, i) => i * 1.3));
  useFrame((_, dt) => {
    planets.forEach((p, i) => {
      ang.current[i] = (ang.current[i] ?? 0) + (Math.min(dt, 0.05) * 2 * Math.PI) / (p.T * YEAR_S);
      const g = refs.current[i];
      if (g) g.position.set(Math.cos(ang.current[i]!) * showR(p.r), 0, -Math.sin(ang.current[i]!) * showR(p.r));
    });
  });
  return (
    <>
      {planets.map((p, i) => (
        <group key={p.id}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[showR(p.r), sel === p.id ? 0.03 : 0.012, 6, 120]} />
            <meshBasicMaterial color={sel === p.id ? C.orange : "#475569"} />
          </mesh>
          <group
            ref={(g) => {
              refs.current[i] = g;
            }}
          >
            <Sph rad={p.size} c={p.color} />
            {sel === p.id && <Label text={p.label} width={1.3} height={0.32} position={[0, 0.5, 0]} bg="#1E293B" fg="#FFFFFF" billboard />}
          </group>
        </group>
      ))}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Periodic table game: fill an atom's electron shells, and the element
// takes its place in a 3D periodic table (period = shells, group from
// valence electrons).
// ═════════════════════════════════════════════════════════════════════
const ELEMENTS: [string, string][] = [
  ["H", "Hydrogen"],
  ["He", "Helium"],
  ["Li", "Lithium"],
  ["Be", "Beryllium"],
  ["B", "Boron"],
  ["C", "Carbon"],
  ["N", "Nitrogen"],
  ["O", "Oxygen"],
  ["F", "Fluorine"],
  ["Ne", "Neon"],
  ["Na", "Sodium"],
  ["Mg", "Magnesium"],
  ["Al", "Aluminium"],
  ["Si", "Silicon"],
  ["P", "Phosphorus"],
  ["S", "Sulphur"],
  ["Cl", "Chlorine"],
  ["Ar", "Argon"],
  ["K", "Potassium"],
  ["Ca", "Calcium"],
];
export const shellsOf = (z: number) => {
  const out: number[] = [];
  let left = z;
  for (const cap of [2, 8, 8, 2]) {
    if (left <= 0) break;
    const n = Math.min(cap, left);
    out.push(n);
    left -= n;
  }
  return out;
};
export const periodOf = (z: number) => shellsOf(z).length;
export const groupOf = (z: number) => {
  if (z === 2) return 18;
  const v = shellsOf(z).at(-1)!;
  return v <= 2 ? v : v + 10;
};
const FAMILY: Record<string, string> = { He: "#38BDF8", Ne: "#38BDF8", Ar: "#38BDF8", Li: "#F97316", Na: "#F97316", K: "#F97316", Be: "#FDBA74", Mg: "#FDBA74", Ca: "#FDBA74", B: "#FACC15", Si: "#FACC15", Al: "#CBD5E1", F: "#86EFAC", Cl: "#86EFAC" };
const familyColor = (sym: string) => FAMILY[sym] ?? "#22C55E";
const SHELL_NAMES = ["K", "L", "M", "N"] as const;
const SHELL_MAX = [2, 8, 18, 8];
/** Column on the compact board: groups 1 and 2, a gap for groups 3 to 12, then 13 to 18. */
const colOf = (g: number) => (g <= 2 ? g - 1 : g - 10);
const tilePos = (z: number): V3 => [(colOf(groupOf(z)) - 4) * 0.48, 2.25 - (periodOf(z) - 1) * 0.48, 0];

export function PeriodicGame({ meta, onScore }: GameProps<"periodic">) {
  return (
    <Game3DShell meta={meta} icon={Atom} onScore={onScore}>
      {(api) => <PeriodicPlay api={api} />}
    </Game3DShell>
  );
}

function PeriodicPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => shuffled(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, 10));
  const [narrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 640);
  const z = order[api.round % 10]!;
  const place = api.round % 2 === 1;
  const [sym, name] = ELEMENTS[z - 1]!;
  const [shells, setShells] = useState([0, 0, 0, 0]);
  const [placed, setPlaced] = useState<Set<number>>(() => new Set());
  const [boom, setBoom] = useState(0);
  useEffect(() => setShells([0, 0, 0, 0]), [api.round]);
  const want = shellsOf(z);
  const total = shells.reduce((a, b) => a + b, 0);
  const prompt = place ? `Build the atom that belongs in period ${periodOf(z)}, group ${groupOf(z)}` : `Fill the electron shells of ${name} (${sym}, atomic number ${z})`;
  const check = () => {
    if (api.locked) return;
    const got = [...shells];
    while (got.length && got.at(-1) === 0) got.pop();
    const ok = got.length === want.length && got.every((n, i) => n === want[i]);
    if (ok) {
      setPlaced((s) => new Set(s).add(z));
      setBoom((b) => b + 1);
    }
    const v = want.at(-1)!;
    api.answer(
      ok,
      `${name} (Z = ${z}) is ${want.join(", ")}: ${want.length} shell${want.length > 1 ? "s" : ""} put it in period ${periodOf(z)}, and ${v} electron${v > 1 ? "s" : ""} in the outer shell put it in group ${groupOf(z)}.`,
    );
  };
  return (
    <>
      {/* Phones: atom above the table; larger screens: side by side. */}
      <Scene
        camera={narrow ? { position: [0, 2.6, 6.3], fov: 45 } : { position: [-0.6, 2.1, 7.2], fov: 45 }}
        target={narrow ? [0, 2.5, 0] : [-0.6, 1.55, 0]}
        fit={narrow ? 0.8 : undefined}
        bg="#FFF7ED"
        overlay={<PromptCard text={prompt} />}
      >
        <Floor color="#FED7AA" />
        <AtomModel shells={shells} position={narrow ? [0, 4.3, 0.3] : [-3.4, 1.6, 0.3]} />
        <group position={narrow ? [0, -0.2, -0.3] : [1.1, -0.1, -0.3]}>
          <Box s={[4.9, 2.4, 0.1]} p={[0, 1.55, -0.1]} c="#FFFFFF" />
          <Box s={[4.9, 0.12, 0.6]} p={[0, 0.3, 0.1]} c="#C2410C" />
          {[1, 2, 13, 14, 15, 16, 17, 18].map((g) => (
            <Label key={g} text={String(g)} width={0.4} height={0.24} position={[(colOf(g) - 4) * 0.48, 2.62, 0.02]} bg="transparent" fg="#44403C" />
          ))}
          <Label text="3–12" width={0.44} height={0.24} position={[(2 - 4) * 0.48, 1.55, 0.02]} bg="transparent" fg="#A8A29E" />
          {[1, 2, 3, 4].map((p) => (
            <Label key={p} text={`P${p}`} width={0.4} height={0.24} position={[-2.25, 2.25 - (p - 1) * 0.48, 0.02]} bg="transparent" fg="#44403C" />
          ))}
          {ELEMENTS.map(([s], i) => (
            <ElementTile key={s} z={i + 1} sym={s} placed={placed.has(i + 1)} target={place && z === i + 1} />
          ))}
          <Burst trigger={boom} position={tilePos(z)} />
        </group>
      </Scene>
      <Controls>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {SHELL_NAMES.map((n, i) => (
            <ValueSlider key={n} label={`${n} shell`} value={shells[i]!} min={0} max={SHELL_MAX[i]!} onChange={(v) => !api.locked && setShells((s) => s.map((x, k) => (k === i ? v : x)))} />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Readout label="Electrons" value={total} />
          <Readout label="Shells used" value={shells.filter((n) => n > 0).length} />
          <CheckButton onClick={check}>Place it</CheckButton>
        </div>
      </Controls>
    </>
  );
}

function ElementTile({ z, sym, placed, target }: { z: number; sym: string; placed: boolean; target: boolean }) {
  const glow = useRef<THREE.Mesh>(null);
  const lift = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (glow.current) (glow.current.material as THREE.MeshBasicMaterial).opacity = target ? 0.55 + 0.4 * Math.sin(clock.elapsedTime * 5) : 0;
    if (lift.current) lift.current.position.z = THREE.MathUtils.damp(lift.current.position.z, placed ? 0.1 : 0, 6, dt);
  });
  const p = tilePos(z);
  return (
    <group position={p}>
      <mesh ref={glow} position={[0, 0, -0.01]}>
        <boxGeometry args={[0.48, 0.48, 0.04]} />
        <meshBasicMaterial color={C.orange} transparent opacity={0} />
      </mesh>
      <group ref={lift}>
        <Box s={[0.4, 0.4, 0.08]} p={[0, 0, 0.04]} c={placed ? familyColor(sym) : "#D6D3D1"} />
        {placed && <Label text={sym} width={0.36} height={0.3} position={[0, 0.01, 0.09]} bg="transparent" fg={C.ink} />}
        {placed && <Label text={String(z)} width={0.2} height={0.12} position={[-0.11, 0.14, 0.09]} bg="transparent" fg={C.ink} />}
      </group>
    </group>
  );
}

function AtomModel({ shells, position }: { shells: number[]; position: V3 }) {
  const rings = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => {
    rings.current.forEach((g, i) => {
      if (g) g.rotation.z += dt * (0.9 - i * 0.18);
    });
  });
  const total = shells.reduce((a, b) => a + b, 0);
  const used = shells.reduce((u, n, i) => (n > 0 ? i + 1 : u), 0);
  const show = Math.min(4, used + 1);
  return (
    <group position={position} scale={0.75}>
      <Sph rad={0.26} c="#EF4444" />
      <Label text={`${SHELL_NAMES.slice(0, show).join(" ")}`} width={1.6} height={0.3} position={[0, -(0.5 + (show - 1) * 0.32) - 0.35, 0]} bg="transparent" fg="#78716C" />
      <Label text={total ? `${total}+` : "0"} width={0.5} height={0.28} position={[0, 0, 0.3]} bg="transparent" fg="#FFFFFF" />
      {shells.slice(0, show).map((n, i) => {
        const R = 0.5 + i * 0.32;
        return (
          <group key={i}>
            <mesh>
              <torusGeometry args={[R, 0.012, 6, 90]} />
              <meshBasicMaterial color="#A8A29E" />
            </mesh>
            <group
              ref={(g) => {
                rings.current[i] = g;
              }}
            >
              {Array.from({ length: n }, (_, k) => (
                <Sph key={k} rad={0.065} p={[Math.cos((2 * Math.PI * k) / n) * R, Math.sin((2 * Math.PI * k) / n) * R, 0]} c={C.blue} />
              ))}
            </group>
          </group>
        );
      })}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Power grid: run a town for a day on solar, wind, hydro and coal.
// Renewables first, then hydro, then coal; blackouts if supply falls short.
// ═════════════════════════════════════════════════════════════════════
export type PowerPlan = { solar: number; wind: number; hydro: number; coal: number };
export type DayKind = { sun: number; wind: number; hydroCap: number; extraEvening: number };
export const NORMAL_DAY: DayKind = { sun: 1, wind: 1, hydroCap: 250, extraEvening: 0 };
const STEPS = 96;
const DT = 24 / STEPS;
const CAP = { solar: 20, wind: 10, hydro: 30, coal: 30 };
const sunAt = (t: number) => Math.max(0, Math.sin((Math.PI * (t - 6)) / 12));
const windAt = (t: number) => 0.55 + 0.25 * Math.sin((2 * Math.PI * (t - 15)) / 24);
const demandAt = (t: number, d: DayKind) => 40 + 20 * Math.max(0, Math.sin((Math.PI * (t - 7)) / 11)) + (35 + d.extraEvening) * Math.exp(-(((t - 20) / 2) ** 2));
type Step = { t: number; demand: number; solar: number; wind: number; hydro: number; coal: number; unmet: number; sun: number; windF: number };
export type DayResult = { steps: Step[]; co2: number; blackoutHours: number; share: number };

export function simulateDay(p: PowerPlan, d: DayKind = NORMAL_DAY): DayResult {
  let hydroLeft = p.hydro * d.hydroCap;
  let coalE = 0;
  let renewE = 0;
  let supplied = 0;
  let blackout = 0;
  const steps: Step[] = [];
  for (let i = 0; i < STEPS; i++) {
    const t = i * DT;
    const demand = demandAt(t, d);
    const sun = sunAt(t) * d.sun;
    const windF = Math.min(1, windAt(t) * d.wind);
    const solar = Math.min(p.solar * CAP.solar * sun, demand);
    const wind = Math.min(p.wind * CAP.wind * windF, demand - solar);
    let need = demand - solar - wind;
    const hydro = Math.min(need, p.hydro * CAP.hydro, hydroLeft / DT);
    hydroLeft -= hydro * DT;
    need -= hydro;
    const coal = Math.min(need, p.coal * CAP.coal);
    const unmet = need - coal;
    if (unmet > 0.5) blackout += DT;
    coalE += coal * DT;
    renewE += (solar + wind + hydro) * DT;
    supplied += (demand - unmet) * DT;
    steps.push({ t, demand, solar, wind, hydro, coal, unmet, sun, windF });
  }
  return { steps, co2: Math.round(coalE), blackoutHours: blackout, share: supplied ? renewE / supplied : 0 };
}

export type PowerRound = { prompt: string; day: DayKind; noCoal?: boolean; maxCo2?: number; minShare?: number; maxPlants?: number };
export const POWER_ROUNDS: PowerRound[] = [
  { prompt: "A normal day. Keep the lights on all day with no coal at all.", day: NORMAL_DAY, noCoal: true },
  { prompt: "A calm day with almost no wind. Keep the lights on with less than 400 t of CO₂.", day: { ...NORMAL_DAY, wind: 0.15 }, maxCo2: 400 },
  { prompt: "A cloudy monsoon day: weak sun but strong wind. Keep the lights on with no coal.", day: { ...NORMAL_DAY, sun: 0.35, wind: 1.3 }, noCoal: true },
  { prompt: "A drought: each dam can give only 100 MWh today. Keep the lights on with less than 300 t of CO₂.", day: { ...NORMAL_DAY, hydroCap: 100 }, maxCo2: 300 },
  { prompt: "Budget day: build at most 9 plants in all. Keep the lights on with at least 70% renewable energy.", day: NORMAL_DAY, maxPlants: 9, minShare: 0.7 },
  { prompt: "Festival night: evening demand is 25 MW higher. Keep the lights on with less than 200 t of CO₂.", day: { ...NORMAL_DAY, extraEvening: 25 }, maxCo2: 200 },
  { prompt: "A bright summer day. Keep the lights on with at least 85% renewable energy.", day: { ...NORMAL_DAY, sun: 1.15 }, minShare: 0.85 },
  { prompt: "No dams today (repairs). Keep the lights on with less than 450 t of CO₂.", day: { ...NORMAL_DAY, hydroCap: 0 }, maxCo2: 450 },
];
const plants = (p: PowerPlan) => p.solar + p.wind + p.hydro + p.coal;

export function judgeRound(r: PowerRound, p: PowerPlan, res: DayResult): { ok: boolean; why: string } {
  const pct = Math.round(res.share * 100);
  const summary = `Blackout: ${res.blackoutHours} h, CO₂: ${res.co2} t, renewable: ${pct}%.`;
  if (r.maxPlants && plants(p) > r.maxPlants) return { ok: false, why: `Over budget: you built ${plants(p)} plants but only ${r.maxPlants} are allowed.` };
  if (res.blackoutHours > 0) return { ok: false, why: `${summary} The town went dark when supply could not meet demand. Add plants that work at that time of day.` };
  if (r.noCoal && p.coal > 0) return { ok: false, why: `${summary} The challenge was zero coal: remove the coal units.` };
  if (r.maxCo2 !== undefined && res.co2 >= r.maxCo2) return { ok: false, why: `${summary} Too much CO₂: replace some coal with renewables.` };
  if (r.minShare !== undefined && res.share < r.minShare) return { ok: false, why: `${summary} Not enough renewable energy yet.` };
  return { ok: true, why: `${summary} Lights on all day, and the target is met!` };
}

export function PowerGrid(props: SimProps<"power"> | GameProps<"power">) {
  if (props.config.mode === "sim") return <PowerSim {...(props as SimProps<"power">)} />;
  return <PowerGame {...(props as GameProps<"power">)} />;
}

function PowerSim({ meta, onComplete }: SimProps<"power">) {
  const goals = [
    { id: "coal", label: "Run a day on coal alone and see how much CO₂ it makes" },
    { id: "half", label: "Keep the lights on all day with at least half the energy from renewables" },
    { id: "green", label: "Keep the lights on all day with no coal at all" },
  ];
  return (
    <SimShell meta={meta} icon={Zap} goals={goals} onComplete={onComplete}>
      {(mark) => <PowerSimView mark={mark} />}
    </SimShell>
  );
}

function PowerSimView({ mark }: { mark: (id: string) => void }) {
  const [plan, setPlan] = useState<PowerPlan>({ solar: 2, wind: 2, hydro: 0, coal: 2 });
  const [last, setLast] = useState<DayResult | null>(null);
  const finish = (res: DayResult, p: PowerPlan) => {
    setLast(res);
    if (p.coal > 0 && p.solar + p.wind + p.hydro === 0) mark("coal");
    if (res.blackoutHours === 0 && res.share >= 0.5) mark("half");
    if (res.blackoutHours === 0 && p.coal === 0) mark("green");
  };
  return (
    <PowerBoard plan={plan} setPlan={setPlan} day={NORMAL_DAY} seconds={8} onFinish={finish}>
      {(running) => (
        <>
          {last && !running && (
            <div className="flex flex-wrap gap-2">
              <Readout label="Blackout" value={`${last.blackoutHours} h`} tone={last.blackoutHours ? "bad" : "good"} />
              <Readout label="CO₂" value={`${last.co2} t`} tone={last.co2 > 500 ? "bad" : undefined} />
              <Readout label="Renewable" value={`${Math.round(last.share * 100)}%`} tone={last.share >= 0.5 ? "good" : undefined} />
            </div>
          )}
          <Note>
            Solar farms work only in daylight and wind turbines depend on the wind. Hydro dams can be switched on whenever needed, until the water stored in the dam runs out. Coal is always available, but every
            MWh releases about 1 tonne of CO₂, which causes global warming. Demand peaks in the evening, after sunset.
          </Note>
        </>
      )}
    </PowerBoard>
  );
}

function PowerGame({ meta, onScore }: GameProps<"power">) {
  return (
    <Game3DShell meta={meta} icon={Zap} onScore={onScore}>
      {(api) => <PowerPlay api={api} />}
    </Game3DShell>
  );
}

function PowerPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => {
    const s = shuffled(POWER_ROUNDS);
    return Array.from({ length: 10 }, (_, i) => s[i % s.length]!);
  });
  const r = order[api.round % 10]!;
  const [plan, setPlan] = useState<PowerPlan>({ solar: 1, wind: 1, hydro: 0, coal: 2 });
  const finish = (res: DayResult, p: PowerPlan) => {
    const j = judgeRound(r, p, res);
    api.answer(j.ok, j.why);
  };
  return (
    <PowerBoard key={api.round} plan={plan} setPlan={setPlan} day={r.day} seconds={5} onFinish={finish} prompt={r.prompt} locked={api.locked}>
      {() => null}
    </PowerBoard>
  );
}

const SRC = [
  { k: "solar", label: "Solar farms", color: "#FACC15", max: 6 },
  { k: "wind", label: "Wind turbines", color: "#38BDF8", max: 6 },
  { k: "hydro", label: "Hydro dams", color: "#2563EB", max: 2 },
  { k: "coal", label: "Coal units", color: "#57534E", max: 4 },
] as const;

function PowerBoard({
  plan,
  setPlan,
  day,
  seconds,
  onFinish,
  prompt,
  locked,
  children,
}: {
  plan: PowerPlan;
  setPlan: (p: PowerPlan) => void;
  day: DayKind;
  seconds: number;
  onFinish: (r: DayResult, p: PowerPlan) => void;
  prompt?: string;
  locked?: boolean;
  children: (running: boolean) => React.ReactNode;
}) {
  const [res, setRes] = useState<DayResult | null>(null);
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  const ranPlan = useRef(plan);
  const run = () => {
    if (running || locked) return;
    ranPlan.current = plan;
    setRes(simulateDay(plan, day));
    setStep(0);
    setRunning(true);
  };
  const end = () => {
    setRunning(false);
    if (res) onFinish(res, ranPlan.current);
  };
  const cur = res && step >= 0 ? res.steps[step]! : null;
  const hour = cur ? cur.t : 12;
  const shown = running || res ? ranPlan.current : plan;
  const change = (k: keyof PowerPlan, v: number) => {
    if (running || locked) return;
    setPlan({ ...plan, [k]: v });
    setRes(null);
    setStep(-1);
  };
  return (
    <>
      <Scene camera={{ position: [0, 4.6, 6.6], fov: 45 }} target={[0, 0.2, 0]} bg="#E0F2FE" fog={false} fit={1.9} overlay={prompt ? <PromptCard text={prompt} /> : undefined}>
        <SkyTint hour={hour} />
        <Floor color="#BBF7D0" />
        <SunMoon hour={hour} />
        <Town lit={cur ? cur.unmet < 0.5 : true} night={hour < 6.5 || hour > 18} />
        {cur && cur.unmet > 0.5 && <Label text="BLACKOUT" width={1.8} height={0.42} position={[0, 2.4, 0.4]} bg="#991B1B" fg="#FFFFFF" billboard />}
        {Array.from({ length: shown.solar }, (_, i) => (
          <SolarFarm key={`s${i}`} position={[-3.75 + (i % 3) * 0.95, 0, 1.3 + Math.floor(i / 3) * 0.95]} level={cur ? cur.sun : sunAt(hour)} />
        ))}
        {Array.from({ length: shown.wind }, (_, i) => (
          <Turbine key={`w${i}`} position={[-4.4 + i * 0.75, 0, -2.4]} speed={cur ? cur.windF : windAt(hour) * day.wind} />
        ))}
        {Array.from({ length: shown.hydro }, (_, i) => (
          <Dam key={`h${i}`} position={[2.2 + i * 1.7, 0, -2.3]} flowing={!!cur && cur.hydro > 0.5} />
        ))}
        {Array.from({ length: shown.coal }, (_, i) => (
          <CoalPlant key={`c${i}`} position={[3.2 + (i % 2) * 1.05, 0, 1.2 + Math.floor(i / 2) * 1.1]} burning={!!cur && cur.coal > 0.5} />
        ))}
        {running && <DayClock seconds={seconds} onStep={setStep} onEnd={end} />}
      </Scene>
      <Controls>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {SRC.map((s) => (
            <ValueSlider key={s.k} label={s.label} value={plan[s.k]} min={0} max={s.max} onChange={(v) => change(s.k, v)} disabled={running || locked} />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <CheckButton onClick={run} disabled={running || locked}>
            {running ? `Running… ${String(Math.floor(hour)).padStart(2, "0")}:00` : "Run the day"}
          </CheckButton>
          <span className="text-xs text-[#57534E]">
            Each solar farm 20 MW (at noon), wind turbine 10 MW (in full wind), dam 30 MW, coal unit 30 MW.
          </span>
        </div>
        <PowerChart res={res} step={step} />
        {children(running)}
      </Controls>
    </>
  );
}

function PowerChart({ res, step }: { res: DayResult | null; step: number }) {
  const day = useMemo(() => simulateDay({ solar: 0, wind: 0, hydro: 0, coal: 0 }), []);
  const Y = (mw: number) => 100 - mw * 0.8;
  const demand = (res ?? day).steps.map((s, i) => `${i},${Y(s.demand)}`).join(" ");
  const layers: { k: "solar" | "wind" | "hydro" | "coal"; color: string }[] = [
    { k: "solar", color: "#FACC15" },
    { k: "wind", color: "#38BDF8" },
    { k: "hydro", color: "#2563EB" },
    { k: "coal", color: "#57534E" },
  ];
  const upto = res ? res.steps.slice(0, step + 1) : [];
  return (
    <div className="rounded-xl bg-white p-2 ring-1 ring-[#FFEDD5]">
      <svg viewBox="0 0 95 100" preserveAspectRatio="none" className="h-28 w-full" aria-label="Power supply and demand through the day">
        {upto.length > 1 &&
          layers.map((L, li) => {
            const base = (s: Step) => layers.slice(0, li).reduce((a, x) => a + s[x.k], 0);
            const top = upto.map((s, i) => `${i},${Y(base(s) + s[L.k])}`);
            const bottom = upto.map((s, i) => `${i},${Y(base(s))}`).reverse();
            return <polygon key={L.k} points={[...top, ...bottom].join(" ")} fill={L.color} opacity={0.85} />;
          })}
        <polyline points={demand} fill="none" stroke="#1C1917" strokeWidth={0.8} strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex flex-wrap justify-between gap-2 text-[11px] text-[#57534E]">
        <span>00:00</span>
        <span className="flex flex-wrap gap-2">
          {SRC.map((s) => (
            <span key={s.k} className="inline-flex items-center gap-1">
              <span className="inline-block size-2.5 rounded-sm" style={{ background: s.color }} />
              {s.label.split(" ")[0]}
            </span>
          ))}
          <span>- - demand</span>
        </span>
        <span>24:00</span>
      </div>
    </div>
  );
}

function DayClock({ seconds, onStep, onEnd }: { seconds: number; onStep: (n: number) => void; onEnd: () => void }) {
  const t = useRef(0);
  const last = useRef(0);
  const step = useLatest(onStep);
  const end = useLatest(onEnd);
  const ended = useRef(false);
  useFrame((_, dt) => {
    if (ended.current) return;
    t.current += Math.min(dt, 0.1);
    const n = Math.min(STEPS - 1, Math.floor((t.current / seconds) * STEPS));
    if (n !== last.current) {
      last.current = n;
      step.current(n);
    }
    if (t.current >= seconds) {
      ended.current = true;
      end.current();
    }
  });
  return null;
}

const DAY_SKY = new THREE.Color("#E0F2FE");
const NIGHT_SKY = new THREE.Color("#1E293B");
const DUSK_SKY = new THREE.Color("#FDBA74");

function SkyTint({ hour }: { hour: number }) {
  const col = useMemo(() => new THREE.Color(), []);
  useFrame(({ scene }, dt) => {
    const light = sunAt(hour);
    const target = light > 0.25 ? DAY_SKY : light > 0 ? DUSK_SKY.clone().lerp(DAY_SKY, light * 4) : NIGHT_SKY;
    col.copy(target);
    if (scene.background instanceof THREE.Color) scene.background.lerp(col, Math.min(1, dt * 6));
  });
  return null;
}

function SunMoon({ hour }: { hour: number }) {
  const a = (Math.PI * (hour - 6)) / 12;
  const up = hour >= 6 && hour <= 18;
  const b = (Math.PI * (((hour + 12) % 24) - 6)) / 12;
  return up ? (
    <mesh position={[-Math.cos(a) * 7, Math.sin(a) * 5 + 0.5, -6]}>
      <sphereGeometry args={[0.5, 24, 16]} />
      <meshStandardMaterial color="#FACC15" emissive="#F59E0B" emissiveIntensity={1} />
    </mesh>
  ) : (
    <mesh position={[-Math.cos(b) * 7, Math.sin(b) * 5 + 0.5, -6]}>
      <sphereGeometry args={[0.35, 24, 16]} />
      <meshStandardMaterial color="#F1F5F9" emissive="#CBD5E1" emissiveIntensity={0.6} />
    </mesh>
  );
}

function Town({ lit, night }: { lit: boolean; night: boolean }) {
  const houses: V3[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) houses.push([-0.9 + i * 0.9, 0, -0.3 + j * 0.85]);
  const glow = lit && night;
  return (
    <group>
      {houses.map((p, i) => (
        <group key={i} position={p}>
          <Box s={[0.55, 0.45, 0.5]} p={[0, 0.22, 0]} c={["#FED7AA", "#FDE68A", "#FFFFFF"][i % 3]!} />
          <Cone rad={0.45} h={0.32} p={[0, 0.6, 0]} c="#C2410C" seg={4} r={[0, Math.PI / 4, 0]} />
          <mesh position={[0, 0.25, 0.26]}>
            <boxGeometry args={[0.18, 0.16, 0.02]} />
            <meshStandardMaterial color={glow ? "#FDE047" : lit ? "#BAE6FD" : "#334155"} emissive={glow ? "#FACC15" : "#000000"} emissiveIntensity={glow ? 1.2 : 0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function SolarFarm({ position, level }: { position: V3; level: number }) {
  return (
    <group position={position}>
      {[-0.2, 0.2].map((x) =>
        [-0.18, 0.18].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.18, z]} rotation={[-0.5, 0, 0]}>
            <mesh>
              <boxGeometry args={[0.36, 0.03, 0.28]} />
              <meshStandardMaterial color="#1E40AF" emissive="#FACC15" emissiveIntensity={level * 0.18} metalness={0.3} roughness={0.35} />
            </mesh>
          </group>
        )),
      )}
      <Box s={[0.8, 0.04, 0.7]} p={[0, 0.02, 0]} c="#A8A29E" />
    </group>
  );
}

function Turbine({ position, speed }: { position: V3; speed: number }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.z -= dt * speed * 9;
  });
  return (
    <group position={position}>
      <Cyl rt={0.035} rb={0.07} h={1.9} p={[0, 0.95, 0]} c="#CBD5E1" />
      <Box s={[0.14, 0.12, 0.26]} p={[0, 1.92, 0]} c="#64748B" />
      <group ref={rotor} position={[0, 1.92, 0.13]}>
        {[0, 1, 2].map((k) => (
          <group key={k} rotation={[0, 0, (k * 2 * Math.PI) / 3]}>
            <Box s={[0.06, 0.62, 0.02]} p={[0, 0.31, 0]} c="#E2E8F0" />
          </group>
        ))}
        <Sph rad={0.05} c="#CBD5E1" />
      </group>
    </group>
  );
}

function Dam({ position, flowing }: { position: V3; flowing: boolean }) {
  return (
    <group position={position}>
      <Box s={[1.4, 0.75, 0.25]} p={[0, 0.37, 0]} c="#A8A29E" />
      <mesh position={[0, 0.3, -0.6]}>
        <boxGeometry args={[1.4, 0.6, 0.95]} />
        <meshStandardMaterial color="#3B82F6" transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, flowing ? 0.2 : 0.02, 0.4]}>
        <boxGeometry args={[0.4, flowing ? 0.4 : 0.02, 0.5]} />
        <meshStandardMaterial color="#7DD3FC" transparent opacity={flowing ? 0.85 : 0.3} />
      </mesh>
    </group>
  );
}

function CoalPlant({ position, burning }: { position: V3; burning: boolean }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  const ages = useRef([0, 0.33, 0.66]);
  useFrame((_, dt) => {
    ages.current = ages.current.map((a) => (a + dt * 0.6) % 1);
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const a = ages.current[i]!;
      m.visible = burning;
      m.position.set(0.2 + a * 0.3, 1.25 + a * 1.1, 0);
      m.scale.setScalar(0.12 + a * 0.3);
    });
  });
  return (
    <group position={position}>
      <Box s={[0.7, 0.5, 0.6]} p={[0, 0.25, 0]} c="#78716C" />
      <Cyl rt={0.1} rb={0.14} h={1.1} p={[0.2, 0.55, 0]} c="#57534E" />
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            puffs.current[i] = m;
          }}
        >
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#9CA3AF" transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}
