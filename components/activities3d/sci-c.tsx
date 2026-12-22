"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Clapperboard, LifeBuoy, Salad, Shovel } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type FoodKey, type GameConfig, type PlateCheck, type RescueKey, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { ValueSlider } from "./games-c";
import { Box, Cone, Cyl, Model, Person, Sph } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, useLatest, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Cloud, Label, Scene, Tree } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

// ═════════════════════════════════════════════════════════════════════
// Plate builder: nutrients, balanced diet and deficiency foods.
// ═════════════════════════════════════════════════════════════════════
type Nut = [carb: number, protein: number, fat: number, vit: number, fibre: number];
const NUTRIENTS = ["Carbohydrates", "Proteins", "Fats", "Vitamins & minerals", "Fibre"] as const;
const NUT_COLORS = ["#F59E0B", "#DC2626", "#EAB308", "#16A34A", "#7C3AED"];
const FOODS: Record<FoodKey, { label: string; color: string; n: Nut; tags: ("vitA" | "vitC" | "iron" | "calcium")[]; fireless: boolean; junk?: boolean }> = {
  roti: { label: "Roti", color: "#D6A56B", n: [3, 1, 0, 0, 2], tags: [], fireless: false },
  rice: { label: "Rice", color: "#FAFAF9", n: [3, 1, 0, 0, 1], tags: [], fireless: false },
  dal: { label: "Dal", color: "#FACC15", n: [1, 3, 0, 1, 2], tags: ["iron"], fireless: false },
  egg: { label: "Boiled egg", color: "#FFFBEB", n: [0, 3, 2, 1, 0], tags: ["vitA"], fireless: false },
  milk: { label: "Milk", color: "#FFFFFF", n: [1, 2, 1, 1, 0], tags: ["calcium", "vitA"], fireless: true },
  paneer: { label: "Paneer", color: "#FEFCE8", n: [0, 3, 2, 1, 0], tags: ["calcium"], fireless: true },
  fish: { label: "Fish", color: "#94A3B8", n: [0, 3, 1, 1, 0], tags: ["vitA"], fireless: false },
  curd: { label: "Curd", color: "#F8FAFC", n: [1, 2, 1, 1, 0], tags: ["calcium"], fireless: true },
  sprouts: { label: "Sprouts", color: "#A3E635", n: [2, 3, 0, 2, 3], tags: ["iron", "vitC"], fireless: true },
  nuts: { label: "Dry fruits & nuts", color: "#A16207", n: [1, 2, 3, 1, 2], tags: ["iron"], fireless: true },
  ghee: { label: "Ghee", color: "#FDE047", n: [0, 0, 3, 0, 0], tags: [], fireless: true },
  jaggery: { label: "Jaggery", color: "#92400E", n: [3, 0, 0, 1, 0], tags: ["iron"], fireless: true },
  apple: { label: "Apple", color: "#DC2626", n: [2, 0, 0, 2, 2], tags: [], fireless: true },
  banana: { label: "Banana", color: "#FDE047", n: [3, 0, 0, 2, 2], tags: [], fireless: true },
  orange: { label: "Orange", color: "#F97316", n: [2, 0, 0, 3, 2], tags: ["vitC"], fireless: true },
  carrot: { label: "Carrot", color: "#EA580C", n: [1, 0, 0, 3, 2], tags: ["vitA"], fireless: true },
  spinach: { label: "Spinach (palak)", color: "#15803D", n: [0, 1, 0, 3, 3], tags: ["iron", "vitA"], fireless: false },
  salad: { label: "Cucumber-tomato salad", color: "#22C55E", n: [1, 0, 0, 2, 3], tags: ["vitC"], fireless: true },
  chips: { label: "Potato chips", color: "#FCD34D", n: [2, 0, 3, 0, 0], tags: [], fireless: true, junk: true },
  sweets: { label: "Sweets", color: "#FB923C", n: [3, 0, 2, 0, 0], tags: [], fireless: true, junk: true },
  poha: { label: "Dahi poha", color: "#FEF08A", n: [3, 1, 1, 1, 1], tags: ["iron"], fireless: true },
  peanuts: { label: "Roasted peanuts", color: "#C08552", n: [1, 3, 3, 1, 2], tags: [], fireless: true },
};
const ALL_FOODS = Object.keys(FOODS) as FoodKey[];
const MAX_ITEMS = 6;

function sums(items: FoodKey[]): Nut {
  const s: Nut = [0, 0, 0, 0, 0];
  items.forEach((f) => FOODS[f].n.forEach((v, i) => (s[i] += v)));
  return s;
}

/** Returns null when the plate passes, else the reason it fails. */
function checkPlate(items: FoodKey[], check: PlateCheck): string | null {
  if (items.length < 2) return "Add at least two foods.";
  const [carb, protein, fat, vit, fibre] = sums(items);
  const has = (t: "vitA" | "vitC" | "iron" | "calcium") => items.some((f) => FOODS[f].tags.includes(t));
  const junk = items.filter((f) => FOODS[f].junk);
  switch (check) {
    case "balanced":
      if (junk.length) return `Swap the ${junk.map((j) => FOODS[j].label.toLowerCase()).join(" and ")} for something healthier.`;
      if (carb < 3) return "Not enough energy foods (carbohydrates) like roti, rice or poha.";
      if (carb > 7) return "Too many carbohydrates. Make room for body-building and protective foods.";
      if (protein < 3) return "Not enough body-building foods (proteins) like dal, milk, eggs or sprouts.";
      if (fat > 4) return "Too much fat. A little ghee or nuts is enough.";
      if (vit < 3) return "Add protective foods (vitamins and minerals): fruits and vegetables.";
      if (fibre < 3) return "Add roughage (fibre) from whole grains, fruits and vegetables.";
      return null;
    case "protein":
      return protein >= 6 ? null : "Needs more proteins for growth and repair: dal, paneer, eggs, sprouts, milk or peanuts.";
    case "energy":
      return carb + fat >= 8 ? null : "Needs more energy-giving foods: carbohydrates and some fats.";
    case "vitA":
      return has("vitA") ? null : "Vitamin A keeps eyes healthy and prevents night blindness: carrots, spinach, milk, eggs, fish.";
    case "vitC":
      return has("vitC") ? null : "Vitamin C prevents scurvy (bleeding gums): oranges, tomatoes, sprouts.";
    case "iron":
      return has("iron") ? null : "Iron prevents anaemia: spinach, jaggery, dal, sprouts, dry fruits.";
    case "calcium":
      return has("calcium") ? null : "Calcium builds strong bones and teeth: milk, curd, paneer.";
    case "fibre":
      return fibre >= 6 ? null : "Needs more roughage (fibre) to help digestion: fruits, vegetables, sprouts, whole grains.";
    case "fireless": {
      const cooked = items.filter((f) => !FOODS[f].fireless);
      return cooked.length ? `${cooked.map((c) => FOODS[c].label).join(", ")} must be cooked on a fire. Choose ready-to-eat foods.` : null;
    }
    case "nojunk":
      return junk.length ? "Junk food has lots of fat and sugar but few nutrients. Leave it out." : null;
  }
}

const PLATE_SPOTS: V3[] = [
  [0, 0, 0],
  [0.95, 0, -0.3],
  [0.55, 0, 0.85],
  [-0.55, 0, 0.85],
  [-0.95, 0, -0.3],
  [0, 0, -1.0],
];

function FoodModel({ f }: { f: FoodKey }) {
  const c = FOODS[f].color;
  const bowl = (fill: string, inner?: ReactNode) => (
    <group>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.36, 0.26, 0.28, 24, 1, true]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.04, 24]} />
        <meshStandardMaterial color={fill} />
      </mesh>
      {inner}
    </group>
  );
  const bits = (n: number, color: string, r = 0.05, h = 0.26) =>
    Array.from({ length: n }, (_, i) => <Sph key={i} rad={r} p={[Math.cos(i * 2.4) * 0.22 * Math.sqrt((i + 1) / n), h, Math.sin(i * 2.4) * 0.22 * Math.sqrt((i + 1) / n)]} c={color} />);
  switch (f) {
    case "roti":
      return (
        <group>
          {[0, 1, 2].map((i) => (
            <Cyl key={i} rt={0.42} h={0.03} p={[0, 0.03 + i * 0.035, 0]} c={i === 2 ? "#C2863F" : c} />
          ))}
        </group>
      );
    case "rice":
      return bowl("#FAFAF9", <Sph rad={0.3} p={[0, 0.2, 0]} s={[1, 0.5, 1]} c="#FAFAF9" />);
    case "dal":
      return bowl(c);
    case "curd":
      return bowl("#FFFFFF");
    case "ghee":
      return <group scale={0.7}>{bowl(c)}</group>;
    case "poha":
      return bowl(c, bits(8, "#FDE047", 0.05));
    case "sprouts":
      return bowl("#ECFCCB", bits(14, c, 0.05));
    case "nuts":
      return bowl("#FDE68A", bits(10, c, 0.06));
    case "peanuts":
      return bowl("#FDE68A", bits(12, c, 0.05));
    case "egg":
      return (
        <group>
          <Sph rad={0.2} p={[-0.12, 0.08, 0]} s={[1, 0.5, 1.3]} c={c} />
          <Sph rad={0.2} p={[0.14, 0.08, 0]} s={[1, 0.5, 1.3]} c={c} />
          <Sph rad={0.09} p={[-0.12, 0.17, 0]} c="#FBBF24" />
          <Sph rad={0.09} p={[0.14, 0.17, 0]} c="#FBBF24" />
        </group>
      );
    case "milk":
      return (
        <group>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.2, 0.16, 0.7, 20]} />
            <meshStandardMaterial color="#E0F2FE" transparent opacity={0.4} />
          </mesh>
          <Cyl rt={0.18} rb={0.155} h={0.6} p={[0, 0.31, 0]} c="#FFFFFF" />
        </group>
      );
    case "paneer":
      return (
        <group>
          {[[-0.12, -0.1], [0.12, -0.1], [0, 0.12], [0.18, 0.15]].map(([x, z], i) => (
            <Box key={i} s={[0.2, 0.2, 0.2]} p={[x!, 0.1 + (i === 3 ? 0.2 : 0), z!]} c={c} />
          ))}
        </group>
      );
    case "fish":
      return <Model name="fish" scale={0.55} position={[0, 0.15, 0]} />;
    case "apple":
      return <Model name="apple" scale={0.8} />;
    case "banana":
      return (
        <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.32, 0.08, 10, 20, Math.PI * 0.9]} />
          <meshStandardMaterial color={c} />
        </mesh>
      );
    case "orange":
      return (
        <group>
          <Sph rad={0.25} p={[0, 0.25, 0]} c={c} />
          <Sph rad={0.04} p={[0, 0.5, 0]} c="#15803D" />
        </group>
      );
    case "carrot":
      return (
        <group>
          {[-0.12, 0.12].map((z) => (
            <group key={z} position={[0, 0.1, z]}>
              <Cone rad={0.08} h={0.6} r={[0, 0, Math.PI / 2]} c={c} />
              <Cone rad={0.06} h={0.2} p={[-0.38, 0, 0]} r={[0, 0, -Math.PI / 2]} c="#16A34A" />
            </group>
          ))}
        </group>
      );
    case "spinach":
      return bowl("#14532D", bits(9, c, 0.09, 0.3));
    case "salad":
      return (
        <group>
          {Array.from({ length: 7 }, (_, i) => (
            <Cyl key={i} rt={0.1} h={0.04} p={[Math.cos(i * 0.9) * 0.22, 0.04 + (i % 2) * 0.04, Math.sin(i * 0.9) * 0.22]} c={i % 2 ? "#DC2626" : "#86EFAC"} />
          ))}
        </group>
      );
    case "chips":
      return (
        <group>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 1.3) * 0.2, 0.05 + i * 0.02, Math.sin(i * 1.3) * 0.2]} rotation={[0.4 * i, i, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.015, 12]} />
              <meshStandardMaterial color={c} />
            </mesh>
          ))}
        </group>
      );
    case "sweets":
      return <group>{bits(4, c, 0.12, 0.12)}</group>;
    case "jaggery":
      return <Box s={[0.35, 0.22, 0.3]} p={[0, 0.11, 0]} c={c} />;
  }
}

function Thali({ items, onRemove }: { items: FoodKey[]; onRemove: (i: number) => void }) {
  return (
    <group position={[0, 0.85, 0]}>
      <mesh receiveShadow castShadow>
        <cylinderGeometry args={[1.75, 1.7, 0.06, 48]} />
        <meshStandardMaterial color="#E5E7EB" metalness={0.35} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.72, 0.05, 8, 48]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.35} roughness={0.35} />
      </mesh>
      {items.map((f, i) => (
        <group
          key={`${f}-${i}`}
          position={[PLATE_SPOTS[i]![0], 0.04, PLATE_SPOTS[i]![2]]}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(i);
          }}
        >
          <FoodModel f={f} />
        </group>
      ))}
    </group>
  );
}

function NutrientBars({ items }: { items: FoodKey[] }) {
  const s = sums(items);
  return (
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
      {NUTRIENTS.map((n, i) => (
        <div key={n} className="flex items-center gap-2 text-xs">
          <span className="w-32 shrink-0 font-semibold text-[#57534E]">{n}</span>
          <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#F5F5F4]">
            <span className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${Math.min(100, (s[i]! / 10) * 100)}%`, background: NUT_COLORS[i] }} />
          </span>
          <span className="w-5 text-right font-bold tabular-nums">{s[i]}</span>
        </div>
      ))}
    </div>
  );
}

function FoodPalette({ foods, items, toggle, disabled }: { foods: FoodKey[]; items: FoodKey[]; toggle: (f: FoodKey) => void; disabled?: boolean }) {
  return (
    <PillRow>
      {foods.map((f) => (
        <Pill key={f} active={items.includes(f)} onClick={() => toggle(f)} disabled={disabled || (!items.includes(f) && items.length >= MAX_ITEMS)}>
          <span className="size-2.5 rounded-full ring-1 ring-black/15" style={{ background: FOODS[f].color }} />
          {FOODS[f].label}
        </Pill>
      ))}
    </PillRow>
  );
}

function PlateScene({ items, setItems, overlay, boom = 0 }: { items: FoodKey[]; setItems: (f: (i: FoodKey[]) => FoodKey[]) => void; overlay?: ReactNode; boom?: number }) {
  return (
    <Scene camera={{ position: [0, 4.6, 4.2], fov: 45 }} target={[0, 0.7, 0]} bg="#FFF7ED" overlay={overlay}>
      <mesh position={[0, 0.4, 0]} receiveShadow castShadow>
        <boxGeometry args={[6, 0.8, 4.2]} />
        <meshStandardMaterial color="#B45309" roughness={0.8} />
      </mesh>
      <Thali items={items} onRemove={(i) => setItems((list) => list.filter((_, k) => k !== i))} />
      <Floor color="#FDE68A" />
      <Burst trigger={boom} />
    </Scene>
  );
}

export function Plate(props: SimProps<"plate"> | GameProps<"plate">) {
  if (props.config.mode === "sim") return <PlateSim {...(props as SimProps<"plate">)} />;
  return <PlateGame {...(props as GameProps<"plate">)} />;
}

function PlateSim({ meta, config, onComplete }: SimProps<"plate">) {
  const cfg = config as Extract<SimConfig, { engine: "plate"; mode: "sim" }>;
  const goals = cfg.goals.map((g, i) => ({ id: `g${i}`, label: g.label }));
  return (
    <SimShell meta={meta} icon={Salad} goals={goals} onComplete={onComplete}>
      {(mark) => <PlateLab foods={cfg.foods ?? ALL_FOODS} goals={cfg.goals} mark={mark} />}
    </SimShell>
  );
}

function PlateLab({ foods, goals, mark }: { foods: FoodKey[]; goals: { check: PlateCheck; label: string }[]; mark: (id: string) => void }) {
  const [items, setItems] = useState<FoodKey[]>([]);
  const toggle = (f: FoodKey) => setItems((l) => (l.includes(f) ? l.filter((x) => x !== f) : l.length >= MAX_ITEMS ? l : [...l, f]));
  const status = goals.map((g) => checkPlate(items, g.check));
  useEffect(() => {
    status.forEach((s, i) => s === null && mark(`g${i}`));
  });
  const firstFail = status.find((s) => s !== null);
  return (
    <>
      <PlateScene items={items} setItems={setItems} />
      <InfoBar className="flex-col items-stretch">
        <FoodPalette foods={foods} items={items} toggle={toggle} />
        <NutrientBars items={items} />
        {items.length === 0 ? (
          <Note>Tap foods to put them on the thali (up to {MAX_ITEMS}). Tap a food on the plate, or its button again, to remove it.</Note>
        ) : firstFail ? (
          <Note>{firstFail}</Note>
        ) : (
          <Note tone="good">This plate meets every goal in your list!</Note>
        )}
      </InfoBar>
    </>
  );
}

function PlateGame({ meta, config, onScore }: GameProps<"plate">) {
  return (
    <Game3DShell meta={meta} icon={Salad} onScore={onScore}>
      {(api) => <PlatePlay api={api} rounds={config.rounds} />}
    </Game3DShell>
  );
}

function PlatePlay({ api, rounds }: { api: GameApi; rounds: { prompt: string; check: PlateCheck[] }[] }) {
  const [order] = useState(() => shuffled(rounds));
  const r = order[api.round % order.length]!;
  const [items, setItems] = useState<FoodKey[]>([]);
  const [boom, setBoom] = useState(0);
  const foods = useMemo(() => (r.check.includes("fireless") ? ALL_FOODS : ALL_FOODS), [r]);
  useEffect(() => setItems([]), [api.round]);
  const toggle = (f: FoodKey) => !api.locked && setItems((l) => (l.includes(f) ? l.filter((x) => x !== f) : l.length >= MAX_ITEMS ? l : [...l, f]));
  const serve = () => {
    if (api.locked) return;
    const fail = r.check.map((c) => checkPlate(items, c)).find((x) => x !== null);
    if (!fail) setBoom((b) => b + 1);
    api.answer(!fail, fail ?? undefined);
  };
  return (
    <>
      <PlateScene items={items} setItems={setItems} overlay={<PromptCard text={r.prompt} />} boom={boom} />
      <Controls>
        <FoodPalette foods={foods} items={items} toggle={toggle} disabled={api.locked} />
        <NutrientBars items={items} />
        <div className="flex justify-center">
          <CheckButton onClick={serve} disabled={items.length < 2 || api.locked}>
            Serve the plate
          </CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Disaster rescue: walk to the safest place before the hazard spreads.
// ═════════════════════════════════════════════════════════════════════
type RescueDef = { alert: string; map: string[]; targets: string; traps: (g: string[], x: number, z: number) => string | null; hazard?: "fire" | "water"; shake?: boolean; win: string; outdoor?: boolean };
const BLOCK = "#WSKA";
const near = (g: string[], x: number, z: number, chars: string) => {
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (chars.includes(g[z + dz]?.[x + dx] ?? "")) return true;
  return false;
};
const RESCUES: Record<RescueKey, RescueDef> = {
  earthquake: {
    alert: "Earthquake! The classroom is shaking. Drop, cover and hold on in the safest spot.",
    map: ["#WWWWWW#", "#......#", "#.T..T.#", "S......S", "#..C...#", "###E####"],
    targets: "T",
    traps: (g, x, z) =>
      g[z]![x] === "E"
        ? "Don't run outside while the ground is shaking: falling glass and bricks are dangerous. Take cover inside."
        : near(g, x, z, "W")
          ? "That spot is next to the windows. Glass can shatter in an earthquake. Get under a sturdy table."
          : near(g, x, z, "S")
            ? "That spot is next to a cupboard that could fall on you. Get under a sturdy table."
            : null,
    shake: true,
    win: "Drop, cover and hold on under a sturdy table, away from windows and cupboards.",
  },
  fire: {
    alert: "Fire in the kitchen! Get out through the exit. Never use the lift.",
    map: ["########", "#K..F..#", "#......#", "#.L.A..#", "#C.....E", "########"],
    targets: "E",
    traps: (g, x, z) => (g[z]![x] === "L" ? "Never use a lift in a fire: it can stop between floors and fill with smoke. Use the stairs or exit." : null),
    hazard: "fire",
    win: "Get out fast, stay low under the smoke, and never use the lift.",
  },
  flood: {
    alert: "Flood water is rising! Move to higher ground before it reaches you.",
    map: ["GGGGGGUU", "GG##GGUU", "GDG#GGGG", "GCGGGGGG", "GGGG##GG", "GGGGGGGG"],
    targets: "U",
    traps: (g, x, z) => (g[z]![x] === "D" ? "A cellar or low ground fills with water first. Always climb to higher ground." : null),
    hazard: "water",
    win: "In a flood, move to higher ground and stay out of flowing water.",
    outdoor: true,
  },
  lightning: {
    alert: "Thunderstorm with lightning! Find safe shelter.",
    map: ["GGGGGGGG", "GYGGGPGG", "GGGGGGGG", "GGGCGGGY", "GGPGGGGG", "GGGGG#HG"],
    targets: "H",
    traps: (g, x, z) =>
      g[z]![x] === "Y" ? "Never shelter under a tall tree: lightning often strikes the tallest object." : g[z]![x] === "P" ? "Stay away from metal poles: metal conducts electricity." : null,
    win: "Go inside a building. Avoid tall trees, metal poles and open fields.",
    outdoor: true,
  },
  cyclone: {
    alert: "Cyclone warning! Strong winds and high waves are coming. Reach the cyclone shelter.",
    map: ["BBBBBBBB", "BBBBBBBB", "GGGGGGGG", "GG##GCGG", "GYGGGGGG", "GGHGGGGG"],
    targets: "H",
    traps: (g, x, z) =>
      g[z]![x] === "B" ? "Stay away from the sea in a cyclone: storm waves can flood the beach." : g[z]![x] === "Y" ? "Trees and poles can fall in strong winds. Get to the shelter." : null,
    win: "Move away from the coast to a strong cyclone shelter before the storm arrives.",
    outdoor: true,
  },
};
const RW = 8;
const RH = 6;
const tilePos = (x: number, z: number): V3 => [(x - (RW - 1) / 2) * 1.05, 0, (z - (RH - 1) / 2) * 1.05];

function findChar(g: string[], ch: string): [number, number] {
  for (let z = 0; z < g.length; z++) {
    const x = g[z]!.indexOf(ch);
    if (x >= 0) return [x, z];
  }
  return [0, 0];
}

function bfs(g: string[], from: [number, number], to: [number, number], blocked: Set<string>): [number, number][] | null {
  const k = (x: number, z: number) => `${x},${z}`;
  const prev = new Map<string, string | null>([[k(...from), null]]);
  const q: [number, number][] = [from];
  while (q.length) {
    const [x, z] = q.shift()!;
    if (x === to[0] && z === to[1]) {
      const path: [number, number][] = [];
      let cur: string | null = k(x, z);
      while (cur) {
        const [a, b] = cur.split(",").map(Number) as [number, number];
        path.unshift([a, b]);
        cur = prev.get(cur) ?? null;
      }
      return path.slice(1);
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const nz = z + dz;
      const ch = g[nz]?.[nx];
      if (ch === undefined || BLOCK.includes(ch) || blocked.has(k(nx, nz)) || prev.has(k(nx, nz))) continue;
      prev.set(k(nx, nz), k(x, z));
      q.push([nx, nz]);
    }
  }
  return null;
}

export function Rescue({ meta, config, onScore }: GameProps<"rescue">) {
  return (
    <Game3DShell meta={meta} icon={LifeBuoy} onScore={onScore}>
      {(api) => <RescuePlay api={api} scenarios={config.scenarios} />}
    </Game3DShell>
  );
}

function RescuePlay({ api, scenarios }: { api: GameApi; scenarios: RescueKey[] }) {
  const [order] = useState(() => shuffled(scenarios));
  const key = order[api.round % order.length]!;
  const def = RESCUES[key];
  // Mirror the map on alternate plays of the same scenario so it isn't memorised.
  const grid = useMemo(() => (Math.floor(api.round / order.length) % 2 ? def.map.map((row) => [...row].reverse().join("")) : def.map), [api.round, order.length, def]);
  const [pos, setPos] = useState<[number, number]>(() => findChar(grid, "C"));
  const [path, setPath] = useState<[number, number][]>([]);
  const [hazard, setHazard] = useState<Set<string>>(new Set());
  const [boom, setBoom] = useState(0);
  const over = useRef(false);
  const answer = useLatest(api.answer);
  const posRef = useLatest(pos);

  useEffect(() => {
    over.current = false;
    setPos(findChar(grid, "C"));
    setPath([]);
    const init = new Set<string>();
    if (def.hazard === "fire") {
      const [fx, fz] = findChar(grid, "F");
      init.add(`${fx},${fz}`);
    }
    setHazard(init);
  }, [grid, def]);

  const end = (ok: boolean, msg?: string) => {
    if (over.current) return;
    over.current = true;
    setPath([]);
    if (ok) setBoom((b) => b + 1);
    answer.current(ok, msg);
  };

  // Spreading hazard and time limit.
  useEffect(() => {
    if (!def.hazard) return;
    let ticks = 0;
    const id = setInterval(() => {
      if (over.current) return;
      ticks++;
      setHazard((h) => {
        const next = new Set(h);
        if (def.hazard === "fire") {
          for (const c of h) {
            const [x, z] = c.split(",").map(Number) as [number, number];
            const opts = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
              .map(([dx, dz]) => [x + dx, z + dz] as [number, number])
              .filter(([a, b]) => {
                const ch = grid[b]?.[a];
                return ch !== undefined && !BLOCK.includes(ch) && ch !== "E";
              });
            if (opts.length && Math.random() < 0.55) {
              const [a, b] = opts[Math.floor(Math.random() * opts.length)]!;
              next.add(`${a},${b}`);
            }
          }
        } else {
          const row = RH - 1 - Math.floor(ticks / 2);
          if (row >= 0) for (let x = 0; x < RW; x++) if (grid[row]![x] !== "U" && !BLOCK.includes(grid[row]![x]!)) next.add(`${x},${row}`);
        }
        return next;
      });
    }, def.hazard === "fire" ? 900 : 1300);
    return () => clearInterval(id);
  }, [def, grid]);

  useEffect(() => {
    if (hazard.has(`${pos[0]},${pos[1]}`)) end(false, def.hazard === "fire" ? "The fire reached you! Move to the exit straight away." : "The water reached you! Head for higher ground at once.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hazard, pos]);

  // Overall time limit.
  useEffect(() => {
    const t = setTimeout(() => end(false, `Too slow! ${def.win}`), 25000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.round]);

  const go = (x: number, z: number) => {
    if (over.current || api.locked) return;
    const p = bfs(grid, posRef.current, [x, z], hazard);
    if (p && p.length) setPath(p);
  };

  const arrive = (x: number, z: number) => {
    setPos([x, z]);
    setPath((p) => {
      const rest = p.slice(1);
      if (!rest.length && !over.current) {
        const ch = grid[z]![x]!;
        if (def.targets.includes(ch)) end(true);
        else {
          const trap = def.traps(grid, x, z);
          if (trap) end(false, trap);
        }
      }
      return rest;
    });
  };

  return (
    <Scene camera={{ position: [0, 8.4, 6.2], fov: 46 }} target={[0, 0, 0.4]} bg={def.outdoor ? (key === "lightning" || key === "cyclone" ? "#CBD5E1" : "#E0F2FE") : "#F5F5F4"} overlay={<PromptCard text={def.alert} />}>
      <RescueShake on={!!def.shake && !over.current}>
        {grid.map((row, z) =>
          [...row].map((ch, x) => <RescueTile key={`${x},${z}`} ch={ch} x={x} z={z} hazard={hazard.has(`${x},${z}`) ? def.hazard! : null} outdoor={!!def.outdoor} onTap={() => go(x, z)} />),
        )}
        <Walker pos={pos} next={path[0] ?? null} onArrive={arrive} />
      </RescueShake>
      {(key === "lightning" || key === "cyclone") && <Cloud position={[-2, 5, -5]} scale={1.4} />}
      <Burst trigger={boom} position={[...tilePos(...pos)].map((v, i) => (i === 1 ? 1.5 : v)) as V3} />
    </Scene>
  );
}

function RescueShake({ on, children }: { on: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.x = on ? Math.sin(clock.elapsedTime * 38) * 0.06 : 0;
    ref.current.position.z = on ? Math.cos(clock.elapsedTime * 31) * 0.04 : 0;
  });
  return <group ref={ref}>{children}</group>;
}

function RescueTile({ ch, x, z, hazard, outdoor, onTap }: { ch: string; x: number; z: number; hazard: "fire" | "water" | null; outdoor: boolean; onTap: () => void }) {
  const p = tilePos(x, z);
  const floor = ch === "B" ? "#FDE68A" : outdoor ? ((x + z) % 2 ? "#86EFAC" : "#7DD87F") : (x + z) % 2 ? "#E7E5E4" : "#D6D3D1";
  const tap = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onTap();
  };
  return (
    <group position={p}>
      <mesh position={[0, -0.05, 0]} receiveShadow onClick={tap}>
        <boxGeometry args={[1.03, 0.1, 1.03]} />
        <meshStandardMaterial color={ch === "U" ? "#A8A29E" : ch === "D" ? "#57534E" : floor} />
      </mesh>
      {ch === "#" && <Box s={[1.03, outdoor ? 1.1 : 0.45, 1.03]} p={[0, outdoor ? 0.55 : 0.22, 0]} c={outdoor ? "#B45309" : "#E7D9B8"} />}
      {ch === "W" && (
        <group>
          <Box s={[1.03, 0.3, 1.03]} p={[0, 0.15, 0]} c="#E7D9B8" />
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[0.95, 0.6, 0.2]} />
            <meshStandardMaterial color="#7DD3FC" transparent opacity={0.6} />
          </mesh>
        </group>
      )}
      {ch === "S" && (
        <group>
          <Box s={[0.9, 1.6, 0.6]} p={[0, 0.8, 0]} c="#92400E" />
          {[0.4, 0.9, 1.3].map((y) => (
            <Box key={y} s={[0.8, 0.25, 0.5]} p={[0, y, 0.06]} c={y > 1 ? C.sky : C.red} />
          ))}
        </group>
      )}
      {ch === "T" && (
        <group onClick={tap}>
          <Box s={[0.95, 0.08, 0.8]} p={[0, 0.62, 0]} c="#A16207" />
          {[[-0.4, -0.33], [0.4, -0.33], [-0.4, 0.33], [0.4, 0.33]].map(([a, b], i) => (
            <Box key={i} s={[0.07, 0.6, 0.07]} p={[a!, 0.3, b!]} c="#78350F" />
          ))}
        </group>
      )}
      {ch === "K" && (
        <group>
          <Box s={[0.95, 0.8, 0.9]} p={[0, 0.4, 0]} c="#78716C" />
          <Cyl rt={0.18} h={0.05} p={[0, 0.83, 0]} c={C.ink} />
        </group>
      )}
      {ch === "A" && <Box s={[0.9, 0.7, 0.9]} p={[0, 0.35, 0]} c="#A8A29E" />}
      {ch === "L" && (
        <group onClick={tap}>
          <Box s={[0.9, 1.3, 0.15]} p={[0, 0.65, -0.42]} c="#94A3B8" />
          <Label text="LIFT" width={0.7} height={0.25} position={[0, 1.15, -0.33]} bg="#FFFFFF" fg={C.ink} />
        </group>
      )}
      {ch === "E" && (
        <group onClick={tap}>
          <Box s={[0.12, 1.2, 0.12]} p={[0, 0.6, -0.42]} c={C.green} />
          <Box s={[0.12, 1.2, 0.12]} p={[0, 0.6, 0.42]} c={C.green} />
          <Label text="EXIT" width={0.8} height={0.3} position={[0, 1.35, 0]} bg={C.green} fg="#FFFFFF" billboard />
        </group>
      )}
      {ch === "U" && (
        <group onClick={tap}>
          {[0, 1, 2].map((i) => (
            <Box key={i} s={[1, 0.25, 0.33]} p={[0, 0.12 + i * 0.25, 0.33 - i * 0.33]} c="#D6D3D1" />
          ))}
        </group>
      )}
      {ch === "Y" && (
        <group onClick={tap}>
          <Tree scale={0.9} />
        </group>
      )}
      {ch === "P" && (
        <group onClick={tap}>
          <Cyl rt={0.06} h={2.2} p={[0, 1.1, 0]} c="#64748B" />
          <Box s={[0.7, 0.06, 0.06]} p={[0, 2.1, 0]} c="#64748B" />
        </group>
      )}
      {ch === "H" && (
        <group onClick={tap}>
          <Model name={outdoor ? "house" : "school"} scale={0.4} />
          <Label text="SHELTER" width={1} height={0.3} position={[0, 1.6, 0]} bg={C.green} fg="#FFFFFF" billboard />
        </group>
      )}
      {hazard === "fire" && <FireTile />}
      {hazard === "water" && (
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[1.05, 0.4, 1.05]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  );
}

function FireTile() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => (c.scale.y = 1 + Math.sin(clock.elapsedTime * 12 + i * 2) * 0.25));
  });
  return (
    <group ref={ref}>
      {[[-0.2, -0.15, 0.6], [0.2, 0.1, 0.8], [0, 0.2, 0.5], [-0.15, 0.2, 0.45]].map(([x, z, h], i) => (
        <mesh key={i} position={[x!, h! / 2, z!]}>
          <coneGeometry args={[0.18, h!, 10]} />
          <meshBasicMaterial color={i % 2 ? "#F97316" : "#FACC15"} />
        </mesh>
      ))}
    </group>
  );
}

function Walker({ pos, next, onArrive }: { pos: [number, number]; next: [number, number] | null; onArrive: (x: number, z: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  const arrive = useLatest(onArrive);
  const moving = useRef<string | null>(null);
  useEffect(() => {
    if (ref.current && !next) ref.current.position.set(...tilePos(...pos));
  }, [pos, next]);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g || !next) return;
    const t = new THREE.Vector3(...tilePos(...next));
    const d = t.clone().sub(g.position);
    const step = dt * 4.2;
    g.rotation.y = Math.atan2(d.x, d.z);
    if (d.length() <= step) {
      g.position.copy(t);
      const k = `${next[0]},${next[1]}`;
      if (moving.current !== k) {
        moving.current = k;
        arrive.current(next[0], next[1]);
      }
    } else {
      moving.current = null;
      g.position.add(d.normalize().multiplyScalar(step));
    }
  });
  return (
    <group ref={ref} position={tilePos(...pos)}>
      <group scale={0.55}>
        <Person shirt={C.orange} />
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Kitchen garden: sow, water, compost, sun and harvest over the days.
// ═════════════════════════════════════════════════════════════════════
type Seed = "tomato" | "spinach" | "beans" | "marigold";
const SEEDS: Record<Seed, { label: string; shade: boolean }> = {
  tomato: { label: "Tomato", shade: false },
  spinach: { label: "Spinach", shade: true },
  beans: { label: "Beans", shade: false },
  marigold: { label: "Marigold", shade: false },
};
type PlotState = { seed: Seed | null; growth: number; water: number; dry: number; compost: boolean; wilted: boolean };
const EMPTY_PLOT: PlotState = { seed: null, growth: 0, water: 0, dry: 0, compost: false, wilted: false };
type GTool = Seed | "water" | "compost" | "harvest";
const GARDEN_GOALS = [
  { id: "sow3", label: "Sow three different kinds of seeds" },
  { id: "compost", label: "Add compost to a planted bed" },
  { id: "mature", label: "Grow a plant until it is fully grown" },
  { id: "harvest", label: "Harvest your crop" },
  { id: "wilt", label: "Find out what happens without water" },
];

export function Garden({ meta, onComplete }: SimProps<"garden">) {
  return (
    <SimShell meta={meta} icon={Shovel} goals={GARDEN_GOALS} onComplete={onComplete}>
      {(mark) => <GardenLab mark={mark} />}
    </SimShell>
  );
}

function GardenLab({ mark }: { mark: (id: string) => void }) {
  const [plots, setPlots] = useState<PlotState[]>(() => Array.from({ length: 6 }, () => ({ ...EMPTY_PLOT })));
  const [tool, setTool] = useState<GTool>("tomato");
  const [sun, setSun] = useState(true);
  const [day, setDay] = useState(1);
  const [harvested, setHarvested] = useState(0);
  const [msg, setMsg] = useState("Pick a seed, then tap a bed to sow it. Water the beds and press Next day.");
  const sown = useRef(new Set<Seed>());

  const tap = (i: number) => {
    const p = plots[i]!;
    const set = (np: Partial<PlotState>) => setPlots((ps) => ps.map((x, k) => (k === i ? { ...x, ...np } : x)));
    if (tool in SEEDS) {
      if (p.seed) return setMsg("This bed already has a plant. Harvest it first or pick another bed.");
      set({ ...EMPTY_PLOT, seed: tool as Seed, water: 2 });
      sown.current.add(tool as Seed);
      if (sown.current.size >= 3) mark("sow3");
      return setMsg(`${SEEDS[tool as Seed].label} seeds sown about 1 cm deep, then watered.`);
    }
    if (!p.seed) return setMsg("Sow a seed in this bed first.");
    if (tool === "water") {
      set({ water: Math.min(6, p.water + 2), dry: 0 });
      return setMsg(p.water + 2 > 4 ? "Careful: too much water makes the soil soggy and roots rot." : "Watered. The soil is moist.");
    }
    if (tool === "compost") {
      set({ compost: true });
      mark("compost");
      return setMsg("Compost adds nutrients from rotted kitchen and garden waste. Plants grow faster.");
    }
    if (tool === "harvest") {
      if (p.growth < 6 || p.wilted) return setMsg("Not ready yet. Wait until the plant is fully grown.");
      setPlots((ps) => ps.map((x, k) => (k === i ? { ...EMPTY_PLOT } : x)));
      setHarvested((h) => h + 1);
      mark("harvest");
      return setMsg(`Harvested the ${SEEDS[p.seed].label.toLowerCase()}! Fresh food from your own kitchen garden.`);
    }
  };

  const nextDay = () => {
    setDay((d) => d + 1);
    setPlots((ps) =>
      ps.map((p) => {
        if (!p.seed) return p;
        const water = Math.max(0, p.water - 1);
        const dry = water === 0 ? p.dry + 1 : 0;
        const wilted = p.wilted || dry >= 2;
        let growth = p.growth;
        if (!wilted && water > 0 && water <= 4) growth += (sun || SEEDS[p.seed].shade ? 1 : 0.3) * (p.compost ? 1.6 : 1);
        if (wilted) mark("wilt");
        if (growth >= 6) mark("mature");
        return { ...p, water, dry, wilted, growth };
      }),
    );
  };

  return (
    <>
      <Scene camera={{ position: [0, 5.5, 6.5], fov: 45 }} target={[0, 0.3, 0]} bg={sun ? "#E0F2FE" : "#CBD5E1"}>
        <Floor color="#86EFAC" />
        <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
          <boxGeometry args={[6.4, 0.4, 4.2]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
        {plots.map((p, i) => {
          const x = ((i % 3) - 1) * 2;
          const z = i < 3 ? -1 : 1;
          return (
            <group key={i} position={[x, 0.41, z]}>
              <mesh
                receiveShadow
                onClick={(e) => {
                  e.stopPropagation();
                  tap(i);
                }}
              >
                <boxGeometry args={[1.8, 0.04, 1.8]} />
                <meshStandardMaterial color={p.seed ? (p.water > 4 ? "#292524" : p.water > 0 ? "#44281A" : "#A16207") : "#6B4226"} />
              </mesh>
              {p.compost && (
                <mesh position={[0.6, 0.04, 0.6]}>
                  <sphereGeometry args={[0.15, 10, 8]} />
                  <meshStandardMaterial color="#3F2A1A" />
                </mesh>
              )}
              {p.seed && <GardenPlant seed={p.seed} growth={p.growth} wilted={p.wilted} soggy={p.water > 4} />}
            </group>
          );
        })}
        {!sun && (
          <mesh position={[0, 2.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[7, 5]} />
            <meshStandardMaterial color="#166534" transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
        )}
        {sun && (
          <mesh position={[5, 6, -6]}>
            <sphereGeometry args={[0.8, 20, 16]} />
            <meshBasicMaterial color="#FDE047" />
          </mesh>
        )}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(SEEDS) as Seed[]).map((s) => (
            <Pill key={s} active={tool === s} tone="green" onClick={() => setTool(s)}>
              {SEEDS[s].label} seeds
            </Pill>
          ))}
          <Pill active={tool === "water"} tone="sky" onClick={() => setTool("water")}>
            Watering can
          </Pill>
          <Pill active={tool === "compost"} onClick={() => setTool("compost")}>
            Compost
          </Pill>
          <Pill active={tool === "harvest"} onClick={() => setTool("harvest")}>
            Harvest
          </Pill>
        </PillRow>
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={nextDay}>Next day</CheckButton>
          <Pill onClick={() => setSun((s) => !s)} active={!sun} tone="ink">
            {sun ? "Put up shade net" : "Remove shade net"}
          </Pill>
          <Readout label="Day" value={day} />
          <Readout label="Harvested" value={harvested} />
        </div>
        <Note>{msg}</Note>
      </InfoBar>
    </>
  );
}

function GardenPlant({ seed, growth, wilted, soggy }: { seed: Seed; growth: number; wilted: boolean; soggy: boolean }) {
  const stage = growth < 1 ? 0 : growth < 3 ? 1 : growth < 6 ? 2 : 3;
  const leaf = wilted ? "#A16207" : soggy ? "#CA8A04" : "#16A34A";
  const s = [0.25, 0.5, 0.8, 1][stage]!;
  if (stage === 0) return <Sph rad={0.06} p={[0, 0.05, 0]} c="#78350F" />;
  return (
    <group rotation={[0, 0, wilted ? 0.6 : 0]} scale={s}>
      <Cyl rt={0.04} h={1.1} p={[0, 0.55, 0]} c={wilted ? "#92400E" : "#15803D"} />
      {seed === "spinach"
        ? Array.from({ length: 7 }, (_, i) => (
            <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
              <Sph rad={0.22} p={[0.25, 0.25, 0]} s={[1.6, 0.3, 0.9]} c={leaf} />
            </group>
          ))
        : Array.from({ length: 5 }, (_, i) => (
            <group key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
              <Sph rad={0.16} p={[0.2, 0.35 + i * 0.14, 0]} s={[1.5, 0.3, 0.9]} c={leaf} />
            </group>
          ))}
      {stage === 3 && !wilted && seed === "tomato" && [0, 1, 2].map((i) => <Sph key={i} rad={0.14} p={[Math.cos(i * 2) * 0.3, 0.6 + i * 0.15, Math.sin(i * 2) * 0.3]} c="#DC2626" />)}
      {stage === 3 && !wilted && seed === "beans" && [0, 1, 2].map((i) => <Cyl key={i} rt={0.05} h={0.4} p={[Math.cos(i * 2) * 0.28, 0.6 + i * 0.12, Math.sin(i * 2) * 0.28]} c="#65A30D" />)}
      {stage === 3 && !wilted && seed === "marigold" && [0, 1, 2].map((i) => <Sph key={i} rad={0.15} p={[Math.cos(i * 2) * 0.25, 1.0 + i * 0.08, Math.sin(i * 2) * 0.25]} c="#F97316" />)}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Animation studio: build a frame-by-frame animation and play it.
// ═════════════════════════════════════════════════════════════════════
type Frame = { x: number; y: number };
const ANIM_GOALS = [
  { id: "frames6", label: "Make an animation with 6 or more frames" },
  { id: "play", label: "Play your animation" },
  { id: "across", label: "Make the ball travel from left to right" },
  { id: "bounce", label: "Make the ball bounce on the floor" },
  { id: "fps", label: "Play it fast (10+ fps) and slow (3 fps or less)" },
];

export function Animator({ meta, onComplete }: SimProps<"animator">) {
  return (
    <SimShell meta={meta} icon={Clapperboard} goals={ANIM_GOALS} onComplete={onComplete}>
      {(mark) => <AnimStudio mark={mark} />}
    </SimShell>
  );
}

function AnimStudio({ mark }: { mark: (id: string) => void }) {
  const [frames, setFrames] = useState<Frame[]>([{ x: -3.5, y: 3.5 }]);
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fps, setFps] = useState(6);
  const [shown, setShown] = useState(0);
  const speeds = useRef(new Set<string>());

  useEffect(() => {
    if (frames.length >= 6) mark("frames6");
    const xs = frames.map((f) => f.x);
    if (frames.length >= 5 && xs.every((x, i) => i === 0 || x > xs[i - 1]!) && xs[xs.length - 1]! - xs[0]! > 5) mark("across");
    const ys = frames.map((f) => f.y);
    for (let i = 1; i < ys.length - 1; i++) if (ys[i]! < 0.9 && ys.slice(0, i).some((y) => y > 2) && ys.slice(i + 1).some((y) => y > 2)) mark("bounce");
  }, [frames, mark]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setShown((s) => (s + 1) % frames.length), 1000 / fps);
    return () => clearInterval(id);
  }, [playing, fps, frames.length]);

  const play = () => {
    if (frames.length < 2) return;
    setPlaying((p) => !p);
    if (!playing) {
      mark("play");
      if (fps >= 10) speeds.current.add("fast");
      if (fps <= 3) speeds.current.add("slow");
      if (speeds.current.size === 2) mark("fps");
    }
  };
  const setFrame = (x: number, y: number) => {
    if (playing) return;
    setFrames((fs) => fs.map((f, i) => (i === cur ? { x: Math.max(-4.6, Math.min(4.6, x)), y: Math.max(0.35, Math.min(4.6, y)) } : f)));
  };
  const add = () => {
    if (frames.length >= 12) return;
    const f = frames[cur]!;
    setFrames((fs) => [...fs.slice(0, cur + 1), { x: Math.min(4.6, f.x + 0.9), y: f.y }, ...fs.slice(cur + 1)]);
    setCur(cur + 1);
  };
  const del = () => {
    if (frames.length <= 1) return;
    setFrames((fs) => fs.filter((_, i) => i !== cur));
    setCur(Math.max(0, cur - 1));
  };
  const f = playing ? frames[shown % frames.length]! : frames[cur]!;
  const ghost = !playing && cur > 0 ? frames[cur - 1] : null;

  return (
    <>
      <Scene camera={{ position: [0, 2.6, 9], fov: 42 }} target={[0, 2.3, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        <mesh
          position={[0, 2.5, -0.4]}
          onClick={(e) => {
            e.stopPropagation();
            setFrame(e.point.x, e.point.y);
          }}
        >
          <planeGeometry args={[10, 5]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[-5 + i, 2.5, -0.39]}>
            <planeGeometry args={[0.015, 5]} />
            <meshBasicMaterial color="#FED7AA" />
          </mesh>
        ))}
        <mesh position={[0, 0.1, -0.2]}>
          <boxGeometry args={[10, 0.2, 0.5]} />
          <meshStandardMaterial color="#16A34A" />
        </mesh>
        {ghost && (
          <mesh position={[ghost.x, ghost.y, 0]}>
            <sphereGeometry args={[0.35, 24, 18]} />
            <meshStandardMaterial color={C.orange} transparent opacity={0.25} />
          </mesh>
        )}
        <mesh position={[f.x, f.y, 0]} castShadow>
          <sphereGeometry args={[0.35, 28, 20]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <div className="flex flex-wrap items-center gap-1.5">
          {frames.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => !playing && setCur(i)}
              className={cn(
                "flex size-9 items-center justify-center rounded-lg text-xs font-bold ring-1",
                (playing ? shown % frames.length === i : cur === i) ? "bg-[#EA580C] text-white ring-[#EA580C]" : "bg-white ring-[#FED7AA]",
              )}
            >
              {i + 1}
            </button>
          ))}
          <Pill onClick={add} disabled={playing || frames.length >= 12}>
            + Frame
          </Pill>
          <Pill onClick={del} disabled={playing || frames.length <= 1} tone="ink">
            Delete
          </Pill>
        </div>
        <ValueSlider label="Speed" value={fps} min={1} max={12} onChange={setFps} format={(v) => `${v} fps`} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={play} disabled={frames.length < 2}>
            {playing ? "Stop" : "Play"}
          </CheckButton>
          <Note>Tap the white stage to place the ball in frame {cur + 1}. The faint ball shows the previous frame (onion skin). Small changes between frames make smooth motion.</Note>
        </div>
      </InfoBar>
    </>
  );
}
