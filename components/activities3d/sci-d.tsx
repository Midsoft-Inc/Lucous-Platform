"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CloudRain, Flame, HeartPulse, Leaf } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import type { SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Box, Cone, Cyl, Sph } from "./models";
import { CheckButton, Floor, Note, Pill, PillRow, Readout, round1, useLatest, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { C, Label, Scene } from "./three-kit";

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
// Plant lab: parts of a plant, and photosynthesis with limiting factors.
// ═════════════════════════════════════════════════════════════════════
const PLANT_PARTS = [
  { id: "root", label: "Root", text: "Roots hold the plant firmly in the soil and absorb water and minerals." },
  { id: "stem", label: "Stem", text: "The stem holds the plant up. Xylem carries water up from the roots; phloem carries food from the leaves." },
  { id: "leaf", label: "Leaf", text: "Leaves make food by photosynthesis. Tiny pores called stomata let gases in and out and give off water vapour (transpiration)." },
  { id: "flower", label: "Flower", text: "The flower is the reproductive part of the plant. After pollination it forms fruit and seeds." },
  { id: "fruit", label: "Fruit", text: "The fruit protects the seeds and helps them spread to new places." },
] as const;
type PartId = (typeof PLANT_PARTS)[number]["id"];

export function PlantLab({ meta, onComplete }: SimProps<"plantlab">) {
  const goals = [
    { id: "parts", label: "Explore all five parts of the plant" },
    { id: "dark", label: "Find out what happens to photosynthesis in the dark" },
    { id: "limit", label: "Show that one low factor keeps the rate low" },
    { id: "max", label: "Make photosynthesis as fast as possible" },
  ];
  return (
    <SimShell meta={meta} icon={Leaf} goals={goals} onComplete={onComplete}>
      {(mark) => <PlantView mark={mark} />}
    </SimShell>
  );
}

function PlantView({ mark }: { mark: (id: string) => void }) {
  const [tab, setTab] = useState<"parts" | "photo">("parts");
  const [part, setPart] = useState<PartId | null>(null);
  const seen = useRef(new Set<string>());
  const [light, setLight] = useState(70);
  const [water, setWater] = useState(70);
  const [co2, setCo2] = useState(70);
  const rate = Math.min(light, water, co2);
  const limiting = rate === light ? "light" : rate === water ? "water" : "carbon dioxide";
  useEffect(() => {
    if (tab !== "photo") return;
    if (light === 0) mark("dark");
    if (rate >= 90) mark("max");
    const factors = [light, water, co2].sort((a, b) => a - b);
    if (factors[0]! <= 30 && factors[1]! >= 80) mark("limit");
  }, [tab, light, water, co2, rate, mark]);
  const pick = (id: PartId) => {
    setPart(id);
    seen.current.add(id);
    if (seen.current.size === PLANT_PARTS.length) mark("parts");
  };
  return (
    <>
      <Tabs tabs={["parts", "photo"]} tab={tab} setTab={setTab} names={{ parts: "Parts of a plant", photo: "Photosynthesis" }} />
      <Scene camera={{ position: [0, 2.4, 6], fov: 45 }} target={[0, 1.3, 0]} bg={tab === "photo" ? `hsl(200 80% ${45 + light * 0.45}%)` : "#F0FDF4"}>
        <Floor color="#D9F99D" />
        <Plant highlight={tab === "parts" ? part : null} onPick={pick} rate={tab === "photo" ? rate : 0} />
        {tab === "photo" && (
          <mesh position={[-3, 4, -3]}>
            <sphereGeometry args={[0.5, 20, 16]} />
            <meshBasicMaterial color={light > 0 ? "#FDE047" : "#475569"} />
          </mesh>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        {tab === "parts" ? (
          <>
            <PillRow>
              {PLANT_PARTS.map((p) => (
                <Pill key={p.id} active={part === p.id} onClick={() => pick(p.id)}>
                  {seen.current.has(p.id) ? "✓ " : ""}
                  {p.label}
                </Pill>
              ))}
            </PillRow>
            <Note>{part ? PLANT_PARTS.find((p) => p.id === part)!.text : "Tap a part of the plant (or a button) to find out what it does. The soil is see-through so you can see the roots."}</Note>
          </>
        ) : (
          <>
            <ValueSlider label="Sunlight" value={light} min={0} max={100} step={10} onChange={setLight} format={(v) => `${v}%`} />
            <ValueSlider label="Water" value={water} min={0} max={100} step={10} onChange={setWater} format={(v) => `${v}%`} />
            <ValueSlider label="Carbon dioxide" value={co2} min={0} max={100} step={10} onChange={setCo2} format={(v) => `${v}%`} />
            <div className="flex flex-wrap gap-2">
              <Readout label="Rate of photosynthesis" value={`${rate}%`} tone={rate >= 90 ? "good" : rate === 0 ? "bad" : undefined} />
              <Readout label="Oxygen bubbles" value={Math.round(rate / 10)} />
            </div>
            <Note>
              Carbon dioxide + water → (sunlight, chlorophyll) → glucose + oxygen.{" "}
              {rate === 0 ? "With no " + limiting + ", no food is made at all." : `Right now ${limiting} is the limiting factor: the rate can only be as fast as the scarcest ingredient.`}
            </Note>
          </>
        )}
      </InfoBar>
    </>
  );
}

function Plant({ highlight, onPick, rate }: { highlight: PartId | null; onPick: (id: PartId) => void; rate: number }) {
  const bubbles = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    bubbles.current?.children.forEach((b, i) => {
      const on = i < Math.round(rate / 10);
      b.visible = on;
      b.position.y = 1.6 + ((clock.elapsedTime * 0.6 + i * 0.37) % 2.2);
    });
  });
  const hi = (id: PartId, c: string) => (highlight === id ? "#F97316" : c);
  const tap = (id: PartId) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onPick(id);
  };
  return (
    <group>
      {/* See-through soil and pot */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[1.2, 0.9, 0.9, 32, 1, true]} />
        <meshStandardMaterial color="#C2410C" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[1.15, 0.86, 0.85, 32]} />
        <meshStandardMaterial color="#78350F" transparent opacity={0.25} depthWrite={false} />
      </mesh>
      <group onClick={tap("root")}>
        {[[0, 0], [0.5, 0.3], [-0.5, 0.25], [0.2, -0.5], [-0.3, -0.4]].map(([x, z], i) => (
          <mesh key={i} position={[x! * 0.5, 0.5, z! * 0.5]} rotation={[z! * 0.8, 0, -x! * 0.8]}>
            <cylinderGeometry args={[0.02, 0.05, 0.75, 6]} />
            <meshStandardMaterial color={hi("root", "#A16207")} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 1.6, 0]} onClick={tap("stem")}>
        <cylinderGeometry args={[0.07, 0.1, 1.5, 12]} />
        <meshStandardMaterial color={hi("stem", "#15803D")} />
      </mesh>
      <group onClick={tap("leaf")}>
        {[[0.45, 1.3, 0.4], [-0.45, 1.6, -0.6], [0.4, 1.95, -0.5], [-0.42, 2.0, 0.6]].map(([x, y, r], i) => (
          <group key={i} position={[x!, y!, 0]} rotation={[0, 0, r!]}>
            <Sph rad={0.32} s={[1.3, 0.18, 0.75]} c={hi("leaf", "#22C55E")} />
          </group>
        ))}
      </group>
      <group position={[0, 2.45, 0]} onClick={tap("flower")}>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
            <Sph rad={0.13} p={[0.18, 0, 0]} s={[1.4, 0.4, 0.9]} c={hi("flower", "#F472B6")} />
          </group>
        ))}
        <Sph rad={0.1} c="#FDE047" />
      </group>
      <group onClick={tap("fruit")}>
        <Sph rad={0.16} p={[0.32, 1.05, 0.1]} c={hi("fruit", "#DC2626")} />
      </group>
      <group ref={bubbles}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 2.3) * 0.7, 1.6, Math.sin(i * 2.3) * 0.5]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color="#BAE6FD" transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Body lab: the journey of food, and muscles working in pairs.
// ═════════════════════════════════════════════════════════════════════
const ORGANS = [
  { id: "mouth", label: "Mouth", pos: [0, 3.05, 0.25] as V3, text: "Teeth chew food into small pieces; saliva moistens it and starts digesting starch." },
  { id: "oesophagus", label: "Oesophagus", pos: [0, 2.45, 0.1] as V3, text: "A muscular tube. Waves of muscle movement (peristalsis) push food down to the stomach." },
  { id: "stomach", label: "Stomach", pos: [0.25, 1.65, 0.2] as V3, text: "Churns food with acid and enzymes that start digesting proteins. The acid also kills germs." },
  { id: "liver", label: "Liver", pos: [-0.35, 1.8, 0.25] as V3, text: "The largest gland. It makes bile, which breaks fat into tiny droplets." },
  { id: "pancreas", label: "Pancreas", pos: [0.15, 1.35, 0.15] as V3, text: "Makes pancreatic juice with enzymes that digest carbohydrates, proteins and fats." },
  { id: "small", label: "Small intestine", pos: [0, 0.95, 0.3] as V3, text: "Digestion is completed here. Finger-like villi absorb digested food into the blood." },
  { id: "large", label: "Large intestine", pos: [0.55, 0.95, 0.2] as V3, text: "Absorbs water and salts from undigested food. The waste is passed out through the anus (egestion)." },
] as const;
const FOOD_PATH: { p: V3; stage: string }[] = [
  { p: [0, 3.05, 0.35], stage: "mouth" },
  { p: [0, 2.6, 0.2], stage: "oesophagus" },
  { p: [0, 2.1, 0.2], stage: "oesophagus" },
  { p: [0.25, 1.65, 0.35], stage: "stomach" },
  { p: [0.1, 1.2, 0.4], stage: "small" },
  { p: [-0.15, 0.95, 0.45], stage: "small" },
  { p: [0.15, 0.8, 0.45], stage: "small" },
  { p: [0.55, 0.7, 0.35], stage: "large" },
  { p: [0.55, 1.25, 0.35], stage: "large" },
  { p: [-0.5, 1.2, 0.35], stage: "large" },
  { p: [-0.5, 0.6, 0.35], stage: "large" },
  { p: [0, 0.35, 0.35], stage: "large" },
];

export function BodyLab({ meta, config, onComplete }: SimProps<"body">) {
  const goals = [
    ...(config.tabs.includes("digestive")
      ? [
          { id: "organs", label: "Explore all seven digestive organs" },
          { id: "journey", label: "Follow a bite of food all the way through" },
        ]
      : []),
    ...(config.tabs.includes("muscles")
      ? [
          { id: "bend", label: "Bend the arm: which muscle contracts?" },
          { id: "straight", label: "Straighten the arm again" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={HeartPulse} goals={goals} onComplete={onComplete}>
      {(mark) => <BodyView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function BodyView({ tabs, mark }: { tabs: ("digestive" | "muscles")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      <Tabs tabs={tabs} tab={tab} setTab={setTab} names={{ digestive: "Digestive system", muscles: "Muscles" }} />
      {tab === "digestive" ? <Digestion mark={mark} /> : <ArmMuscles mark={mark} />}
    </>
  );
}

function Digestion({ mark }: { mark: (id: string) => void }) {
  const [organ, setOrgan] = useState<string | null>(null);
  const [bite, setBite] = useState(0);
  const [stage, setStage] = useState<string | null>(null);
  const seen = useRef(new Set<string>());
  const pick = (id: string) => {
    setOrgan(id);
    seen.current.add(id);
    if (seen.current.size === ORGANS.length) mark("organs");
  };
  const info = ORGANS.find((o) => o.id === (stage ?? organ));
  return (
    <>
      <Scene camera={{ position: [0, 1.8, 5.2], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF1F2">
        <Floor color="#FFE4E6" />
        {/* Body outline */}
        <mesh position={[0, 1.3, 0]} scale={[1, 1.25, 0.55]}>
          <capsuleGeometry args={[0.75, 1, 8, 24]} />
          <meshStandardMaterial color="#FDE68A" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        <mesh position={[0, 3.05, 0]}>
          <sphereGeometry args={[0.45, 24, 18]} />
          <meshStandardMaterial color="#FDE68A" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        <Organs active={stage ?? organ} onPick={pick} />
        <FoodBolus key={bite} run={bite > 0} onStage={setStage} onDone={() => {
            setStage(null);
            mark("journey");
          }} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {ORGANS.map((o) => (
            <Pill key={o.id} active={(stage ?? organ) === o.id} onClick={() => pick(o.id)}>
              {seen.current.has(o.id) ? "✓ " : ""}
              {o.label}
            </Pill>
          ))}
        </PillRow>
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={() => setBite((b) => b + 1)} disabled={stage !== null}>
            {stage ? "Digesting…" : "Swallow a bite of food"}
          </CheckButton>
        </div>
        <Note>{info ? `${info.label}: ${info.text}` : "Tap an organ, or swallow a bite of food and follow its journey."}</Note>
      </InfoBar>
    </>
  );
}

function Organs({ active, onPick }: { active: string | null; onPick: (id: string) => void }) {
  const c = (id: string, base: string) => (active === id ? "#F97316" : base);
  const tap = (id: string) => (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onPick(id);
  };
  return (
    <group>
      <group onClick={tap("mouth")}>
        <Sph rad={0.12} p={[0, 2.95, 0.4]} s={[1.4, 0.6, 0.6]} c={c("mouth", "#E11D48")} />
      </group>
      <mesh position={[0, 2.35, 0.1]} onClick={tap("oesophagus")}>
        <cylinderGeometry args={[0.06, 0.06, 0.9, 10]} />
        <meshStandardMaterial color={c("oesophagus", "#FB7185")} />
      </mesh>
      <group onClick={tap("stomach")}>
        <Sph rad={0.32} p={[0.25, 1.7, 0.15]} s={[1.3, 0.85, 0.7]} c={c("stomach", "#F472B6")} />
      </group>
      <group onClick={tap("liver")}>
        <Sph rad={0.36} p={[-0.35, 1.85, 0.1]} s={[1.3, 0.6, 0.6]} c={c("liver", "#9F1239")} />
      </group>
      <group onClick={tap("pancreas")}>
        <Sph rad={0.1} p={[0.1, 1.38, 0.05]} s={[3, 0.8, 0.8]} c={c("pancreas", "#FACC15")} />
      </group>
      <mesh position={[0, 0.95, 0.15]} scale={[1, 1, 0.5]} onClick={tap("small")}>
        <torusKnotGeometry args={[0.28, 0.07, 80, 10, 3, 5]} />
        <meshStandardMaterial color={c("small", "#FDA4AF")} />
      </mesh>
      <group onClick={tap("large")}>
        <Cyl rt={0.11} h={0.8} p={[0.55, 0.95, 0.1]} c={c("large", "#BE7C78")} />
        <Cyl rt={0.11} h={1.05} p={[0, 1.3, 0.1]} r={[0, 0, Math.PI / 2]} c={c("large", "#BE7C78")} />
        <Cyl rt={0.11} h={0.8} p={[-0.5, 0.95, 0.1]} c={c("large", "#BE7C78")} />
      </group>
    </group>
  );
}

function FoodBolus({ run, onStage, onDone }: { run: boolean; onStage: (s: string) => void; onDone: () => void }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const last = useRef<string | null>(null);
  const finished = useRef(false);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m || !run) return;
    t.current += dt * 0.9;
    const i = Math.min(FOOD_PATH.length - 1, Math.floor(t.current));
    const f = Math.min(1, t.current - i);
    const a = FOOD_PATH[i]!;
    const b = FOOD_PATH[Math.min(FOOD_PATH.length - 1, i + 1)]!;
    m.position.set(a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f, a.p[2] + (b.p[2] - a.p[2]) * f);
    m.scale.setScalar(Math.max(0.35, 1 - t.current / FOOD_PATH.length));
    if (a.stage !== last.current) {
      last.current = a.stage;
      onStage(a.stage);
    }
    if (t.current >= FOOD_PATH.length && !finished.current) {
      finished.current = true;
      m.visible = false;
      onDone();
    }
  });
  return (
    <mesh ref={ref} visible={run} position={FOOD_PATH[0]!.p}>
      <sphereGeometry args={[0.09, 14, 10]} />
      <meshStandardMaterial color="#84CC16" />
    </mesh>
  );
}

function ArmMuscles({ mark }: { mark: (id: string) => void }) {
  const [angle, setAngle] = useState(10);
  const bent = useRef(false);
  useEffect(() => {
    if (angle >= 120) {
      bent.current = true;
      mark("bend");
    }
    if (bent.current && angle <= 10) mark("straight");
  }, [angle, mark]);
  const k = angle / 140;
  const a = (angle * Math.PI) / 180;
  return (
    <>
      <Scene camera={{ position: [0, 1.5, 5], fov: 45 }} target={[0.3, 1.2, 0]} bg="#FFF1F2">
        <Floor color="#FFE4E6" />
        {/* Upper arm bone (humerus), shoulder at top */}
        <Cyl rt={0.08} h={1.6} p={[0, 1.9, 0]} c="#F5F5F4" />
        <Sph rad={0.16} p={[0, 2.7, 0]} c="#E7E5E4" />
        <Sph rad={0.12} p={[0, 1.1, 0]} c="#E7E5E4" />
        {/* Forearm rotates about the elbow */}
        <group position={[0, 1.1, 0]} rotation={[0, 0, a]}>
          <Cyl rt={0.07} h={1.4} p={[0, -0.7, 0]} c="#F5F5F4" />
          <Sph rad={0.15} p={[0, -1.45, 0]} c="#FDBA74" />
        </group>
        {/* Biceps (front) and triceps (back) */}
        <mesh position={[0.2 + k * 0.08, 1.95, 0]} scale={[1 + k * 0.7, 1 - k * 0.3, 1 + k * 0.5]}>
          <capsuleGeometry args={[0.12, 0.8, 6, 16]} />
          <meshStandardMaterial color={k > 0.5 ? "#DC2626" : "#F87171"} />
        </mesh>
        <mesh position={[-0.2, 1.95, 0]} scale={[1 - k * 0.2, 1 + k * 0.15, 1 - k * 0.2]}>
          <capsuleGeometry args={[0.12, 0.8, 6, 16]} />
          <meshStandardMaterial color={k < 0.3 ? "#DC2626" : "#FCA5A5"} />
        </mesh>
        <Label text="Biceps" width={0.9} height={0.3} position={[0.85, 2.1, 0]} bg="#FFFFFF" fg={C.ink} />
        <Label text="Triceps" width={0.9} height={0.3} position={[-0.85, 2.1, 0]} bg="#FFFFFF" fg={C.ink} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Bend the elbow" value={angle} min={0} max={140} step={10} onChange={setAngle} format={(v) => `${v}°`} />
        <div className="flex flex-wrap gap-2">
          <Readout label="Biceps" value={k > 0.5 ? "contracted (short, thick)" : "relaxed"} />
          <Readout label="Triceps" value={k < 0.3 ? "contracted" : "relaxed (long)"} />
        </div>
        <Note>Muscles can only pull, never push, so they work in pairs. The biceps contracts to bend the arm; the triceps contracts to straighten it.</Note>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Water cycle: evaporation, condensation, precipitation and collection.
// ═════════════════════════════════════════════════════════════════════
export function WaterCycle({ meta, onComplete }: SimProps<"cycle">) {
  const goals = [
    { id: "evaporate", label: "Heat the sea to make water evaporate" },
    { id: "condense", label: "Let the vapour condense into a cloud" },
    { id: "rain", label: "Make it rain over the mountains" },
    { id: "collect", label: "Watch the water flow back to the sea" },
  ];
  return (
    <SimShell meta={meta} icon={CloudRain} goals={goals} onComplete={onComplete}>
      {(mark) => <CycleView mark={mark} />}
    </SimShell>
  );
}

type WaterState = { cloud: number; x: number; raining: boolean; river: number };

/** One tick of the water cycle. Pure, so React can safely re-run it. */
function stepWater(s: WaterState, heat: number): WaterState {
  let { cloud, x, raining, river } = s;
  if (raining) {
    cloud = Math.max(0, cloud - 0.08);
    river = Math.min(1, river + 0.08);
    if (cloud <= 0.15) {
      raining = false;
      x = -2.5;
    }
  } else {
    cloud = Math.min(1.2, cloud + (heat / 100) * 0.06);
    if (cloud > 0.4) x = Math.min(2.2, x + 0.12);
    river = Math.max(0, river - 0.03);
    if (cloud >= 1 && x >= 1.5) raining = true;
  }
  return { cloud, x, raining, river };
}

function CycleView({ mark }: { mark: (id: string) => void }) {
  const [heat, setHeat] = useState(30);
  const [w, setW] = useState<WaterState>({ cloud: 0, x: -2.5, raining: false, river: 0 });
  const heatRef = useRef(heat);
  heatRef.current = heat;
  useEffect(() => {
    const id = setInterval(() => setW((s) => stepWater(s, heatRef.current)), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (heat >= 50) mark("evaporate");
    if (w.cloud >= 0.5) mark("condense");
    if (w.raining) mark("rain");
    if (w.river >= 0.95) mark("collect");
  }, [heat, w, mark]);
  const { cloud, x: cloudX, raining, river } = w;
  const stage = raining ? "Precipitation: the cloud drops grow heavy and fall as rain." : cloud >= 0.5 ? "Condensation: high up it is cold, so vapour turns into tiny droplets that form clouds. The wind carries them inland." : heat >= 30 ? "Evaporation: the Sun heats the sea and water turns into invisible water vapour that rises." : "Turn up the Sun's heat to start the water cycle.";
  return (
    <>
      <Scene camera={{ position: [0, 3.2, 8], fov: 48 }} target={[0, 1.5, 0]} bg="#E0F2FE">
        <mesh position={[-2.6, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5, 4]} />
          <meshStandardMaterial color="#38BDF8" />
        </mesh>
        <mesh position={[2.4, 0.2, 0]}>
          <boxGeometry args={[4.4, 0.4, 4]} />
          <meshStandardMaterial color="#4ADE80" />
        </mesh>
        <Cone rad={1.4} h={2.4} p={[2.6, 1.6, -0.6]} c="#78716C" seg={7} />
        <Cone rad={0.55} h={0.6} p={[2.6, 2.55, -0.6]} c="#FAFAF9" seg={7} />
        <mesh position={[-4, 4.2, -2]}>
          <sphereGeometry args={[0.6 + heat / 250, 20, 16]} />
          <meshBasicMaterial color={heat > 60 ? "#FB923C" : "#FDE047"} />
        </mesh>
        <Vapour heat={heat} />
        <group position={[cloudX, 3.6, -0.3]} scale={0.3 + cloud * 0.8}>
          {[[0, 0, 0, 0.8], [0.7, -0.1, 0, 0.6], [-0.7, -0.1, 0, 0.6], [0.3, 0.35, 0, 0.55]].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x!, y!, z!]}>
              <sphereGeometry args={[r!, 18, 14]} />
              <meshStandardMaterial color={raining ? "#94A3B8" : "#FFFFFF"} />
            </mesh>
          ))}
        </group>
        {raining && <Rain x={cloudX} />}
        <mesh position={[1.4, 0.42, 0.8]} rotation={[0, 0.3, 0]} scale={[1, 1, Math.max(0.01, river)]}>
          <boxGeometry args={[2.6, 0.04, 0.35]} />
          <meshStandardMaterial color="#0EA5E9" />
        </mesh>
        {[
          ["Evaporation", [-2.6, 1.4, 1]],
          ["Condensation", [0, 4.8, 0]],
          ["Precipitation", [2.2, 2.4, 1]],
          ["Collection", [0.6, 0.5, 1.8]],
        ].map(([t, p]) => (
          <Label key={t as string} text={t as string} width={1.6} height={0.35} position={p as V3} bg="#FFFFFF" fg={C.ink} />
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Sun's heat" value={heat} min={0} max={100} step={10} onChange={setHeat} format={(v) => `${v}%`} />
        <Note>{stage}</Note>
      </InfoBar>
    </>
  );
}

function Vapour({ heat }: { heat: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      c.visible = i < Math.round(heat / 8);
      c.position.y = 0.2 + ((clock.elapsedTime * 0.7 + i * 0.29) % 3.2);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-4.2 + (i % 6) * 0.6, 0.2, -1 + Math.floor(i / 6) * 1.2]}>
          <sphereGeometry args={[0.06, 8, 6]} />
          <meshStandardMaterial color="#E0F2FE" transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Rain({ x }: { x: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      c.position.y = 3.2 - ((clock.elapsedTime * 3 + i * 0.21) % 2.8);
    });
  });
  return (
    <group ref={ref} position={[x, 0, -0.3]}>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[((i % 6) - 2.5) * 0.25, 3, (Math.floor(i / 6) - 1) * 0.3]}>
          <cylinderGeometry args={[0.015, 0.015, 0.2, 5]} />
          <meshBasicMaterial color="#2563EB" />
        </mesh>
      ))}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Heat lab: conduction, convection and expansion.
// ═════════════════════════════════════════════════════════════════════
const RODS = {
  copper: { label: "Copper", speed: 0.9, color: "#C2703D", metal: true },
  aluminium: { label: "Aluminium", speed: 0.7, color: "#D4D4D8", metal: true },
  steel: { label: "Steel", speed: 0.3, color: "#9CA3AF", metal: true },
  glass: { label: "Glass", speed: 0.06, color: "#BAE6FD", metal: false },
  wood: { label: "Wood", speed: 0.02, color: "#A16207", metal: false },
} as const;
type RodKey = keyof typeof RODS;

export function HeatLab({ meta, config, onComplete }: SimProps<"heat">) {
  const goals = [
    ...(config.tabs.includes("conduction") ? [{ id: "conduct", label: "Compare a metal rod with a non-metal rod" }] : []),
    ...(config.tabs.includes("convection") ? [{ id: "convect", label: "Heat water and watch the convection current" }] : []),
    ...(config.tabs.includes("expansion")
      ? [
          { id: "stuck", label: "Heat the ball: does it still pass through the ring?" },
          { id: "passes", label: "Cool the ball and pass it through again" },
        ]
      : []),
    ...(config.tabs.includes("specific") ? [{ id: "specific", label: "Give water and a metal the same heat and compare their temperature rise" }] : []),
    ...(config.tabs.includes("latent")
      ? [
          { id: "melt", label: "Watch the temperature while the ice melts" },
          { id: "boil", label: "Keep heating until the water boils" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={Flame} goals={goals} onComplete={onComplete}>
      {(mark) => <HeatView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

type HeatTab = "conduction" | "convection" | "expansion" | "specific" | "latent";

function HeatView({ tabs, mark }: { tabs: HeatTab[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  return (
    <>
      <Tabs tabs={tabs} tab={tab} setTab={setTab} names={{ conduction: "Conduction", convection: "Convection", expansion: "Expansion", specific: "Specific heat", latent: "Latent heat" }} />
      {tab === "conduction" && <Conduction mark={mark} />}
      {tab === "convection" && <Convection mark={mark} />}
      {tab === "expansion" && <Expansion mark={mark} />}
      {tab === "specific" && <SpecificHeat mark={mark} />}
      {tab === "latent" && <LatentHeat mark={mark} />}
    </>
  );
}

function Conduction({ mark }: { mark: (id: string) => void }) {
  const [rod, setRod] = useState<RodKey>("copper");
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const tested = useRef(new Set<boolean>());
  const done = (secs: number | null) => {
    tested.current.add(RODS[rod].metal);
    if (tested.current.size === 2) mark("conduct");
    setResult(secs === null ? `${RODS[rod].label} is a poor conductor (an insulator): after 20 seconds the far pins are still stuck.` : `${RODS[rod].label} is a good conductor: all the wax pins dropped in ${secs.toFixed(1)} s.`);
  };
  return (
    <>
      <Scene camera={{ position: [0, 2, 4.4], fov: 45 }} target={[0, 0.9, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        <HeatedRod key={`${rod}-${run}`} rod={rod} run={run > 0} onDone={done} />
        <Box s={[0.3, 1, 0.3]} p={[2.3, 0.5, 0]} c="#57534E" />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(RODS) as RodKey[]).map((k) => (
            <Pill
              key={k}
              active={rod === k}
              onClick={() => {
                setRod(k);
                setRun(0);
                setResult(null);
              }}
            >
              {RODS[k].label}
            </Pill>
          ))}
        </PillRow>
        <div>
          <CheckButton
            onClick={() => {
              setResult(null);
              setRun((r) => r + 1);
            }}
          >
            Heat one end
          </CheckButton>
        </div>
        <Note tone={result ? "info" : undefined}>{result ?? "Wax pins are stuck along the rod. Heat travels along the rod by conduction and melts the wax, so the pins drop one by one."}</Note>
      </InfoBar>
    </>
  );
}

function HeatedRod({ rod, run, onDone }: { rod: RodKey; run: boolean; onDone: (secs: number | null) => void }) {
  const front = useRef(0);
  const time = useRef(0);
  const pins = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const fired = useRef(false);
  const L = 4;
  useFrame((_, dt) => {
    if (!run) return;
    time.current += dt * 2;
    front.current = Math.min(1, front.current + dt * 2 * RODS[rod].speed * 0.12);
    pins.current?.children.forEach((pin, i) => {
      const at = (i + 1) / 6;
      if (front.current >= at) pin.position.y = Math.max(0.05, pin.position.y - dt * 3);
    });
    if (glow.current) {
      glow.current.scale.x = Math.max(0.001, front.current * L);
      glow.current.position.x = -2 + (front.current * L) / 2;
    }
    if (!fired.current && (front.current >= 5 / 6 || time.current >= 20)) {
      fired.current = true;
      onDone(front.current >= 5 / 6 ? time.current : null);
    }
  });
  return (
    <group>
      <mesh position={[0, 1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, L, 16]} />
        <meshStandardMaterial color={RODS[rod].color} metalness={RODS[rod].metal ? 0.6 : 0} roughness={0.35} transparent={rod === "glass"} opacity={rod === "glass" ? 0.6 : 1} />
      </mesh>
      <mesh ref={glow} position={[-2, 1, 0]} scale={[0.001, 1, 1]}>
        <boxGeometry args={[1, 0.18, 0.18]} />
        <meshBasicMaterial color="#F97316" transparent opacity={0.45} />
      </mesh>
      <group ref={pins}>
        {[1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[-2 + (i * L) / 6, 0.82, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.3, 6]} />
            <meshStandardMaterial color="#78716C" />
          </mesh>
        ))}
      </group>
      {run && (
        <mesh position={[-2, 0.55, 0]}>
          <coneGeometry args={[0.15, 0.5, 14]} />
          <meshBasicMaterial color="#60A5FA" />
        </mesh>
      )}
      <Cyl rt={0.2} h={0.3} p={[-2, 0.15, 0]} c="#334155" />
    </group>
  );
}

function Convection({ mark }: { mark: (id: string) => void }) {
  const [on, setOn] = useState(false);
  return (
    <>
      <Scene camera={{ position: [0, 1.8, 5], fov: 45 }} target={[0, 1.2, 0]} bg="#F0F9FF">
        <Floor color="#E0F2FE" />
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[1, 1, 2, 40, 1, true]} />
          <meshStandardMaterial color="#E0F2FE" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <mesh position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.97, 0.97, 1.8, 40]} />
          <meshStandardMaterial color="#7DD3FC" transparent opacity={0.25} depthWrite={false} />
        </mesh>
        <ConvectionDots on={on} />
        {on && (
          <mesh position={[-0.5, 0.05, 0]}>
            <coneGeometry args={[0.18, 0.5, 14]} />
            <meshBasicMaterial color="#F97316" />
          </mesh>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div>
          <CheckButton
            onClick={() => {
              setOn((o) => !o);
              mark("convect");
            }}
          >
            {on ? "Turn off the burner" : "Heat one side"}
          </CheckButton>
        </div>
        <Note>Heated water expands, becomes lighter and rises; cooler, denser water sinks to take its place. This circular flow is a convection current. It happens in liquids and gases.</Note>
      </InfoBar>
    </>
  );
}

function ConvectionDots({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const phases = useMemo(() => Array.from({ length: 26 }, (_, i) => i / 26), []);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      if (!on) {
        c.position.set(Math.cos(i * 1.7) * 0.6, 0.5 + (i % 5) * 0.3, Math.sin(i * 1.7) * 0.6);
        return;
      }
      const t = (phases[i]! + clock.elapsedTime * 0.12) % 1;
      const a = t * Math.PI * 2;
      // Loop: up the left (over the flame), across, down the right, back.
      c.position.set(-Math.cos(a) * 0.55, 1.2 + Math.sin(a) * 0.75, (i % 3) * 0.2 - 0.2);
      const hot = Math.cos(a) > 0.3 ? 1 : 0;
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(hot ? "#EF4444" : "#2563EB");
    });
  });
  return (
    <group ref={ref}>
      {phases.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.05, 8, 6]} />
          <meshStandardMaterial color="#2563EB" />
        </mesh>
      ))}
    </group>
  );
}

function Expansion({ mark }: { mark: (id: string) => void }) {
  const [hot, setHot] = useState(false);
  const [tries, setTries] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const wasHot = useRef(false);
  const push = () => {
    setTries((t) => t + 1);
    if (hot) {
      wasHot.current = true;
      mark("stuck");
      setMsg("Stuck! Heating made the metal ball expand, so it is now too big for the ring.");
    } else {
      if (wasHot.current) mark("passes");
      setMsg("It passes through. A cool ball is just small enough to fit the ring.");
    }
  };
  return (
    <>
      <Scene camera={{ position: [0, 1.6, 4.4], fov: 45 }} target={[0, 1.4, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        <Cyl rt={0.04} h={1.6} p={[0.9, 0.8, 0]} c="#57534E" />
        <mesh position={[0, 1.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.05, 12, 40]} />
          <meshStandardMaterial color="#9CA3AF" metalness={0.6} roughness={0.3} />
        </mesh>
        <Box s={[0.9, 0.04, 0.04]} p={[0.45, 1.4, 0]} c="#57534E" />
        <BallOnChain key={tries} hot={hot} pushing={tries > 0} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="flex flex-wrap gap-2">
          <Pill
            active={hot}
            onClick={() => {
              setHot(true);
              setMsg(null);
            }}
          >
            Heat the ball
          </Pill>
          <Pill
            active={!hot}
            tone="sky"
            onClick={() => {
              setHot(false);
              setMsg(null);
            }}
          >
            Cool the ball
          </Pill>
          <CheckButton onClick={push}>Push it through the ring</CheckButton>
        </div>
        <Note>{msg ?? "Most solids expand when heated and contract when cooled. Try the ball both ways."}</Note>
      </InfoBar>
    </>
  );
}

function BallOnChain({ hot, pushing }: { hot: boolean; pushing: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (pushing) t.current = Math.min(1, t.current + dt * 0.9);
    const travel = hot ? Math.min(t.current, 0.45) : t.current;
    ref.current.position.y = 2.4 - travel * 2;
    const s = THREE.MathUtils.damp(ref.current.scale.x, hot ? 1.18 : 1, 6, dt);
    ref.current.scale.setScalar(s);
  });
  return (
    <group ref={ref} position={[0, 2.4, 0]}>
      <mesh>
        <sphereGeometry args={[0.32, 28, 20]} />
        <meshStandardMaterial color={hot ? "#EA580C" : "#9CA3AF"} emissive={hot ? "#F97316" : "#000000"} emissiveIntensity={hot ? 0.5 : 0} metalness={0.5} roughness={0.35} />
      </mesh>
      <Cyl rt={0.015} h={0.8} p={[0, 0.7, 0]} c="#57534E" />
    </group>
  );
}

// Specific heat: the same heat warms 1 kg of different materials by different amounts.
const SPEC = {
  water: { label: "Water", c: 4200, color: "#38BDF8", liquid: true },
  kerosene: { label: "Kerosene", c: 2100, color: "#FDE68A", liquid: true },
  aluminium: { label: "Aluminium", c: 900, color: "#E5E7EB", liquid: false },
  iron: { label: "Iron", c: 460, color: "#78716C", liquid: false },
  copper: { label: "Copper", c: 385, color: "#C2410C", liquid: false },
} as const;
type SpecKey = keyof typeof SPEC;
const HEAT_Q = 42000;
const START_T = 25;
const METALS: SpecKey[] = ["aluminium", "iron", "copper"];

function SpecificHeat({ mark }: { mark: (id: string) => void }) {
  const [mat, setMat] = useState<SpecKey>("water");
  const [run, setRun] = useState(0);
  const [temp, setTemp] = useState(START_T);
  const [results, setResults] = useState<Partial<Record<SpecKey, number>>>({});
  const m = SPEC[mat];
  const rise = HEAT_Q / m.c;
  const done = () => {
    const next = { ...results, [mat]: rise };
    setResults(next);
    if (next.water !== undefined && METALS.some((k) => next[k] !== undefined)) mark("specific");
  };
  const tested = (Object.keys(SPEC) as SpecKey[]).filter((k) => results[k] !== undefined);
  return (
    <>
      <Scene camera={{ position: [0, 1.9, 4.6], fov: 45 }} target={[0, 1.1, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        <Box s={[1.5, 0.3, 1.1]} p={[0, 0.15, 0]} c="#44403C" />
        <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.42, 32]} />
          <meshStandardMaterial color="#7F1D1D" emissive="#EF4444" emissiveIntensity={run > 0 && temp < START_T + rise - 0.5 ? 1 : 0.05} />
        </mesh>
        {m.liquid ? (
          <group position={[0, 0.32, 0]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.45, 0.42, 0.9, 32, 1, true]} />
              <meshStandardMaterial color="#E0F2FE" transparent opacity={0.3} side={THREE.DoubleSide} />
            </mesh>
            <Cyl rt={0.43} rb={0.41} h={0.6} p={[0, 0.3, 0]} c={m.color} />
          </group>
        ) : (
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.8, 0.46, 0.7]} />
            <meshStandardMaterial color={m.color} metalness={0.6} roughness={0.35} />
          </mesh>
        )}
        <SpecThermo key={`${mat}-${run}`} running={run > 0} rise={rise} onTemp={setTemp} onDone={done} />
        <Label text={`${Math.round(temp)} °C`} width={0.9} height={0.36} position={[0.75, 2.1, 0]} bg="#FFFFFF" fg={C.ink} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(SPEC) as SpecKey[]).map((k) => (
            <Pill
              key={k}
              active={mat === k}
              onClick={() => {
                setMat(k);
                setRun(0);
                setTemp(START_T);
              }}
            >
              {SPEC[k].label}
            </Pill>
          ))}
          <CheckButton
            onClick={() => {
              setTemp(START_T);
              setRun((r) => r + 1);
            }}
          >
            Heat for 60 s
          </CheckButton>
        </PillRow>
        <div className="flex flex-wrap gap-2">
          <Readout label="Heat given Q" value="42,000 J (700 W × 60 s)" />
          <Readout label="Mass m" value="1 kg" />
          <Readout label="Specific heat c" value={`${m.c} J/kg °C`} />
        </div>
        {tested.length > 0 && (
          <div className="grid gap-1 text-xs sm:grid-cols-[90px_1fr_70px]">
            {tested.map((k) => (
              <div key={k} className="contents">
                <span className="font-bold">{SPEC[k].label}</span>
                <span className="rounded-full bg-[#F1F5F9]">
                  <span className="block h-3 rounded-full" style={{ width: `${Math.min(100, (results[k]! / 110) * 100)}%`, background: k === "aluminium" ? "#94A3B8" : SPEC[k].color }} />
                </span>
                <span className="tabular-nums">+{round1(results[k]!)} °C</span>
              </div>
            ))}
          </div>
        )}
        <Note>
          The same heat raises the temperature of 1 kg of copper by about 109 °C but 1 kg of water by only 10 °C. Water has a very high specific heat capacity (4200 J/kg °C), so it warms up and cools
          down slowly. Q = m × c × ΔT.
        </Note>
      </InfoBar>
    </>
  );
}

function SpecThermo({ running, rise, onTemp, onDone }: { running: boolean; rise: number; onTemp: (t: number) => void; onDone: () => void }) {
  const col = useRef<THREE.Mesh>(null);
  const p = useRef(0);
  const shown = useRef(START_T);
  const fin = useRef(false);
  const temp = useLatest(onTemp);
  const done = useLatest(onDone);
  useFrame((_, dt) => {
    if (running && !fin.current) {
      p.current = Math.min(1, p.current + dt / 3);
      const T = START_T + rise * p.current;
      if (Math.round(T) !== Math.round(shown.current)) temp.current(T);
      shown.current = T;
      if (p.current >= 1) {
        fin.current = true;
        temp.current(T);
        done.current();
      }
    }
    if (col.current) {
      const h = 0.25 + (Math.max(0, shown.current) / 150) * 1.2;
      col.current.scale.y = h;
      col.current.position.y = 0.72 + h / 2;
    }
  });
  return (
    <group position={[0.18, 0, 0.1]}>
      <mesh position={[0, 1.45, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.5, 16]} />
        <meshStandardMaterial color="#F8FAFC" transparent opacity={0.55} />
      </mesh>
      <mesh ref={col} position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 1, 12]} />
        <meshStandardMaterial color="#DC2626" emissive="#B91C1C" emissiveIntensity={0.4} />
      </mesh>
      <Sph rad={0.06} p={[0, 0.72, 0]} c="#DC2626" />
    </group>
  );
}

// Latent heat: heating 1 kg of ice from −20 °C until it all turns to steam.
const LQ1 = 20 * 2.1;
const LQ2 = LQ1 + 336;
const LQ3 = LQ2 + 420;
const LQ4 = LQ3 + 2256;
const LRATE = 100;
function latentAt(q: number) {
  if (q < LQ1) return { T: -20 + q / 2.1, ice: 1, steam: 0, phase: "Ice warming up" };
  if (q < LQ2) return { T: 0, ice: 1 - (q - LQ1) / 336, steam: 0, phase: "Melting: ice + water" };
  if (q < LQ3) return { T: (q - LQ2) / 4.2, ice: 0, steam: 0, phase: "Water warming up" };
  if (q < LQ4) return { T: 100, ice: 0, steam: (q - LQ3) / 2256, phase: "Boiling: water + steam" };
  return { T: 100, ice: 0, steam: 1, phase: "All steam" };
}

function LatentHeat({ mark }: { mark: (id: string) => void }) {
  const [q, setQ] = useState(0);
  const [on, setOn] = useState(false);
  const [gen, setGen] = useState(0);
  const st = latentAt(q);
  const report = (v: number) => {
    setQ(v);
    if (v >= LQ2) mark("melt");
    if (v >= LQ3 + 150) mark("boil");
    if (v >= LQ4) setOn(false);
  };
  const pts = Array.from({ length: 81 }, (_, i) => (i / 80) * q).map((x) => `${(x / LQ4) * 100},${100 - ((latentAt(x).T + 20) / 130) * 100}`);
  const y0 = 100 - (20 / 130) * 100;
  const y100 = 100 - (120 / 130) * 100;
  return (
    <>
      <Scene camera={{ position: [0, 1.9, 4.4], fov: 45 }} target={[0, 0.9, 0]} bg="#F0F9FF">
        <Floor color="#E0F2FE" />
        <Box s={[1.5, 0.3, 1.1]} p={[0, 0.15, 0]} c="#44403C" />
        <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.42, 32]} />
          <meshStandardMaterial color="#7F1D1D" emissive="#EF4444" emissiveIntensity={on ? 1 : 0.05} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.55, 0.5, 1.2, 32, 1, true]} />
          <meshStandardMaterial color="#E0F2FE" transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>
        <LatentContents st={st} />
        <Label text={`${round1(st.T)} °C`} width={1} height={0.36} position={[0.95, 1.7, 0]} bg="#FFFFFF" fg={C.ink} />
        {on && <LatentDriver key={gen} start={q} onQ={report} />}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={() => setOn((o) => !o)} disabled={q >= LQ4}>
            {on ? "Pause" : q > 0 ? "Keep heating" : "Start heating"}
          </CheckButton>
          <Pill
            onClick={() => {
              setOn(false);
              setQ(0);
              setGen((g) => g + 1);
            }}
          >
            Start again
          </Pill>
          <Readout label="Temperature" value={`${round1(st.T)} °C`} />
          <Readout label="State" value={st.phase} />
          <Readout label="Heat given" value={`${Math.round(q)} kJ`} />
        </div>
        <div className="rounded-xl bg-white p-2 ring-1 ring-[#E0F2FE]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-28 w-full" aria-label="Temperature against heat supplied">
            <line x1="0" x2="100" y1={y0} y2={y0} stroke="#7DD3FC" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <line x1="0" x2="100" y1={y100} y2={y100} stroke="#FCA5A5" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {q > 0 && <polyline points={pts.join(" ")} fill="none" stroke="#EA580C" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
          </svg>
          <div className="mt-1 flex justify-between text-[11px] text-[#57534E]">
            <span>Heat supplied →</span>
            <span>Blue line 0 °C, red line 100 °C</span>
          </div>
        </div>
        <Note>
          While ice melts and water boils, the temperature stays fixed even though heat keeps flowing in. This hidden (latent) heat breaks the bonds between molecules: 336 kJ melts 1 kg of ice at 0 °C
          (latent heat of fusion) and 2256 kJ turns 1 kg of water at 100 °C into steam (latent heat of vaporisation).
        </Note>
      </InfoBar>
    </>
  );
}

function LatentDriver({ start, onQ }: { start: number; onQ: (q: number) => void }) {
  const q = useRef(start);
  const cb = useLatest(onQ);
  useFrame((_, dt) => {
    if (q.current >= LQ4) return;
    q.current = Math.min(LQ4, q.current + Math.min(dt, 0.05) * LRATE);
    cb.current(q.current);
  });
  return null;
}

function LatentContents({ st }: { st: ReturnType<typeof latentAt> }) {
  const bubbles = useRef<(THREE.Mesh | null)[]>([]);
  const water = 1 - st.ice - st.steam;
  const wh = 0.75 * water + 0.02;
  const boiling = st.T >= 100 && st.steam < 1;
  useFrame(({ clock }) => {
    bubbles.current.forEach((b, i) => {
      if (!b) return;
      const a = (clock.elapsedTime * 0.8 + i / 8) % 1;
      b.visible = boiling;
      if (i < 5) b.position.set(Math.cos(i * 1.7) * 0.25, 0.36 + a * Math.max(0.05, wh - 0.06), Math.sin(i * 1.7) * 0.25);
      else b.position.set(Math.cos(i) * 0.2, 0.4 + wh + a * 0.9, Math.sin(i) * 0.15);
      b.scale.setScalar(i < 5 ? 0.04 : 0.1 + a * 0.15);
    });
  });
  const cube = 0.34 * Math.cbrt(Math.max(st.ice, 0.001));
  const ICE: [number, number][] = [
    [-0.18, -0.12],
    [0.18, 0.1],
    [0.0, 0.2],
    [-0.12, 0.16],
  ];
  return (
    <group>
      {water > 0.01 && (
        <mesh position={[0, 0.32 + wh / 2, 0]}>
          <cylinderGeometry args={[0.5, 0.48, wh, 32]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.55} />
        </mesh>
      )}
      {st.ice > 0.01 &&
        ICE.map(([x, z], i) => (
          <mesh key={i} position={[x, 0.32 + Math.max(cube / 2, water > 0.01 ? wh - cube * 0.15 : 0) + (i > 1 && water < 0.2 ? cube * 0.9 : 0), z]} rotation={[0.2 * i, 0.5 * i, 0]}>
            <boxGeometry args={[cube, cube, cube]} />
            <meshStandardMaterial color="#F0F9FF" transparent opacity={0.9} roughness={0.1} />
          </mesh>
        ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bubbles.current[i] = m;
          }}
        >
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color={i < 5 ? "#E0F2FE" : "#F8FAFC"} transparent opacity={i < 5 ? 0.8 : 0.6} />
        </mesh>
      ))}
    </group>
  );
}
