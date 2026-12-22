"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { Apple, Bus, Coins, Dog, Shapes, Sparkles } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { numberName, pickOne, rnd, shuffled, type GameConfig, type ModelName, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, speak, type ActivityProps } from "@/components/activities/kit";
import { Box, Cone, Cyl, Model, Sph } from "./models";
import { CheckButton, Controls, Note, Pill, PillRow, Readout, useLatest, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene, Tree } from "./three-kit";

/** 3D engines for Class 1 Maths: hands-on activities for 5 and 6 year olds. */

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

function Grass({ color = "#BBF7D0" }: { color?: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[30, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

/** Moves a group smoothly towards `to`, with a little hop on the way. */
function Hopper({ to, children, hop = 0.8 }: { to: V3; children: React.ReactNode; hop?: number }) {
  const ref = useRef<THREE.Group>(null);
  const from = useRef(new THREE.Vector3(...to));
  const t = useRef(1);
  const last = useRef(to.join());
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    if (last.current !== to.join()) {
      last.current = to.join();
      from.current.copy(g.position);
      t.current = 0;
    }
    if (t.current < 1) {
      t.current = Math.min(1, t.current + dt * 2.2);
      const k = t.current;
      g.position.lerpVectors(from.current, new THREE.Vector3(...to), k);
      g.position.y += Math.sin(k * Math.PI) * hop;
    }
  });
  return (
    <group ref={ref} position={to}>
      {children}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Puppy Park: position words (on, under, in front of, behind, inside,
// between, left of, right of).
// ═════════════════════════════════════════════════════════════════════
const SPOTS = [
  { id: "on", phrase: "on the table", pos: [0, 0.98, 0] as V3 },
  { id: "under", phrase: "under the table", pos: [0, 0, 0] as V3 },
  { id: "front", phrase: "in front of the table", pos: [0, 0, 1.45] as V3 },
  { id: "behind", phrase: "behind the table", pos: [0, 0, -1.45] as V3 },
  { id: "inside", phrase: "inside the box", pos: [-2.9, 0.08, 0] as V3 },
  { id: "between", phrase: "between the box and the table", pos: [-1.45, 0, 0.2] as V3 },
  { id: "left", phrase: "to the left of the tree", pos: [1.75, 0, 0.2] as V3 },
  { id: "right", phrase: "to the right of the tree", pos: [3.95, 0, 0.2] as V3 },
];
type SpotId = (typeof SPOTS)[number]["id"];

function Park({ dog, onSpot, glow }: { dog: V3; onSpot: (id: SpotId) => void; glow?: SpotId | null }) {
  return (
    <>
      <Grass />
      {/* table */}
      <Box s={[1.9, 0.12, 1.15]} p={[0, 0.92, 0]} c="#B45309" />
      {[-0.82, 0.82].flatMap((x) => [-0.48, 0.48].map((z) => <Box key={`${x}${z}`} s={[0.1, 0.9, 0.1]} p={[x, 0.45, z]} c="#92400E" />))}
      {/* open box */}
      <group position={[-2.9, 0, 0]}>
        <Box s={[1.4, 0.06, 1.4]} p={[0, 0.03, 0]} c="#D6A77A" />
        <Box s={[1.4, 0.62, 0.06]} p={[0, 0.31, 0.68]} c="#C08A55" />
        <Box s={[1.4, 0.62, 0.06]} p={[0, 0.31, -0.68]} c="#C08A55" />
        <Box s={[0.06, 0.62, 1.4]} p={[0.68, 0.31, 0]} c="#C08A55" />
        <Box s={[0.06, 0.62, 1.4]} p={[-0.68, 0.31, 0]} c="#C08A55" />
      </group>
      <Tree position={[2.85, 0, -0.2]} scale={1.15} />
      {SPOTS.map((s) => (
        <mesh
          key={s.id}
          position={[s.pos[0], s.pos[1] + 0.02, s.pos[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onSpot(s.id);
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <circleGeometry args={[0.36, 32]} />
          <meshStandardMaterial color={glow === s.id ? C.green : C.orange} transparent opacity={0.55} />
        </mesh>
      ))}
      <Hopper to={dog}>
        <Model name="dog" scale={0.62} rotation={[0, -0.5, 0]} />
      </Hopper>
    </>
  );
}

export function PositionPark(props: SimProps<"position"> | GameProps<"position">) {
  if (props.config.mode === "sim") return <PositionSim {...(props as SimProps<"position">)} />;
  return <PositionGame {...(props as GameProps<"position">)} />;
}

function PositionSim({ meta, onComplete }: SimProps<"position">) {
  const goals = [
    { id: "onunder", label: "Put the puppy on the table, then under it" },
    { id: "frontback", label: "Put the puppy in front of the table, then behind it" },
    { id: "inside", label: "Put the puppy inside the box" },
    { id: "leftright", label: "Put the puppy to the left of the tree, then to the right" },
  ];
  return (
    <SimShell meta={meta} icon={Dog} goals={goals} onComplete={onComplete}>
      {(mark) => <PositionLab mark={mark} />}
    </SimShell>
  );
}

function PositionLab({ mark }: { mark: (id: string) => void }) {
  const [at, setAt] = useState<SpotId>("front");
  const tried = useRef(new Set<SpotId>());
  const spot = SPOTS.find((s) => s.id === at)!;
  const go = (id: SpotId) => {
    setAt(id);
    const s = SPOTS.find((x) => x.id === id)!;
    speak(`The puppy is ${s.phrase}.`);
    const t = tried.current;
    t.add(id);
    if (t.has("on") && t.has("under")) mark("onunder");
    if (t.has("front") && t.has("behind")) mark("frontback");
    if (t.has("inside")) mark("inside");
    if (t.has("left") && t.has("right")) mark("leftright");
  };
  return (
    <>
      <Scene camera={{ position: [0.2, 3.4, 5.8], fov: 46 }} target={[0.2, 0.5, 0]} bg="#F0FDF4" fit={1.45}>
        <Park dog={spot.pos} onSpot={go} glow={at} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <p className="text-center text-lg font-bold text-[#1C1917] sm:text-xl">The puppy is {spot.phrase}.</p>
        <PillRow className="justify-center">
          {SPOTS.map((s) => (
            <Pill key={s.id} active={at === s.id} onClick={() => go(s.id)}>
              {s.phrase.replace(/ the (table|box|tree)$/, "").replace("between the box and the table", "between")}
            </Pill>
          ))}
        </PillRow>
        <Note>Tap an orange spot in the park, or a word, and the puppy hops there. Say the sentence out loud.</Note>
      </InfoBar>
    </>
  );
}

function PositionGame({ meta, onScore }: GameProps<"position">) {
  return (
    <Game3DShell meta={meta} icon={Dog} onScore={onScore}>
      {(api) => <PositionPlay api={api} />}
    </Game3DShell>
  );
}

function PositionPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => {
    const s = shuffled(SPOTS);
    return Array.from({ length: 10 }, (_, i) => s[i % s.length]!);
  });
  const target = order[api.round % 10]!;
  const [at, setAt] = useState<SpotId | null>(null);
  const [boom, setBoom] = useState(0);
  const start: V3 = [5.6, 0, 2.4];
  useEffect(() => setAt(null), [api.round]);
  const go = (id: SpotId) => {
    if (api.locked) return;
    setAt(id);
    const ok = id === target.id;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, `That is ${SPOTS.find((s) => s.id === id)!.phrase}. Find the spot ${target.phrase}.`);
  };
  const pos = at ? SPOTS.find((s) => s.id === at)!.pos : start;
  return (
    <Scene camera={{ position: [0.2, 3.4, 5.8], fov: 46 }} target={[0.2, 0.5, 0]} bg="#F0FDF4" fit={1.45} overlay={<PromptCard text={`Put the puppy ${target.phrase}`} />}>
      <Park dog={pos} onSpot={go} />
      <Burst trigger={boom} position={[pos[0], pos[1] + 1.2, pos[2]]} />
    </Scene>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Roll or slide ramp: curved surfaces roll, flat faces slide.
// ═════════════════════════════════════════════════════════════════════
const RAMP_OBJECTS = {
  ball: { label: "Ball", shape: "Sphere", rolls: true, why: "A ball is a sphere: it is curved all over, so it rolls." },
  dice: { label: "Dice", shape: "Cube", rolls: false, why: "A dice is a cube: its faces are flat, so it slides." },
  can: { label: "Tin can", shape: "Cylinder", rolls: true, why: "A can is a cylinder: lying on its curved side, it rolls." },
  brick: { label: "Brick", shape: "Cuboid", rolls: false, why: "A brick is a cuboid: its faces are flat, so it slides." },
  cap: { label: "Party cap", shape: "Cone", rolls: true, why: "A cone has a curved side, so it rolls, but round in a curve." },
  book: { label: "Book", shape: "Cuboid", rolls: false, why: "A book is a cuboid with flat faces, so it slides." },
} as const;
type RampKey = keyof typeof RAMP_OBJECTS;
const RAMP_A: V3 = [-3, 2.1, 0];
const RAMP_B: V3 = [1.2, 0.15, 0];
const RAMP_ANGLE = Math.atan2(RAMP_A[1] - RAMP_B[1], RAMP_B[0] - RAMP_A[0]);

function RampObject({ k }: { k: RampKey }) {
  switch (k) {
    case "ball":
      return (
        <group>
          <Sph rad={0.3} c={C.red} />
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.3, 0.035, 8, 32]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        </group>
      );
    case "dice":
      return (
        <group>
          <Box s={[0.5, 0.5, 0.5]} c="#FFFFFF" />
          {[
            [0, 0, 0.26],
            [0.12, 0.12, 0.26],
            [-0.12, -0.12, 0.26],
          ].map((p, i) => (
            <Sph key={i} rad={0.045} p={p as V3} c={C.ink} />
          ))}
        </group>
      );
    case "can":
      return (
        <group rotation={[Math.PI / 2, 0, 0]}>
          <Cyl rt={0.26} h={0.7} c="#94A3B8" />
          <Cyl rt={0.265} h={0.36} c={C.green} />
        </group>
      );
    case "brick":
      return <Box s={[0.75, 0.32, 0.4]} c="#B91C1C" />;
    case "cap":
      return (
        <group rotation={[0, 0, Math.PI / 2 + 0.25]}>
          <Cone rad={0.28} h={0.7} c={C.purple} />
          <Sph rad={0.06} p={[0, 0.37, 0]} c={C.yellow} />
        </group>
      );
    default:
      return (
        <group>
          <Box s={[0.7, 0.16, 0.5]} c={C.blue} />
          <Box s={[0.66, 0.12, 0.46]} p={[0.03, 0, 0]} c="#F8FAFC" />
        </group>
      );
  }
}

function RampRun({ k, run, onDone }: { k: RampKey; run: number; onDone: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const s = useRef({ d: 0, v: 0, done: false });
  const done = useLatest(onDone);
  const o = RAMP_OBJECTS[k];
  const len = Math.hypot(RAMP_B[0] - RAMP_A[0], RAMP_B[1] - RAMP_A[1]);
  const lift = k === "ball" || k === "can" || k === "cap" ? 0.3 : k === "dice" ? 0.25 : k === "brick" ? 0.16 : 0.08;
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const st = s.current;
    const g = ref.current;
    if (!g) return;
    if (run > 0 && !st.done) {
      const acc = o.rolls ? 3.2 : 1.9;
      const onRamp = st.d < len;
      st.v = Math.max(0, st.v + (onRamp ? acc : o.rolls ? -0.35 : -2.6) * dt);
      st.d += st.v * dt;
      if (!onRamp && st.v <= 0.01) {
        st.done = true;
        done.current();
      }
      if (st.d > len + 4.5) {
        st.done = true;
        done.current();
      }
    }
    const d = st.d;
    let x: number;
    let y: number;
    if (d < len) {
      x = RAMP_A[0] + Math.cos(RAMP_ANGLE) * d;
      y = RAMP_A[1] - Math.sin(RAMP_ANGLE) * d;
      g.rotation.z = -RAMP_ANGLE;
    } else {
      x = RAMP_B[0] + (d - len);
      y = RAMP_B[1];
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, 0, 8, dt);
    }
    const zDrift = k === "cap" ? Math.sin(Math.min(d, len + 3) * 0.6) * 0.8 : 0;
    g.position.set(x, y, zDrift);
    if (inner.current && o.rolls) inner.current.rotation.z = -d / 0.3;
  });
  return (
    <group ref={ref} position={RAMP_A}>
      <group position={[0, lift, 0]}>
        <group ref={inner}>
          <RampObject k={k} />
        </group>
      </group>
    </group>
  );
}

export function RollSlide({ meta, onComplete }: SimProps<"rollslide">) {
  const goals = [
    { id: "roll", label: "Test three objects that roll" },
    { id: "slide", label: "Test two objects that slide" },
    { id: "guess", label: "Make three correct guesses before letting go" },
  ];
  return (
    <SimShell meta={meta} icon={Shapes} goals={goals} onComplete={onComplete}>
      {(mark) => <RollSlideLab mark={mark} />}
    </SimShell>
  );
}

function RollSlideLab({ mark }: { mark: (id: string) => void }) {
  const [k, setK] = useState<RampKey>("ball");
  const [guess, setGuess] = useState<"roll" | "slide" | null>(null);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const rolled = useRef(new Set<RampKey>());
  const slid = useRef(new Set<RampKey>());
  const right = useRef(0);
  const o = RAMP_OBJECTS[k];
  const pick = (key: RampKey) => {
    setK(key);
    setGuess(null);
    setRun(0);
    setResult(null);
  };
  const done = () => {
    (o.rolls ? rolled : slid).current.add(k);
    if (rolled.current.size >= 3) mark("roll");
    if (slid.current.size >= 2) mark("slide");
    const ok = guess !== null && (guess === "roll") === o.rolls;
    if (ok) right.current++;
    if (right.current >= 3) mark("guess");
    const text = `${o.label}: it ${o.rolls ? "rolls" : "slides"}! ${o.why}${guess ? (ok ? " Your guess was right." : " Your guess was not right this time.") : ""}`;
    setResult(text);
    speak(text);
  };
  return (
    <>
      <Scene camera={{ position: [-0.5, 2.6, 7.2], fov: 46 }} target={[-0.5, 1, 0]} bg="#FFF7ED">
        <Grass color="#FED7AA" />
        <group position={[(RAMP_A[0] + RAMP_B[0]) / 2, (RAMP_A[1] + RAMP_B[1]) / 2 - 0.08, 0]} rotation={[0, 0, -RAMP_ANGLE]}>
          <Box s={[Math.hypot(RAMP_B[0] - RAMP_A[0], RAMP_B[1] - RAMP_A[1]) + 0.3, 0.12, 1.6]} c="#D6A77A" />
        </group>
        <Box s={[0.4, 2.1, 1.6]} p={[RAMP_A[0] - 0.15, 1.05, 0]} c="#B45309" />
        <RampRun key={`${k}-${run}`} k={k} run={run} onDone={done} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow className="justify-center">
          {(Object.keys(RAMP_OBJECTS) as RampKey[]).map((key) => (
            <Pill key={key} active={k === key} onClick={() => pick(key)}>
              {RAMP_OBJECTS[key].label}
            </Pill>
          ))}
        </PillRow>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm font-bold">Your guess:</span>
          <Pill active={guess === "roll"} tone="green" onClick={() => !run && setGuess("roll")}>
            It will roll
          </Pill>
          <Pill active={guess === "slide"} tone="sky" onClick={() => !run && setGuess("slide")}>
            It will slide
          </Pill>
          <CheckButton onClick={() => !run && setRun(1)} disabled={run > 0}>
            Let go!
          </CheckButton>
          {run > 0 && (
            <Pill onClick={() => pick(k)} tone="ink">
              Try again
            </Pill>
          )}
        </div>
        <Note tone={result ? "good" : "info"}>{result ?? `Pick an object, guess what it will do, then let it go. Shape: ${o.shape}.`}</Note>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Shape sorter: real objects fly into the bin of their 3D shape.
// ═════════════════════════════════════════════════════════════════════
const SOLIDS = ["sphere", "cube", "cuboid", "cylinder", "cone"] as const;
type Solid = (typeof SOLIDS)[number];
const SOLID_NAME: Record<Solid, string> = { sphere: "Sphere", cube: "Cube", cuboid: "Cuboid", cylinder: "Cylinder", cone: "Cone" };
const THINGS: { name: string; solid: Solid; draw: () => React.ReactNode }[] = [
  {
    name: "football",
    solid: "sphere",
    draw: () => (
      <>
        <Sph rad={0.42} c="#FFFFFF" />
        <Sph rad={0.12} p={[0, 0.2, 0.35]} c={C.ink} />
        <Sph rad={0.12} p={[0.3, -0.12, 0.25]} c={C.ink} />
        <Sph rad={0.12} p={[-0.3, -0.1, 0.25]} c={C.ink} />
      </>
    ),
  },
  {
    name: "orange",
    solid: "sphere",
    draw: () => (
      <>
        <Sph rad={0.4} c={C.orange} />
        <Sph rad={0.08} p={[0, 0.4, 0]} c={C.green} s={[1.4, 0.5, 0.8]} />
      </>
    ),
  },
  {
    name: "dice",
    solid: "cube",
    draw: () => (
      <>
        <Box s={[0.7, 0.7, 0.7]} c="#FFFFFF" />
        <Sph rad={0.07} p={[0, 0, 0.36]} c={C.red} />
        <Sph rad={0.06} p={[0.2, 0.2, 0.36]} c={C.ink} />
        <Sph rad={0.06} p={[-0.2, -0.2, 0.36]} c={C.ink} />
      </>
    ),
  },
  {
    name: "toy block",
    solid: "cube",
    draw: () => (
      <>
        <Box s={[0.7, 0.7, 0.7]} c={C.yellow} />
        <Box s={[0.5, 0.5, 0.02]} p={[0, 0, 0.36]} c={C.sky} />
      </>
    ),
  },
  {
    name: "gift box",
    solid: "cuboid",
    draw: () => (
      <>
        <Box s={[1.0, 0.55, 0.6]} c={C.pink} />
        <Box s={[0.12, 0.57, 0.62]} c={C.yellow} />
      </>
    ),
  },
  { name: "brick", solid: "cuboid", draw: () => <Box s={[1.0, 0.4, 0.5]} c="#B91C1C" /> },
  {
    name: "book",
    solid: "cuboid",
    draw: () => (
      <>
        <Box s={[0.9, 0.18, 0.65]} c={C.blue} />
        <Box s={[0.86, 0.14, 0.62]} p={[0.03, 0, 0]} c="#F8FAFC" />
      </>
    ),
  },
  {
    name: "tin can",
    solid: "cylinder",
    draw: () => (
      <>
        <Cyl rt={0.32} h={0.8} c="#94A3B8" />
        <Cyl rt={0.325} h={0.4} c={C.red} />
      </>
    ),
  },
  {
    name: "drum",
    solid: "cylinder",
    draw: () => (
      <>
        <Cyl rt={0.45} h={0.55} c={C.red} />
        <Cyl rt={0.46} h={0.06} p={[0, 0.28, 0]} c="#F8FAFC" />
      </>
    ),
  },
  {
    name: "candle",
    solid: "cylinder",
    draw: () => (
      <>
        <Cyl rt={0.16} h={0.9} c="#FDE68A" />
        <Cone rad={0.06} h={0.18} p={[0, 0.55, 0]} c={C.orange} />
      </>
    ),
  },
  {
    name: "party cap",
    solid: "cone",
    draw: () => (
      <>
        <Cone rad={0.38} h={0.9} c={C.purple} />
        <Sph rad={0.07} p={[0, 0.47, 0]} c={C.yellow} />
      </>
    ),
  },
  {
    name: "traffic cone",
    solid: "cone",
    draw: () => (
      <>
        <Cone rad={0.38} h={0.9} c={C.orange} />
        <Cyl rt={0.24} rb={0.29} h={0.12} p={[0, -0.05, 0]} c="#FFFFFF" />
      </>
    ),
  },
];

function SolidModel({ s, color }: { s: Solid; color: string }) {
  if (s === "sphere") return <Sph rad={0.3} c={color} />;
  if (s === "cube") return <Box s={[0.5, 0.5, 0.5]} c={color} />;
  if (s === "cuboid") return <Box s={[0.75, 0.38, 0.4]} c={color} />;
  if (s === "cylinder") return <Cyl rt={0.24} h={0.55} c={color} />;
  return <Cone rad={0.3} h={0.6} c={color} />;
}

export function ShapeSorter({ meta, onScore }: GameProps<"shapematch">) {
  return (
    <Game3DShell meta={meta} icon={Shapes} onScore={onScore}>
      {(api) => <ShapeSorterPlay api={api} />}
    </Game3DShell>
  );
}

function ShapeSorterPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => shuffled(THINGS).slice(0, 10));
  const thing = order[api.round % order.length]!;
  const [sent, setSent] = useState<Solid | null>(null);
  const [boom, setBoom] = useState(0);
  useEffect(() => setSent(null), [api.round]);
  const binX = (s: Solid) => (SOLIDS.indexOf(s) - 2) * 1.55;
  const send = (s: Solid) => {
    if (api.locked) return;
    setSent(s);
    const ok = s === thing.solid;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, `A ${thing.name} is shaped like a ${SOLID_NAME[thing.solid].toLowerCase()}.`);
  };
  const to: V3 = sent ? [binX(sent), 0.9, 1.1] : [0, 2.55, 0];
  return (
    <>
      <Scene camera={{ position: [0, 3.3, 7.2], fov: 46 }} target={[0, 1.3, 0]} bg="#FFF7ED" fit={1.7} overlay={<PromptCard text={`Which shape is the ${thing.name}? Tap its bin.`} />}>
        <Grass color="#FED7AA" />
        <Cyl rt={0.55} rb={0.65} h={1.8} p={[0, 0.9, -0.6]} c="#E7D3B8" />
        <Hopper to={to} hop={1.2}>
          <group scale={sent ? 0.6 : 1}>{thing.draw()}</group>
        </Hopper>
        {SOLIDS.map((s, i) => (
          <group
            key={s}
            position={[binX(s), 0, 1.1]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              send(s);
            }}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <Cyl rt={0.62} rb={0.5} h={0.7} p={[0, 0.35, 0]} c={["#FDBA74", "#86EFAC", "#7DD3FC", "#F9A8D4", "#FDE68A"][i]!} />
            <group position={[0, 1.15, 0]}>
              <SolidModel s={s} color={["#EA580C", "#16A34A", "#0284C7", "#DB2777", "#CA8A04"][i]!} />
            </group>
            <Label text={SOLID_NAME[s]} width={1.3} height={0.32} position={[0, 0.35, 0.66]} bg="#FFFFFF" fg={C.ink} />
          </group>
        ))}
        <Burst trigger={boom} position={sent ? [binX(sent), 1.6, 1.1] : [0, 2, 0]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          {SOLIDS.map((s) => (
            <Pill key={s} onClick={() => send(s)}>
              {SOLID_NAME[s]}
            </Pill>
          ))}
        </PillRow>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Ten-frame tray: build numbers to 10; add with two colours; take away.
// ═════════════════════════════════════════════════════════════════════
const DOTS = ["", "•", "••", "•••", "••••", "•••••", "••••• •", "••••• ••", "••••• •••", "••••• ••••", "••••• •••••"];
const cellPos = (i: number): V3 => [(i % 5) * 0.9 - 1.8, 0.32, i < 5 ? -0.45 : 0.45];

function TenFrameTray({ counters, removing }: { counters: ("red" | "yellow")[]; removing?: number }) {
  return (
    <group position={[0, 0.6, 0]}>
      <Box s={[4.9, 0.18, 2.1]} p={[0, 0, 0]} c="#FFFFFF" />
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[cellPos(i)[0], 0.1, cellPos(i)[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.33, 0.39, 32]} />
          <meshStandardMaterial color="#FDBA74" />
        </mesh>
      ))}
      {counters.map((c, i) => (
        <Hopper key={i} to={cellPos(i)} hop={0.4}>
          <Sph rad={0.32} c={c === "red" ? C.red : C.yellow} />
        </Hopper>
      ))}
      {removing !== undefined && <Burst trigger={removing} position={[0, 0.8, 0]} colors={[C.red, C.yellow]} />}
    </group>
  );
}

export function TenFrame({ meta, config, onComplete }: SimProps<"tenframe">) {
  const goals =
    config.mode === "build"
      ? [
          { id: "five", label: "Make 5: one full row" },
          { id: "eight", label: "Make 8" },
          { id: "ten", label: "Make 10: a full frame" },
          { id: "zero", label: "Take them all away to make 0" },
        ]
      : [
          { id: "sum", label: "Show 3 + 4 with red and yellow counters" },
          { id: "pair", label: "Find two numbers that make 10" },
          { id: "take", label: "Make 9, then take 3 away" },
        ];
  return (
    <SimShell meta={meta} icon={Apple} goals={goals} onComplete={onComplete}>
      {(mark) => <TenFrameLab mode={config.mode} mark={mark} />}
    </SimShell>
  );
}

function TenFrameLab({ mode, mark }: { mode: "build" | "addsub"; mark: (id: string) => void }) {
  const [counters, setCounters] = useState<("red" | "yellow")[]>([]);
  const [taken, setTaken] = useState(0);
  const [puff, setPuff] = useState(0);
  const was = useRef(0);
  const n = counters.length;
  const red = counters.filter((c) => c === "red").length;
  const yellow = n - red;
  useEffect(() => {
    if (mode === "build") {
      if (n === 5) mark("five");
      if (n === 8) mark("eight");
      if (n === 10) mark("ten");
      if (n === 0 && was.current > 0) mark("zero");
    } else {
      if (taken === 0 && red === 3 && yellow === 4) mark("sum");
      if (taken === 0 && red > 0 && yellow > 0 && n === 10) mark("pair");
      if (n + taken === 9 && taken === 3) mark("take");
    }
    if (n > 0) was.current = n;
  }, [n, red, yellow, taken, mode, mark]);
  const add = (c: "red" | "yellow") => {
    if (n >= 10) return;
    const next = [...counters, c];
    setCounters(next);
    setTaken(0);
    speak(numberName(next.length));
  };
  const take = () => {
    if (!n) return;
    setCounters((cs) => cs.slice(0, -1));
    setTaken((t) => t + 1);
    setPuff((p) => p + 1);
    speak(numberName(n - 1));
  };
  const sentence = mode === "addsub" ? (taken > 0 ? `${n + taken} − ${taken} = ${n}` : yellow > 0 ? `${red} + ${yellow} = ${n}` : `${n}`) : `${n}`;
  return (
    <>
      <Scene camera={{ position: [0, 4.6, 4.6], fov: 46 }} target={[0, 0.6, 0]} bg="#FFF7ED">
        <Grass color="#FED7AA" />
        <TenFrameTray counters={counters} removing={puff} />
        <Label text={sentence} width={2.6} height={0.7} position={[0, 2.2, -1.2]} bg="#FFFFFF" fg={C.ink} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {mode === "build" ? (
            <CheckButton onClick={() => add("red")} disabled={n >= 10}>
              Add a counter
            </CheckButton>
          ) : (
            <>
              <CheckButton onClick={() => add("red")} disabled={n >= 10}>
                Add red
              </CheckButton>
              <CheckButton onClick={() => add("yellow")} disabled={n >= 10} className="from-[#CA8A04] to-[#EAB308] shadow-[0_4px_0_#854D0E]">
                Add yellow
              </CheckButton>
            </>
          )}
          <Pill onClick={take} disabled={!n} tone="ink">
            Take one away
          </Pill>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Readout label="Number" value={n} />
          <Readout label="In words" value={numberName(n)} />
          <Readout label="Dots" value={DOTS[n] || "none"} />
          {n < 10 && <Readout label="Empty spaces" value={10 - n} />}
        </div>
        <Note>
          {mode === "build"
            ? "A ten frame has two rows of five. A full row is 5 and a full frame is 10. Count the empty spaces to see how many more make 10."
            : "Red counters plus yellow counters make the total. Taking away makes the number smaller. Fill the frame with two colours to find pairs that make 10."}
        </Note>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Feed the animals: count out exactly the right number.
// ═════════════════════════════════════════════════════════════════════
const ANIMALS: { name: string; model: ModelName; food: ModelName; foodName: string }[] = [
  { name: "cow", model: "cow", food: "apple", foodName: "apples" },
  { name: "cat", model: "cat", food: "fish", foodName: "fish" },
  { name: "dog", model: "dog", food: "apple", foodName: "apples" },
  { name: "sheep", model: "sheep", food: "mango", foodName: "mangoes" },
  { name: "hen", model: "hen", food: "mango", foodName: "mangoes" },
];
/** "apples" → "apple", "mangoes" → "mango" ("fish" stays). */
const one = (plural: string) => plural.replace(/oes$/, "o").replace(/s$/, "");
type FeedRound = { prompt: string; want: number; a: (typeof ANIMALS)[number] };

function feedRounds(max: number): FeedRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = pickOne(ANIMALS);
    const want = rnd(1, max);
    switch (i % 4) {
      case 1:
        return { prompt: `Give the ${a.name} ${numberName(want)} ${want === 1 ? one(a.foodName) : a.foodName}`, want, a };
      case 2: {
        const b = rnd(1, max - 1);
        return { prompt: `Give the ${a.name} one more than ${b}`, want: b + 1, a };
      }
      case 3: {
        const b = rnd(2, max);
        return { prompt: `Give the ${a.name} one less than ${b}`, want: b - 1, a };
      }
      default:
        return { prompt: `Give the ${a.name} ${want} ${want === 1 ? one(a.foodName) : a.foodName}`, want, a };
    }
  });
}

export function FeedGame({ meta, config, onScore }: GameProps<"feed">) {
  return (
    <Game3DShell meta={meta} icon={Apple} onScore={onScore}>
      {(api) => <FeedPlay api={api} max={config.max} />}
    </Game3DShell>
  );
}

function FeedPlay({ api, max }: { api: GameApi; max: number }) {
  const [rounds] = useState(() => feedRounds(max));
  const r = rounds[api.round % 10]!;
  const [inBasket, setIn] = useState<boolean[]>(() => Array(10).fill(false));
  const [fed, setFed] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setIn(Array(10).fill(false));
    setFed(false);
  }, [api.round]);
  const count = inBasket.filter(Boolean).length;
  const toggle = (i: number) => {
    if (api.locked || i < 0) return;
    setIn((b) => b.map((x, k) => (k === i ? !x : x)));
  };
  const feed = () => {
    if (api.locked) return;
    setFed(true);
    const ok = count === r.want;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, `You gave ${count}. The ${r.a.name} wanted ${r.want}.`);
  };
  const shelf = (i: number): V3 => [-2.6 + (i % 5) * 0.62, 1.02, i < 5 ? -0.2 : 0.45];
  const basket = (k: number): V3 => [1.75 + (k % 4) * 0.36 - 0.54, 0.5 + Math.floor(k / 4) * 0.32, 1.25 + (k % 2) * 0.1];
  let slot = 0;
  return (
    <>
      <Scene camera={{ position: [0, 3.6, 7], fov: 46 }} target={[0, 0.9, 0]} bg="#F0FDF4" overlay={<PromptCard text={r.prompt} />}>
        <Grass />
        <Box s={[3.6, 0.1, 1.4]} p={[-1.35, 0.82, 0.12]} c="#B45309" />
        {[-2.95, 0.25].map((x) => (
          <Box key={x} s={[0.1, 0.8, 1.2]} p={[x, 0.4, 0.12]} c="#92400E" />
        ))}
        <Cyl rt={0.85} rb={0.6} h={0.5} p={[1.75, 0.25, 1.3]} c="#D6A77A" />
        <group position={[2.6, 0, -0.6]}>
          <Hopper to={fed && count === r.want ? [0, 0.6, 0] : [0, 0, 0]} hop={0.6}>
            <Model name={r.a.model} rotation={[0, -1.3, 0]} scale={1.2} />
          </Hopper>
        </group>
        {inBasket.map((b, i) => {
          const pos = b ? basket(slot++) : shelf(i);
          return (
            <group
              key={`${api.round}-${i}`}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                toggle(i);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
            >
              <Hopper to={pos} hop={0.7}>
                <Model name={r.a.food} scale={r.a.food === "fish" ? 0.55 : 0.85} />
              </Hopper>
            </group>
          );
        })}
        <Burst trigger={boom} position={[2.6, 1.8, -0.6]} />
      </Scene>
      <Controls>
        <p className="text-center text-sm text-[#57534E]">Tap food to put it in the basket. Tap it again to take it back. Count carefully!</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Pill onClick={() => toggle(inBasket.indexOf(false))} disabled={count >= 10}>
            Add one
          </Pill>
          <Pill onClick={() => toggle(inBasket.lastIndexOf(true))} disabled={count === 0} tone="ink">
            Take one back
          </Pill>
          <CheckButton onClick={feed}>Feed the {r.a.name}</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// School bus: act out addition and subtraction with children.
// ═════════════════════════════════════════════════════════════════════
type BusRound = { prompt: string; start: number; target: number; sentence: string };
function busRounds(): BusRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    switch (i % 4) {
      case 0: {
        const a = rnd(1, 6);
        const b = rnd(1, Math.min(4, 9 - a));
        return { prompt: `${a} children are on the bus. ${b} more ${b === 1 ? "gets" : "get"} on. Help them!`, start: a, target: a + b, sentence: `${a} + ${b} = ${a + b}` };
      }
      case 1: {
        const a = rnd(4, 9);
        const b = rnd(1, Math.min(4, a - 1));
        return { prompt: `${a} children are on the bus. ${b} ${b === 1 ? "gets" : "get"} off at the park.`, start: a, target: a - b, sentence: `${a} − ${b} = ${a - b}` };
      }
      case 2: {
        const a = rnd(2, 6);
        const t = rnd(a + 1, Math.min(10, a + 4));
        return { prompt: `The bus has ${a} children. Make it ${t}.`, start: a, target: t, sentence: `${a} + ${t - a} = ${t}` };
      }
      default: {
        const a = rnd(5, 10);
        const t = rnd(Math.max(1, a - 4), a - 1);
        return { prompt: `The bus has ${a} children. Only ${t} can go to the zoo.`, start: a, target: t, sentence: `${a} − ${a - t} = ${t}` };
      }
    }
  });
}
const KID_COLORS = [C.red, C.blue, C.green, C.purple, C.pink, C.orange, C.sky, C.amber, "#14B8A6", "#A16207", "#6366F1", "#F43F5E", "#84CC16", "#0EA5E9"];

function Kid({ color }: { color: string }) {
  return (
    <group>
      <Cyl rt={0.14} rb={0.17} h={0.42} p={[0, 0.21, 0]} c={color} />
      <Sph rad={0.15} p={[0, 0.56, 0]} c="#FCD9B6" />
      <Sph rad={0.155} p={[0, 0.62, -0.02]} c="#3F2A1D" s={[1, 0.6, 1]} />
    </group>
  );
}

export function BusGame({ meta, onScore }: GameProps<"bus">) {
  return (
    <Game3DShell meta={meta} icon={Bus} onScore={onScore}>
      {(api) => <BusPlay api={api} />}
    </Game3DShell>
  );
}

function BusPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(busRounds);
  const r = rounds[api.round % 10]!;
  // true = on the bus. 14 children: the first `start` begin on the bus, 4 or more wait at the stop.
  const [onBus, setOnBus] = useState<boolean[]>([]);
  const [drive, setDrive] = useState(0);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    setOnBus(Array.from({ length: 14 }, (_, i) => i < r.start));
    setDrive(0);
    setShown(null);
  }, [api.round, r.start]);
  const count = onBus.filter(Boolean).length;
  const toggle = (i: number) => {
    if (api.locked || drive || i < 0) return;
    const want = !onBus[i];
    if (want && count >= 10) return;
    setOnBus((b) => b.map((x, k) => (k === i ? want : x)));
  };
  const go = () => {
    if (api.locked || drive) return;
    const ok = count === r.target;
    setDrive((d) => d + 1);
    setShown(ok ? r.sentence : `${count} children on the bus`);
    api.answer(ok, `There are ${count} children on the bus. It should be ${r.target}: ${r.sentence}.`);
  };
  const seat = (k: number): V3 => [-1.6 + (k % 5) * 0.62, 0.62, k < 5 ? -0.25 : 0.25];
  const stop = (k: number): V3 => [-2.5 + (k % 5) * 0.55, 0, 2.3 + Math.floor(k / 5) * 0.55];
  let s = 0;
  let w = 0;
  return (
    <>
      <Scene camera={{ position: [0, 4.6, 7.4], fov: 46 }} target={[0, 0.8, 0.6]} bg="#E0F2FE" overlay={<PromptCard text={r.prompt} />}>
        <Grass />
        <Box s={[30, 0.02, 2.6]} p={[0, 0.01, 0]} c="#57534E" />
        <Box s={[30, 0.03, 0.08]} p={[0, 0.02, 0]} c="#FDE68A" />
        <BusBody drive={drive} shown={shown}>
          {onBus.map((b, i) =>
            b ? (
              <group
                key={i}
                onClick={(e: ThreeEvent<MouseEvent>) => {
                  e.stopPropagation();
                  toggle(i);
                }}
              >
                <Hopper to={seat(s++)} hop={0.5}>
                  <Kid color={KID_COLORS[i]!} />
                </Hopper>
              </group>
            ) : null,
          )}
        </BusBody>
        <Box s={[3.2, 0.12, 1.3]} p={[-1.4, 0.06, 2.55]} c="#D6D3D1" />
        <Cyl rt={0.05} h={1.5} p={[-3.3, 0.75, 2.4]} c="#57534E" />
        <Label text="BUS STOP" width={1.2} height={0.36} position={[-3.3, 1.6, 2.4]} bg={C.blue} fg="#FFFFFF" />
        {onBus.map((b, i) =>
          !b ? (
            <group
              key={i}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                toggle(i);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
            >
              <Hopper to={stop(w++)} hop={0.5}>
                <Kid color={KID_COLORS[i]!} />
              </Hopper>
            </group>
          ) : null,
        )}
      </Scene>
      <Controls>
        <p className="text-center text-sm text-[#57534E]">Tap a child at the bus stop to get on. Tap a child on the bus to get off. Then drive!</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Pill onClick={() => toggle(onBus.indexOf(false))} disabled={count >= 10}>
            One gets on
          </Pill>
          <Pill onClick={() => toggle(onBus.lastIndexOf(true))} disabled={count === 0} tone="ink">
            One gets off
          </Pill>
          <CheckButton onClick={go}>Drive the bus</CheckButton>
        </div>
      </Controls>
    </>
  );
}

function BusBody({ drive, shown, children }: { drive: number; shown: string | null; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const wheels = useRef<THREE.Group>(null);
  const t = useRef(0);
  useEffect(() => {
    t.current = 0;
  }, [drive]);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (drive > 0) t.current = Math.min(1.2, t.current + dt);
    const x = drive > 0 ? Math.sin(Math.min(1, t.current) * Math.PI) * 1.2 : 0;
    ref.current.position.x = x;
    if (wheels.current && drive > 0 && t.current < 1) wheels.current.children.forEach((c) => (c.rotation.z -= dt * 6));
  });
  return (
    <group ref={ref}>
      <Box s={[3.6, 0.5, 1.2]} p={[-0.35, 0.45, 0]} c={C.yellow} />
      <Box s={[3.6, 0.08, 1.24]} p={[-0.35, 0.72, 0]} c="#CA8A04" />
      <Box s={[0.5, 0.9, 1.2]} p={[1.6, 0.65, 0]} c={C.yellow} />
      <Box s={[0.04, 0.4, 1.0]} p={[1.86, 0.9, 0]} c="#BAE6FD" />
      <group ref={wheels}>
        {[-1.5, 1.2].flatMap((x) =>
          [-0.62, 0.62].map((z) => (
            <group key={`${x}${z}`} position={[x, 0.2, z]}>
              <Cyl rt={0.2} h={0.12} r={[Math.PI / 2, 0, 0]} c={C.ink} />
            </group>
          )),
        )}
      </group>
      {shown && <Label text={shown} width={2.8} height={0.46} position={[-0.35, 1.75, 0]} bg="#FFFFFF" fg={C.ink} billboard />}
      {children}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Basket balance: more, fewer, the same (>, <, =).
// ═════════════════════════════════════════════════════════════════════
type CmpRound = { prompt: string; ok: (r: number, b: number) => boolean; start: [number, number] };
const CMP_ROUNDS: CmpRound[] = [
  { prompt: "Make both baskets have the same number of apples", ok: (r, b) => r === b, start: [0, 0] },
  { prompt: "Make the red basket have more apples than the blue basket", ok: (r, b) => r > b, start: [0, 0] },
  { prompt: "Make the blue basket have fewer apples than the red basket", ok: (r, b) => b < r, start: [0, 0] },
  { prompt: "Make the red basket have 2 more apples than the blue basket", ok: (r, b) => r === b + 2, start: [0, 0] },
  { prompt: "Make red = blue (the same)", ok: (r, b) => r === b, start: [0, 0] },
  { prompt: "Make red < blue (red has fewer)", ok: (r, b) => r < b, start: [0, 0] },
  { prompt: "Make blue > red (blue has more)", ok: (r, b) => b > r, start: [0, 0] },
  { prompt: "Make the blue basket have 1 less apple than the red basket", ok: (r, b) => b === r - 1, start: [0, 0] },
];

export function CompareGame({ meta, onScore }: GameProps<"compare">) {
  return (
    <Game3DShell meta={meta} icon={Apple} onScore={onScore}>
      {(api) => <ComparePlay api={api} />}
    </Game3DShell>
  );
}

function ComparePlay({ api }: { api: GameApi }) {
  const [order] = useState(() => Array.from({ length: 10 }, (_, i) => ({ ...shuffled(CMP_ROUNDS)[i % CMP_ROUNDS.length]!, start: [rnd(1, 9), rnd(1, 9)] as [number, number] })));
  const r = order[api.round % 10]!;
  const [red, setRed] = useState(r.start[0]);
  const [blue, setBlue] = useState(r.start[1]);
  const [checked, setChecked] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setRed(r.start[0]);
    setBlue(r.start[1]);
    setChecked(false);
  }, [api.round, r.start]);
  const sym = red > blue ? ">" : red < blue ? "<" : "=";
  const check = () => {
    if (api.locked) return;
    setChecked(true);
    const ok = r.ok(red, blue);
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, `Red has ${red} and blue has ${blue}: ${red} ${sym} ${blue}. Try again next time!`);
  };
  const set = (f: (n: number) => void, v: number) => !api.locked && f(Math.max(0, Math.min(10, v)));
  return (
    <>
      <Scene camera={{ position: [0, 4.4, 6.4], fov: 46 }} target={[0, 0.5, 0]} bg="#FFF7ED" overlay={<PromptCard text={r.prompt} />}>
        <Grass color="#FED7AA" />
        <AppleBasket n={red} color={C.red} x={-1.9} />
        <AppleBasket n={blue} color={C.blue} x={1.9} />
        {checked && <Label text={`${red} ${sym} ${blue}`} width={2} height={0.7} position={[0, 2.1, 0]} bg="#FFFFFF" fg={C.ink} billboard />}
        <Burst trigger={boom} position={[0, 1.8, 0]} />
      </Scene>
      <Controls>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#FEE2E2] p-2">
            <Pill onClick={() => set(setRed, red - 1)} label="Take an apple from red">
              −
            </Pill>
            <span className="min-w-20 text-center font-bold text-[#991B1B]">Red: {red}</span>
            <Pill onClick={() => set(setRed, red + 1)} label="Add an apple to red">
              +
            </Pill>
          </div>
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-[#DBEAFE] p-2">
            <Pill onClick={() => set(setBlue, blue - 1)} label="Take an apple from blue">
              −
            </Pill>
            <span className="min-w-20 text-center font-bold text-[#1E40AF]">Blue: {blue}</span>
            <Pill onClick={() => set(setBlue, blue + 1)} label="Add an apple to blue">
              +
            </Pill>
          </div>
        </div>
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

function AppleBasket({ n, color, x }: { n: number; color: string; x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Box s={[3, 0.25, 1.4]} p={[0, 0.12, 0]} c={color === C.red ? "#FCA5A5" : "#93C5FD"} />
      <Box s={[3, 0.4, 0.08]} p={[0, 0.3, 0.68]} c={color} />
      <Box s={[3, 0.4, 0.08]} p={[0, 0.3, -0.68]} c={color} />
      {Array.from({ length: n }, (_, i) => (
        <Hopper key={i} to={[-1.12 + (i % 5) * 0.56, 0.25, i < 5 ? -0.3 : 0.3]} hop={0.5}>
          <Model name="apple" scale={0.8} />
        </Hopper>
      ))}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Bead patterns: continue colour, shape and number patterns.
// ═════════════════════════════════════════════════════════════════════
type Bead = { shape: "sphere" | "cube" | "cylinder" | "cone"; color: string; text?: string };
type PatRound = { prompt: string; shown: Bead[]; answer: Bead[]; palette: Bead[] };
const bead = (shape: Bead["shape"], color: string, text?: string): Bead => ({ shape, color, text });
export const sameBead = (a: Bead, b: Bead) => a.shape === b.shape && a.color === b.color && a.text === b.text;

export function patternRounds(): PatRound[] {
  const R = bead("sphere", C.red);
  const B = bead("sphere", C.blue);
  const Y = bead("sphere", C.yellow);
  const G = bead("cube", C.green);
  const P = bead("cube", C.purple);
  const O = bead("cone", C.orange);
  const units: Bead[][] = [
    [R, B],
    [R, R, B],
    [G, Y],
    [R, B, Y],
    [G, G, O],
    [P, Y, Y],
    [O, B],
    [R, G, B],
  ];
  const out: PatRound[] = shuffled(units)
    .slice(0, 6)
    .map((u) => {
      const seq = Array.from({ length: 9 }, (_, i) => u[i % u.length]!);
      // Every bead in the repeating unit, plus decoys, up to 4 choices.
      const palette: Bead[] = [];
      for (const b of [...u, ...shuffled([R, B, Y, G, P, O])]) if (palette.length < 4 && !palette.some((p) => sameBead(p, b))) palette.push(b);
      return { prompt: "Continue the bead pattern", shown: seq.slice(0, 6), answer: seq.slice(6, 9), palette: shuffled(palette) };
    });
  const nums = shuffled([
    [2, 2],
    [5, 5],
    [10, 10],
    [1, 1],
    [3, 2],
    [20, 10],
  ]).slice(0, 4);
  for (const [start, step] of nums) {
    const seq = Array.from({ length: 7 }, (_, i) => start! + i * step!);
    const nb = (v: number) => bead("cylinder", C.sky, String(v));
    const ans = seq.slice(4, 7).map(nb);
    const extra = [seq[6]! + step!, seq[4]! + 1].map(nb);
    out.push({ prompt: `Count on: what comes next?`, shown: seq.slice(0, 4).map(nb), answer: ans, palette: shuffled([...ans, ...extra]) });
  }
  return shuffled(out).slice(0, 10);
}

function BeadMesh({ b }: { b: Bead }) {
  return (
    <group>
      {b.shape === "sphere" && <Sph rad={0.27} c={b.color} />}
      {b.shape === "cube" && <Box s={[0.44, 0.44, 0.44]} c={b.color} />}
      {b.shape === "cone" && <Cone rad={0.27} h={0.5} r={[0, 0, -Math.PI / 2]} c={b.color} />}
      {b.shape === "cylinder" && <Cyl rt={0.26} h={0.5} r={[0, 0, Math.PI / 2]} c={b.color} />}
      {b.text && <Label text={b.text} width={0.5} height={0.3} position={[0, 0, 0.3]} bg="transparent" fg={C.ink} />}
    </group>
  );
}

export function PatternGame({ meta, onScore }: GameProps<"pattern">) {
  return (
    <Game3DShell meta={meta} icon={Sparkles} onScore={onScore}>
      {(api) => <PatternPlay api={api} />}
    </Game3DShell>
  );
}

function PatternPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(patternRounds);
  const r = rounds[api.round % rounds.length]!;
  const [placed, setPlaced] = useState<Bead[]>([]);
  const [boom, setBoom] = useState(0);
  useEffect(() => setPlaced([]), [api.round]);
  const total = r.shown.length + r.answer.length;
  const gap = Math.min(0.72, 6.6 / total);
  const x = (i: number) => (i - (total - 1) / 2) * gap;
  const add = (b: Bead) => {
    if (api.locked || placed.length >= r.answer.length) return;
    setPlaced((p) => [...p, b]);
  };
  const check = () => {
    if (api.locked) return;
    const ok = placed.length === r.answer.length && placed.every((b, i) => sameBead(b, r.answer[i]!));
    if (ok) setBoom((n) => n + 1);
    api.answer(ok, "Look at the part that repeats, then say the pattern out loud.");
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.2, 6.4], fov: 46 }} target={[0, 1.3, 0]} bg="#FAF5FF" overlay={<PromptCard text={r.prompt} />}>
        <Grass color="#F3E8FF" />
        <Cyl rt={0.03} h={total * gap + 0.6} p={[0, 1.4, 0]} r={[0, 0, Math.PI / 2]} c="#A8A29E" />
        {[-1, 1].map((sgn) => (
          <Cyl key={sgn} rt={0.06} h={1.4} p={[sgn * ((total * gap) / 2 + 0.3), 0.7, 0]} c="#78716C" />
        ))}
        {r.shown.map((b, i) => (
          <group key={`s${i}`} position={[x(i), 1.4, 0]}>
            <BeadMesh b={b} />
          </group>
        ))}
        {r.answer.map((_, k) => {
          const i = r.shown.length + k;
          const b = placed[k];
          return b ? (
            <Hopper key={`p${api.round}-${k}`} to={[x(i), 1.4, 0]} hop={0.6}>
              <BeadMesh b={b} />
            </Hopper>
          ) : (
            <mesh key={`e${k}`} position={[x(i), 1.4, 0]}>
              <sphereGeometry args={[0.24, 16, 12]} />
              <meshStandardMaterial color="#E9D5FF" transparent opacity={0.45} wireframe />
            </mesh>
          );
        })}
        <Burst trigger={boom} position={[0, 2.2, 0]} />
      </Scene>
      <Controls>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {r.palette.map((b, i) => (
            <button
              key={i}
              type="button"
              onClick={() => add(b)}
              aria-label={b.text ? `Bead ${b.text}` : `${b.color} ${b.shape} bead`}
              className="flex h-14 min-w-14 items-center justify-center rounded-2xl bg-white px-3 text-lg font-bold shadow-sm ring-1 ring-[#E9D5FF] transition active:scale-95"
            >
              <span
                className="inline-flex size-9 items-center justify-center text-sm text-[#1C1917]"
                style={{ background: b.color, borderRadius: b.shape === "sphere" ? "999px" : b.shape === "cube" ? "6px" : b.shape === "cone" ? "4px 999px 999px 4px" : "10px" }}
              >
                {b.text ?? ""}
              </span>
            </button>
          ))}
          <Pill onClick={() => !api.locked && setPlaced((p) => p.slice(0, -1))} disabled={!placed.length} tone="ink">
            Undo
          </Pill>
        </div>
        <div className="flex justify-center">
          <CheckButton onClick={check} disabled={placed.length < r.answer.length}>
            Check
          </CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Toy shop: pay the exact price with coins and notes.
// ═════════════════════════════════════════════════════════════════════
const MONEY = [1, 2, 5, 10, 20] as const;
type Money = (typeof MONEY)[number];
type CoinRound = { prompt: string; item: string; price: number; rule?: { coins?: number; only?: Money } };
const ITEMS = ["toy car", "pencil", "ball", "balloon", "book", "kite", "teddy", "crayons"];

function coinRounds(): CoinRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const item = pickOne(ITEMS);
    if (i % 4 === 2) {
      const n = rnd(2, 5);
      return { prompt: `Pay ₹${n * 2} for the ${item} using only ₹2 coins`, item, price: n * 2, rule: { only: 2 } };
    }
    if (i % 4 === 3) return { prompt: `Pay ₹7 for the ${item} with exactly 3 coins`, item, price: 7, rule: { coins: 3 } };
    const price = i < 4 ? rnd(3, 10) : rnd(11, 20);
    return { prompt: `The ${item} costs ₹${price}. Pay the exact amount.`, item, price };
  });
}

function MoneyPiece({ v }: { v: Money }) {
  if (v === 20)
    return (
      <group>
        <Box s={[0.9, 0.03, 0.46]} c="#86EFAC" />
        <Label text="₹20" width={0.6} height={0.3} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg="#14532D" />
      </group>
    );
  const big = v === 10 || v === 5;
  return (
    <group>
      <Cyl rt={big ? 0.27 : 0.22} h={0.06} c={v === 10 ? "#D6D3D1" : v === 5 ? "#FBBF24" : "#CBD5E1"} seg={32} />
      <Label text={`₹${v}`} width={0.42} height={0.26} position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
    </group>
  );
}

export function CoinShop({ meta, onScore }: GameProps<"coins">) {
  return (
    <Game3DShell meta={meta} icon={Coins} onScore={onScore}>
      {(api) => <CoinPlay api={api} />}
    </Game3DShell>
  );
}

function CoinPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(coinRounds);
  const r = rounds[api.round % 10]!;
  const [tray, setTray] = useState<Money[]>([]);
  const [boom, setBoom] = useState(0);
  useEffect(() => setTray([]), [api.round]);
  const sum = tray.reduce((a, b) => a + b, 0);
  const pay = () => {
    if (api.locked) return;
    let ok = sum === r.price;
    let why = `You paid ₹${sum}. The ${r.item} costs ₹${r.price}.`;
    if (ok && r.rule?.coins && tray.length !== r.rule.coins) {
      ok = false;
      why = `Right amount, but you used ${tray.length} coins, not ${r.rule.coins}. Try ₹5 + ₹1 + ₹1.`;
    }
    if (ok && r.rule?.only && tray.some((c) => c !== r.rule!.only)) {
      ok = false;
      why = `Use only ₹${r.rule.only} coins.`;
    }
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, why);
  };
  const trayPos = (k: number): V3 => [-1.6 + (k % 6) * 0.6, 0.98, 0.35 + Math.floor(k / 6) * 0.5];
  return (
    <>
      <Scene camera={{ position: [0, 4.4, 6.8], fov: 46 }} target={[0, 0.9, 0]} bg="#FFF7ED" overlay={<PromptCard text={r.prompt} />}>
        <Grass color="#FED7AA" />
        <Box s={[5.2, 0.9, 2.2]} p={[0, 0.45, 0]} c="#B45309" />
        <Box s={[5.3, 0.06, 2.3]} p={[0, 0.92, 0]} c="#FDE68A" />
        <group position={[2.0, 0.95, -0.45]}>
          <group scale={1.7}>
            <ShopItem name={r.item} />
          </group>
          <Label text={`₹${r.price}`} width={1} height={0.46} position={[0, 2.1, 0]} bg="#FFFFFF" fg={C.ink} billboard />
        </group>
        <Box s={[3.8, 0.04, 1.2]} p={[-0.6, 0.95, 0.55]} c="#FEF3C7" />
        {tray.map((v, k) => (
          <group
            key={`${api.round}-${k}`}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              if (!api.locked) setTray((t) => t.filter((_, j) => j !== k));
            }}
          >
            <Hopper to={trayPos(k)} hop={0.6}>
              <MoneyPiece v={v} />
            </Hopper>
          </group>
        ))}
        <Burst trigger={boom} position={[0, 1.8, 0]} />
      </Scene>
      <Controls>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {MONEY.map((v) => (
            <button
              key={v}
              type="button"
              aria-label={`Add ₹${v}`}
              onClick={() => !api.locked && tray.length < 12 && setTray((t) => [...t, v])}
              className={`flex h-14 items-center justify-center px-3 text-base font-bold shadow-sm ring-1 transition active:scale-95 ${v === 20 ? "w-20 rounded-lg bg-[#BBF7D0] ring-[#22C55E]" : "w-14 rounded-full ring-[#A8A29E] " + (v === 5 ? "bg-[#FDE68A]" : "bg-[#E7E5E4]")}`}
            >
              ₹{v}
            </button>
          ))}
        </div>
        <p className="text-center text-sm text-[#57534E]">Tap a coin to put it on the counter. Tap a coin on the counter to take it back.</p>
        <div className="flex justify-center">
          <CheckButton onClick={pay}>Pay</CheckButton>
        </div>
      </Controls>
    </>
  );
}

function ShopItem({ name }: { name: string }) {
  switch (name) {
    case "toy car":
      return <Model name="car" scale={0.8} />;
    case "pencil":
      return <Model name="pencil" scale={1} />;
    case "ball":
      return <Model name="ball" scale={1} />;
    case "book":
      return <Model name="book" scale={1} />;
    case "kite":
      return <Model name="kite" scale={0.8} />;
    case "balloon":
      return (
        <group>
          <Sph rad={0.32} p={[0, 0.85, 0]} s={[1, 1.2, 1]} c={C.red} />
          <Cyl rt={0.008} h={0.6} p={[0, 0.3, 0]} c={C.ink} />
        </group>
      );
    case "teddy":
      return (
        <group>
          <Sph rad={0.3} p={[0, 0.3, 0]} c="#A16207" />
          <Sph rad={0.22} p={[0, 0.72, 0]} c="#A16207" />
          <Sph rad={0.08} p={[0.16, 0.9, 0]} c="#A16207" />
          <Sph rad={0.08} p={[-0.16, 0.9, 0]} c="#A16207" />
          <Sph rad={0.07} p={[0, 0.68, 0.2]} c="#FDE68A" />
        </group>
      );
    default:
      return (
        <group>
          {[C.red, C.blue, C.green, C.yellow].map((c, i) => (
            <Cyl key={c} rt={0.05} h={0.6} p={[-0.15 + i * 0.1, 0.3, 0]} c={c} />
          ))}
        </group>
      );
  }
}
