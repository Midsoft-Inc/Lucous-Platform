"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { motion } from "framer-motion";
import { Camera, FlaskConical, Hammer, Sprout } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type GameConfig, type MaterialObject, type MixturePart, type OrgName, type SafariRound, type SimConfig, type SpecimenKey } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { Box, Cyl, Model, Sph } from "./models";
import { Organism, orgLabel } from "./organisms";
import { Bench, CheckButton, Controls, Floor, Note, Pill, PillRow, useLatest, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Cloud, Label, Scene, Tree } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

// ═════════════════════════════════════════════════════════════════════
// Photo safari: find and photograph the living things that fit a group.
// ═════════════════════════════════════════════════════════════════════
const SAFARI_SLOTS: [number, number][] = [
  [-2.9, -2.0],
  [0, -2.3],
  [2.9, -2.0],
  [-2.9, 1.5],
  [0, 1.7],
  [2.9, 1.5],
];
type Spot = { name: OrgName; good: boolean; pos: V3 };

function makeSpots(r: SafariRound): Spot[] {
  const good = shuffled(r.good).slice(0, Math.min(3, r.good.length));
  const bad = shuffled(r.bad).slice(0, 6 - good.length);
  const all = shuffled([...good.map((name) => ({ name, good: true })), ...bad.map((name) => ({ name, good: false }))]);
  const slots = shuffled(SAFARI_SLOTS);
  return all.map((o, i) => ({ ...o, pos: [slots[i]![0], 0, slots[i]![1]] }));
}

export function Safari({ meta, config, onScore }: GameProps<"safari">) {
  return (
    <Game3DShell meta={meta} icon={Camera} onScore={onScore}>
      {(api) => <SafariPlay api={api} config={config} />}
    </Game3DShell>
  );
}

function SafariPlay({ api, config }: { api: GameApi; config: GameProps<"safari">["config"] }) {
  const [rounds] = useState(() => shuffled(config.rounds));
  const r = rounds[api.round % rounds.length]!;
  // A fresh layout every round, even when a round's settings repeat.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const spots = useMemo(() => makeSpots(r), [r, api.round]);
  const [snapped, setSnapped] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [flash, setFlash] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setSnapped([]);
    setWrong(null);
  }, [api.round]);
  const need = spots.filter((s) => s.good).length;
  const left = need - snapped.length;
  const micro = config.theme === "microscope";

  const snap = (i: number) => {
    if (api.locked || snapped.includes(i) || wrong !== null) return;
    setFlash((f) => f + 1);
    const s = spots[i]!;
    if (s.good) {
      const next = [...snapped, i];
      setSnapped(next);
      if (next.length === need) {
        setBoom((b) => b + 1);
        api.answer(true);
      }
    } else {
      setWrong(i);
      api.answer(false, `The ${orgLabel(s.name).toLowerCase()} doesn't belong here.${r.why ? ` ${r.why}` : ""}`);
    }
  };

  const theme = {
    forest: { bg: "#E0F2FE", floor: "#86EFAC" },
    pond: { bg: "#E0F2FE", floor: "#A7F3D0" },
    desert: { bg: "#FEF3C7", floor: "#FDE68A" },
    microscope: { bg: "#1E293B", floor: "#E0F2FE" },
  }[config.theme];

  return (
    <>
      <Scene
        camera={{ position: [0, 7.2, 7.2], fov: 50 }}
        target={[0, 0, -0.1]}
        bg={theme.bg}
        overlay={
          <>
            <PromptCard text={left > 0 ? `${r.prompt} (${left} to find)` : r.prompt} />
            <motion.div
              key={flash}
              initial={{ opacity: flash ? 0.75 : 0 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute inset-0 bg-white"
            />
          </>
        }
      >
        {micro ? (
          <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[5.6, 64]} />
              <meshStandardMaterial color="#F0F9FF" />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[5.6, 6.4, 64]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
          </group>
        ) : (
          <Floor color={theme.floor} />
        )}
        {config.theme === "pond" && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[3.6, 48]} />
            <meshStandardMaterial color="#7DD3FC" transparent opacity={0.85} />
          </mesh>
        )}
        {config.theme === "forest" && (
          <>
            <Tree position={[-6.5, 0, -6]} scale={1.2} />
            <Tree position={[6.5, 0, -6.5]} scale={1.1} />
            <Tree position={[-8, 0, -1]} scale={1.2} />
            <Tree position={[8, 0, -1.5]} scale={1.1} />
            <Cloud position={[-3, 6, -8]} />
          </>
        )}
        {config.theme === "desert" && (
          <>
            {[
              [-5, -5, 2.4],
              [4.5, -6, 3],
              [0, -8, 2],
            ].map(([x, z, s], i) => (
              <mesh key={i} position={[x!, 0, z!]} scale={[s!, s! * 0.35, s!]}>
                <sphereGeometry args={[1, 20, 12]} />
                <meshStandardMaterial color="#FCD34D" />
              </mesh>
            ))}
            <mesh position={[5, 6, -10]}>
              <sphereGeometry args={[0.9, 20, 16]} />
              <meshBasicMaterial color="#FDBA74" />
            </mesh>
          </>
        )}
        {spots.map((s, i) => (
          <SafariSpot key={`${api.round}-${i}`} spot={s} index={i} micro={micro} state={snapped.includes(i) ? "good" : wrong === i ? "bad" : null} onSnap={() => snap(i)} />
        ))}
        <Burst trigger={boom} position={[0, 2, 0]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          {spots.map((sp, i) => (
            <Pill key={`${api.round}-${i}`} onClick={() => snap(i)} active={snapped.includes(i)} tone={snapped.includes(i) ? "green" : "orange"} disabled={snapped.includes(i)}>
              {orgLabel(sp.name)}
            </Pill>
          ))}
        </PillRow>
      </Controls>
    </>
  );
}

function SafariSpot({ spot, index, micro, state, onSnap }: { spot: Spot; index: number; micro: boolean; state: "good" | "bad" | null; onSnap: () => void }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime + index * 1.3;
    g.position.y = (micro ? 0.25 : 0) + Math.abs(Math.sin(t * 1.6)) * (micro ? 0.08 : 0.05);
    g.rotation.y = 0.5 + Math.sin(t * 0.7) * 0.5 + (micro ? t * 0.3 : 0);
  });
  return (
    <group position={spot.pos}>
      <group
        ref={ref}
        scale={micro ? 2 : 1.75}
        onClick={(e) => {
          e.stopPropagation();
          onSnap();
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <Organism name={spot.name} />
        {/* Generous invisible hit area so small creatures are easy to tap. */}
        <mesh position={[0, 0.4, 0]} visible={false}>
          <boxGeometry args={[1.1, 1.1, 1.1]} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.85, 1.0, 40]} />
        <meshBasicMaterial color={state === "good" ? C.green : state === "bad" ? C.red : "#FFFFFF"} transparent opacity={state ? 0.95 : 0.45} />
      </mesh>
      <Label
        text={orgLabel(spot.name)}
        width={1.5}
        height={0.32}
        position={[0, 0.06, 1.05]}
        rotation={[-1.1, 0, 0]}
        bg={state === "good" ? C.green : state === "bad" ? C.red : "#FFFFFF"}
        fg={state ? "#FFFFFF" : C.ink}
      />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Is it alive? Test specimens for the signs of life, then classify them.
// ═════════════════════════════════════════════════════════════════════
type LifeTest = "grow" | "respond" | "breathe" | "reproduce";
const LIFE_TESTS: { id: LifeTest; label: string }[] = [
  { id: "grow", label: "Growth" },
  { id: "respond", label: "Response" },
  { id: "breathe", label: "Breathing" },
  { id: "reproduce", label: "Reproduction" },
];
const SPECIMENS: Record<SpecimenKey, { label: string; living: boolean; results: Record<LifeTest, [boolean, string]> }> = {
  seedling: {
    label: "Seedling",
    living: true,
    results: {
      grow: [true, "Over a few weeks it grows taller and makes new leaves."],
      respond: [true, "Its shoot bends towards the light, and touch-me-not leaves fold when touched."],
      breathe: [true, "Its leaves take in oxygen and give out carbon dioxide (respiration)."],
      reproduce: [true, "When grown, it makes flowers and seeds that become new plants."],
    },
  },
  puppy: {
    label: "Puppy",
    living: true,
    results: {
      grow: [true, "It grows into an adult dog."],
      respond: [true, "It wags its tail and runs to you when called."],
      breathe: [true, "Its chest rises and falls: it breathes in oxygen."],
      reproduce: [true, "Adult dogs give birth to puppies."],
    },
  },
  fish: {
    label: "Goldfish",
    living: true,
    results: {
      grow: [true, "It grows bigger as it eats."],
      respond: [true, "It darts away when the glass is tapped."],
      breathe: [true, "It breathes oxygen dissolved in water using its gills."],
      reproduce: [true, "Fish lay eggs that hatch into baby fish."],
    },
  },
  mushroom: {
    label: "Mushroom",
    living: true,
    results: {
      grow: [true, "It grows up from tiny threads in the soil overnight."],
      respond: [true, "It grows towards damp, dark places."],
      breathe: [true, "It respires, giving out carbon dioxide."],
      reproduce: [true, "It releases millions of tiny spores that grow into new mushrooms."],
    },
  },
  stone: {
    label: "Stone",
    living: false,
    results: {
      grow: [false, "It stays exactly the same size."],
      respond: [false, "Nothing happens when it is poked."],
      breathe: [false, "No gases go in or out."],
      reproduce: [false, "It can never make new stones."],
    },
  },
  toycar: {
    label: "Toy car",
    living: false,
    results: {
      grow: [false, "It never grows."],
      respond: [false, "It moves only when pushed or when its battery turns the motor."],
      breathe: [false, "It does not breathe."],
      reproduce: [false, "It cannot make baby cars!"],
    },
  },
  candle: {
    label: "Candle",
    living: false,
    results: {
      grow: [false, "It gets shorter as it burns, not bigger."],
      respond: [false, "The flame flickers in wind, but the candle does not sense anything."],
      breathe: [false, "Burning uses oxygen, but that is not breathing: it has no cells."],
      reproduce: [false, "It cannot make new candles."],
    },
  },
  robot: {
    label: "Toy robot",
    living: false,
    results: {
      grow: [false, "It never grows."],
      respond: [false, "It moves when its button is pressed, but only because of its program and battery."],
      breathe: [false, "It does not breathe."],
      reproduce: [false, "It cannot make new robots by itself."],
    },
  },
};

function SpecimenModel({ k }: { k: SpecimenKey }) {
  switch (k) {
    case "seedling":
      return <Model name="plant" scale={1.3} />;
    case "puppy":
      return <Model name="dog" scale={1.3} />;
    case "fish":
      return (
        <group>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.75, 0.75, 1.1, 32, 1, true]} />
            <meshStandardMaterial color="#BAE6FD" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.72, 0.72, 0.9, 32]} />
            <meshStandardMaterial color="#7DD3FC" transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <Model name="fish" position={[0, 0.5, 0]} scale={0.9} />
        </group>
      );
    case "mushroom":
      return <Organism name="mushroom" scale={2} />;
    case "stone":
      return (
        <mesh position={[0, 0.4, 0]} scale={[1.2, 0.8, 1]} castShadow>
          <dodecahedronGeometry args={[0.55]} />
          <meshStandardMaterial color="#A8A29E" flatShading />
        </mesh>
      );
    case "toycar":
      return <Model name="car" scale={1.2} />;
    case "candle":
      return <Candle />;
    case "robot":
      return (
        <group>
          <Box s={[0.7, 0.8, 0.5]} p={[0, 0.75, 0]} c="#94A3B8" />
          <Box s={[0.5, 0.4, 0.4]} p={[0, 1.4, 0]} c="#CBD5E1" />
          <Sph rad={0.06} p={[-0.12, 1.45, 0.21]} c={C.sky} />
          <Sph rad={0.06} p={[0.12, 1.45, 0.21]} c={C.sky} />
          <Cyl rt={0.02} h={0.25} p={[0, 1.72, 0]} c="#64748B" />
          <Sph rad={0.05} p={[0, 1.86, 0]} c={C.red} />
          <Box s={[0.18, 0.36, 0.18]} p={[-0.18, 0.18, 0]} c="#64748B" />
          <Box s={[0.18, 0.36, 0.18]} p={[0.18, 0.18, 0]} c="#64748B" />
          <Box s={[0.14, 0.55, 0.14]} p={[-0.45, 0.8, 0]} c="#64748B" />
          <Box s={[0.14, 0.55, 0.14]} p={[0.45, 0.8, 0]} c="#64748B" />
        </group>
      );
  }
}

function Candle({ height = 1 }: { height?: number }) {
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flame.current) flame.current.scale.set(1, 1 + Math.sin(clock.elapsedTime * 14) * 0.12, 1);
  });
  return (
    <group>
      <Cyl rt={0.22} h={height} p={[0, height / 2, 0]} c="#FFFBEB" />
      <Cyl rt={0.015} h={0.1} p={[0, height + 0.05, 0]} c={C.ink} />
      <mesh ref={flame} position={[0, height + 0.2, 0]}>
        <coneGeometry args={[0.07, 0.25, 12]} />
        <meshBasicMaterial color="#FB923C" />
      </mesh>
    </group>
  );
}

export function LifeCheck({ meta, config, onComplete }: SimProps<"lifecheck">) {
  const list = config.specimens;
  const goals = list.map((k) => ({ id: k, label: `Test and classify: ${SPECIMENS[k].label}` }));
  return (
    <SimShell meta={meta} icon={Sprout} goals={goals} onComplete={onComplete}>
      {(mark) => <LifeLab list={list} mark={mark} />}
    </SimShell>
  );
}

function LifeLab({ list, mark }: { list: SpecimenKey[]; mark: (id: string) => void }) {
  const [cur, setCur] = useState<SpecimenKey>(list[0]!);
  const [done, setDone] = useState<Record<string, LifeTest[]>>({});
  const [running, setRunning] = useState<LifeTest | null>(null);
  const [last, setLast] = useState<LifeTest | null>(null);
  const [verdict, setVerdict] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<{ text: string; tone: "good" | "bad" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const sp = SPECIMENS[cur];
  const tested = done[cur] ?? [];

  const run = (t: LifeTest) => {
    if (running) return;
    setRunning(t);
    setMsg(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRunning(null);
      setLast(t);
      setDone((d) => ({ ...d, [cur]: [...new Set([...(d[cur] ?? []), t])] }));
    }, 1900);
  };
  const classify = (living: boolean) => {
    if (living === sp.living) {
      setVerdict((v) => ({ ...v, [cur]: true }));
      mark(cur);
      setMsg({
        text: `Correct! The ${sp.label.toLowerCase()} is ${sp.living ? "a living thing: it shows all the signs of life" : "non-living: it shows none of the signs of life"}.`,
        tone: "good",
      });
    } else {
      setMsg({ text: "Look at your results again. A living thing grows, responds, breathes and reproduces.", tone: "bad" });
    }
  };
  const select = (k: SpecimenKey) => {
    if (running) return;
    setCur(k);
    setLast(null);
    setMsg(null);
  };

  return (
    <>
      <PillRow className="mb-2">
        {list.map((k) => (
          <Pill key={k} active={k === cur} tone={verdict[k] ? "green" : "orange"} onClick={() => select(k)}>
            {verdict[k] ? "✓ " : ""}
            {SPECIMENS[k].label}
          </Pill>
        ))}
      </PillRow>
      <Scene camera={{ position: [0, 2.5, 4.8], fov: 42 }} target={[0, 1, 0]} bg="#F0FDF4">
        <Floor color="#DCFCE7" />
        <LifeStage key={cur} k={cur} running={running} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {LIFE_TESTS.map((t) => (
            <Pill key={t.id} onClick={() => run(t.id)} disabled={!!running} active={running === t.id} tone="sky">
              {tested.includes(t.id) ? (sp.results[t.id][0] ? "✓" : "✗") : "▶"} {t.label}
            </Pill>
          ))}
        </PillRow>
        {running ? (
          <Note>Testing {LIFE_TESTS.find((t) => t.id === running)!.label.toLowerCase()}…</Note>
        ) : last ? (
          <Note tone={sp.results[last][0] ? "good" : "bad"}>
            <strong>{LIFE_TESTS.find((t) => t.id === last)!.label}:</strong> {sp.results[last][1]}
          </Note>
        ) : (
          <Note>Run the tests on the {sp.label.toLowerCase()}. Which signs of life does it show?</Note>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#57534E]">
            {tested.length < 3 ? `Run ${3 - tested.length} more test${3 - tested.length === 1 ? "" : "s"}, then decide:` : "Your verdict:"}
          </span>
          <Pill tone="green" onClick={() => classify(true)} disabled={tested.length < 3 || !!verdict[cur]}>
            Living
          </Pill>
          <Pill tone="ink" onClick={() => classify(false)} disabled={tested.length < 3 || !!verdict[cur]}>
            Non-living
          </Pill>
        </div>
        {msg && <Note tone={msg.tone}>{msg.text}</Note>}
      </InfoBar>
    </>
  );
}

function LifeStage({ k, running }: { k: SpecimenKey; running: LifeTest | null }) {
  const sp = SPECIMENS[k];
  const body = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const baby = useRef<THREE.Group>(null);
  const bubbles = useRef<THREE.Group>(null);
  const poke = useRef<THREE.Group>(null);
  const t0 = useRef(0);
  const prev = useRef<LifeTest | null>(null);
  const grown = useRef(1);

  useFrame(({ clock }, dt) => {
    if (running !== prev.current) {
      prev.current = running;
      t0.current = clock.elapsedTime;
    }
    const t = running ? Math.min(1, (clock.elapsedTime - t0.current) / 1.7) : 1;
    if (turn.current) turn.current.rotation.y += dt * 0.35;
    const g = body.current;
    if (!g) return;
    // Growth: living things get bigger; a burning candle gets shorter.
    if (running === "grow") {
      const target = sp.living ? 1.35 : k === "candle" ? 0.7 : 1;
      g.scale.setScalar(1);
      g.scale.y = THREE.MathUtils.lerp(grown.current, target, t);
      if (k !== "candle") g.scale.setScalar(THREE.MathUtils.lerp(grown.current, target, t));
      if (t >= 1) grown.current = target;
    }
    // Response: the poke stick slides in; living things jump, the robot only spins.
    if (poke.current) {
      const on = running === "respond";
      poke.current.visible = on;
      poke.current.position.x = 2.2 - Math.sin(Math.min(1, t * 2) * Math.PI) * 0.9;
    }
    g.position.y = running === "respond" && (sp.living || k === "robot") ? Math.abs(Math.sin(t * Math.PI * 3)) * (sp.living ? 0.35 : 0.05) : 0;
    if (running === "respond" && k === "robot") g.rotation.y = t * Math.PI * 2;
    // Breathing: gas bubbles rise from living things (and smoke from the candle).
    if (bubbles.current) {
      const on = running === "breathe" && (sp.living || k === "candle");
      bubbles.current.visible = on;
      bubbles.current.children.forEach((c, i) => {
        c.position.y = 1.2 + ((clock.elapsedTime * 0.8 + i * 0.27) % 1.6);
      });
    }
    // Reproduction: a young one appears beside living things.
    if (baby.current) {
      const show = running === "reproduce" && sp.living;
      const s = show ? t * 0.55 : Math.max(0, baby.current.scale.x - dt);
      baby.current.scale.setScalar(s);
      baby.current.visible = s > 0.01;
    }
  });

  return (
    <group>
      <group ref={turn}>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <cylinderGeometry args={[1.5, 1.6, 0.12, 40]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        <group ref={body} position={[0, 0.12, 0]}>
          <group scale={1.6}>
            <SpecimenModel k={k} />
          </group>
        </group>
        <group ref={baby} position={[1.05, 0.12, 0.4]} scale={0}>
          <group scale={1.6}>
            <SpecimenModel k={k} />
          </group>
        </group>
      </group>
      <group ref={poke} position={[2.2, 0.7, 0.3]} visible={false}>
        <Cyl rt={0.04} h={1.4} r={[0, 0, Math.PI / 2]} c="#A16207" />
        <Sph rad={0.07} p={[-0.7, 0, 0]} c="#FDE68A" />
      </group>
      <group ref={bubbles} visible={false}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[Math.sin(i * 2) * 0.35, 1.2, Math.cos(i * 2) * 0.35]}>
            <sphereGeometry args={[0.07 + (i % 3) * 0.02, 12, 10]} />
            <meshStandardMaterial color={k === "candle" ? "#78716C" : "#BAE6FD"} transparent opacity={0.8} />
          </mesh>
        ))}
        <Label text={k === "candle" ? "smoke" : "CO₂"} width={0.7} height={0.3} position={[0.8, 2.1, 0]} bg="#FFFFFF" fg={C.ink} />
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Separation lab: hand-picking, sieving, magnet, winnowing, dissolving,
// filtration and evaporation, done in a sensible order.
// ═════════════════════════════════════════════════════════════════════
type Loc = "tray" | "dish" | "beaker" | "filter" | "filtrate" | "evap";
const PART_INFO: Record<MixturePart, { label: string; color: string; n: number; size: number; shape: "sphere" | "box" | "flake"; dishX: number }> = {
  pebbles: { label: "Pebbles", color: "#78716C", n: 8, size: 0.12, shape: "sphere", dishX: -3.2 },
  husk: { label: "Husk", color: "#D6B26E", n: 26, size: 0.09, shape: "flake", dishX: -1.6 },
  iron: { label: "Iron filings", color: "#3F3F46", n: 34, size: 0.045, shape: "box", dishX: 0 },
  sand: { label: "Sand", color: "#EAB308", n: 70, size: 0.04, shape: "sphere", dishX: 1.6 },
  salt: { label: "Salt", color: "#FFFFFF", n: 44, size: 0.045, shape: "box", dishX: 3.2 },
};
const TRAY: V3 = [-2.4, 0.1, -0.6];
const BEAKER: V3 = [-0.2, 0, -0.7];
const FUNNEL: V3 = [1.5, 0, -0.7];
const EVAP: V3 = [3.3, 0, -0.7];

type Tool = "hand" | "sieve" | "magnet" | "winnow" | "water" | "filter" | "evaporate";
const TOOLS: { id: Tool; label: string }[] = [
  { id: "hand", label: "Pick by hand" },
  { id: "sieve", label: "Sieve" },
  { id: "magnet", label: "Magnet" },
  { id: "winnow", label: "Winnow" },
  { id: "water", label: "Add water & stir" },
  { id: "filter", label: "Filter" },
  { id: "evaporate", label: "Evaporate" },
];

function anchor(part: MixturePart, loc: Loc): { c: V3; r: number } {
  switch (loc) {
    case "tray":
      return { c: [TRAY[0], TRAY[1] + 0.06, TRAY[2]], r: 0.75 };
    case "dish":
      return { c: [PART_INFO[part].dishX, 0.12, 1.15], r: 0.38 };
    case "beaker":
      return { c: [BEAKER[0], 0.12, BEAKER[2]], r: 0.42 };
    case "filter":
      return { c: [FUNNEL[0], 1.62, FUNNEL[2]], r: 0.22 };
    case "filtrate":
      return { c: [FUNNEL[0], 0.15, FUNNEL[2]], r: 0.35 };
    case "evap":
      return { c: [EVAP[0], 1.02, EVAP[2]], r: 0.3 };
  }
}

function Particles({ part, loc, hidden }: { part: MixturePart; loc: Loc; hidden: boolean }) {
  const info = PART_INFO[part];
  const group = useRef<THREE.Group>(null);
  const offsets = useMemo(
    () =>
      Array.from({ length: info.n }, () => {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random());
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: Math.random() * 0.06, rot: Math.random() * Math.PI };
      }),
    [info.n],
  );
  const geo = useMemo(() => {
    if (info.shape === "sphere") return new THREE.SphereGeometry(info.size, 8, 6);
    if (info.shape === "flake") return new THREE.BoxGeometry(info.size * 1.6, info.size * 0.25, info.size);
    return new THREE.BoxGeometry(info.size, info.size, info.size);
  }, [info]);
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: info.color, roughness: part === "iron" ? 0.35 : 0.8, metalness: part === "iron" ? 0.6 : 0 }),
    [info.color, part],
  );
  const target = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const { c, r } = anchor(part, loc);
    const k = 1 - Math.exp(-5 * dt);
    g.children.forEach((m, i) => {
      const o = offsets[i]!;
      target.current.set(c[0] + o.x * r, c[1] + o.y, c[2] + o.z * r);
      m.position.lerp(target.current, k);
      const s = hidden ? 0 : 1;
      m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, s, k));
    });
  });
  return (
    <group ref={group}>
      {offsets.map((o, i) => (
        <mesh key={i} geometry={geo} material={mat} position={[TRAY[0] + o.x * 0.75, TRAY[1] + 0.06, TRAY[2] + o.z * 0.75]} rotation={[0, o.rot, 0]} castShadow />
      ))}
    </group>
  );
}

export function Separation({ meta, config, onComplete }: SimProps<"separation">) {
  const goals = config.mixture.map((p) => ({ id: p, label: `Separate the ${PART_INFO[p].label.toLowerCase()}` }));
  return (
    <SimShell meta={meta} icon={FlaskConical} goals={goals} onComplete={onComplete}>
      {(mark) => <SeparationLab mixture={config.mixture} mark={mark} />}
    </SimShell>
  );
}

function SeparationLab({ mixture, mark }: { mixture: MixturePart[]; mark: (id: string) => void }) {
  const init = () => Object.fromEntries(mixture.map((p) => [p, "tray"])) as Record<MixturePart, Loc>;
  const [locs, setLocs] = useState<Record<MixturePart, Loc>>(init);
  const [water, setWater] = useState<"none" | "beaker" | "filtrate" | "gone">("none");
  const [msg, setMsg] = useState<{ text: string; tone?: "good" | "bad" }>({ text: "Choose a method to start separating the mixture in the tray." });
  const [active, setActive] = useState<Tool | null>(null);
  const has = (p: MixturePart) => mixture.includes(p);
  const inTray = (p: MixturePart) => has(p) && locs[p] === "tray";

  const move = (p: MixturePart, to: Loc) => setLocs((l) => ({ ...l, [p]: to }));
  const flashTool = (t: Tool) => {
    setActive(t);
    setTimeout(() => setActive((a) => (a === t ? null : a)), 1400);
  };

  const use = (t: Tool) => {
    flashTool(t);
    switch (t) {
      case "hand":
      case "sieve":
        if (inTray("pebbles")) {
          move("pebbles", "dish");
          mark("pebbles");
          return setMsg({
            text:
              t === "hand"
                ? "Hand-picking works for big pieces like pebbles that are easy to see."
                : "The sieve holds back the big pebbles and lets the fine particles fall through.",
            tone: "good",
          });
        }
        return setMsg({ text: "Nothing in the tray is big enough to pick out this way." });
      case "magnet":
        if (inTray("iron") || locs.iron === "beaker") {
          move("iron", "dish");
          mark("iron");
          return setMsg({ text: "Iron is attracted by a magnet, so the filings jump out of the mixture.", tone: "good" });
        }
        return setMsg({ text: "Nothing here is attracted by the magnet." });
      case "winnow":
        if (water !== "none") return setMsg({ text: "The mixture is wet now. Wet husk sticks to the sand, so winnow before adding water.", tone: "bad" });
        if (inTray("husk")) {
          move("husk", "dish");
          mark("husk");
          return setMsg({ text: "Winnowing: the wind blows the light husk away while the heavier grains fall straight down.", tone: "good" });
        }
        return setMsg({ text: "There is no light husk left to blow away." });
      case "water": {
        if (water !== "none") return setMsg({ text: "Water has already been added." });
        const blockers = (["pebbles", "husk", "iron"] as MixturePart[]).filter(inTray);
        if (blockers.length)
          return setMsg({
            text: `Take out the ${blockers.map((b) => PART_INFO[b].label.toLowerCase()).join(" and ")} first, or they will end up mixed into the wet sand.`,
            tone: "bad",
          });
        if (!inTray("sand") && !inTray("salt")) return setMsg({ text: "The tray is already empty." });
        setWater("beaker");
        if (has("sand")) move("sand", "beaker");
        if (has("salt")) move("salt", "beaker");
        return setMsg({ text: "Salt dissolves in water and disappears from view. Sand does not dissolve: it settles at the bottom.", tone: "good" });
      }
      case "filter":
        if (water !== "beaker") return setMsg({ text: water === "none" ? "Filtering needs a liquid. Add water and stir first." : "You have already filtered it." });
        setWater("filtrate");
        if (has("sand")) {
          move("sand", "filter");
          mark("sand");
        }
        if (has("salt")) move("salt", "filtrate");
        return setMsg({ text: "The filter paper holds back the sand (the residue). The clear salty water (the filtrate) drips through.", tone: "good" });
      case "evaporate":
        if (water !== "filtrate")
          return setMsg({ text: water === "gone" ? "All the water has already evaporated." : "Evaporation is used on the filtered salty water. Filter first." });
        setWater("gone");
        if (has("salt")) {
          move("salt", "evap");
          mark("salt");
        }
        return setMsg({ text: "Heating turns the water into vapour. The salt is left behind as white crystals.", tone: "good" });
    }
  };

  const reset = () => {
    setLocs(init());
    setWater("none");
    setMsg({ text: "New mixture ready. Try a different order!" });
  };

  return (
    <>
      <Scene camera={{ position: [0, 4.6, 7.4], fov: 44 }} target={[0, 0.6, 0]} bg="#F5F5F4">
        <Bench w={9.6} d={3.8} />
        {/* Tray */}
        <mesh position={TRAY} receiveShadow>
          <cylinderGeometry args={[0.95, 0.9, 0.12, 40]} />
          <meshStandardMaterial color="#CBD5E1" />
        </mesh>
        <Label text="Mixture" width={1.2} height={0.3} position={[TRAY[0], 0.05, TRAY[2] + 1.15]} rotation={[-1.2, 0, 0]} bg="#FFFFFF" fg={C.ink} />
        {/* Dishes for the separated parts */}
        {mixture.map((p) =>
          p === "salt" ? null : (
            <group key={p} position={[PART_INFO[p].dishX, 0, 1.15]}>
              <mesh position={[0, 0.04, 0]} receiveShadow>
                <cylinderGeometry args={[0.5, 0.42, 0.08, 32]} />
                <meshStandardMaterial color="#F8FAFC" />
              </mesh>
              <Label text={PART_INFO[p].label} width={1.2} height={0.28} position={[0, 0.02, 0.68]} rotation={[-1.2, 0, 0]} bg="#FFF7ED" fg={C.ink} />
            </group>
          ),
        )}
        {/* Beaker */}
        <Glass position={BEAKER} level={water === "beaker" ? 0.7 : 0} murky={water === "beaker" && has("sand")} />
        {/* Funnel + filtrate beaker */}
        <group position={FUNNEL}>
          <Glass level={water === "filtrate" ? 0.55 : 0} />
          <mesh position={[0, 1.55, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.42, 0.6, 32, 1, true]} />
            <meshStandardMaterial color="#E2E8F0" transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.55, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.38, 0.5, 32, 1, true]} />
            <meshStandardMaterial color="#FFFFFF" side={THREE.DoubleSide} />
          </mesh>
          <Cyl rt={0.05} h={0.5} p={[0, 1.05, 0]} c="#E2E8F0" />
          <Label text="Filter" width={0.9} height={0.28} position={[0, 2.05, 0]} bg="#FFFFFF" fg={C.ink} />
        </group>
        {/* Evaporating dish on a burner */}
        <group position={EVAP}>
          <Cyl rt={0.05} h={0.85} p={[0, 0.42, 0]} c="#57534E" />
          <mesh position={[0, 0.92, 0]}>
            <torusGeometry args={[0.38, 0.03, 8, 32]} />
            <meshStandardMaterial color="#57534E" />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <sphereGeometry args={[0.42, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#F8FAFC" side={THREE.DoubleSide} />
          </mesh>
          {(active === "evaporate" || water === "gone") && <Flame on={active === "evaporate"} />}
          <Label text="Salt dish" width={1.1} height={0.28} position={[0, 0.05, 1.0]} rotation={[-1.2, 0, 0]} bg="#FFF7ED" fg={C.ink} />
        </group>
        {active === "magnet" && <MagnetTool />}
        {active === "winnow" && <Wind />}
        {mixture.map((p) => (
          <Particles key={p} part={p} loc={locs[p]} hidden={p === "salt" && (locs[p] === "beaker" || locs[p] === "filtrate")} />
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {TOOLS.map((t) => (
            <Pill key={t.id} onClick={() => use(t.id)} active={active === t.id}>
              {t.label}
            </Pill>
          ))}
          <Pill tone="ink" onClick={reset}>
            New mixture
          </Pill>
        </PillRow>
        <Note tone={msg.tone}>{msg.text}</Note>
      </InfoBar>
    </>
  );
}

function Glass({ position = [0, 0, 0], level, murky }: { position?: V3; level: number; murky?: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.5, 0.5, 1, 32, 1, true]} />
        <meshStandardMaterial color="#E0F2FE" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {level > 0 && (
        <mesh position={[0, level / 2 + 0.02, 0]}>
          <cylinderGeometry args={[0.47, 0.47, level, 32]} />
          <meshStandardMaterial color={murky ? "#D6C28E" : "#7DD3FC"} transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function Flame({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.y = on ? 1 + Math.sin(clock.elapsedTime * 16) * 0.15 : 0.001;
  });
  return (
    <group ref={ref} position={[0, 0.25, 0]}>
      <Cyl rt={0.18} h={0.2} p={[0, -0.12, 0]} c="#334155" />
      <mesh position={[0, 0.18, 0]}>
        <coneGeometry args={[0.13, 0.4, 16]} />
        <meshBasicMaterial color="#60A5FA" />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <coneGeometry args={[0.08, 0.3, 16]} />
        <meshBasicMaterial color="#FB923C" />
      </mesh>
    </group>
  );
}

function MagnetTool() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.x = TRAY[0] + Math.sin(clock.elapsedTime * 4) * 0.4;
  });
  return (
    <group ref={ref} position={[TRAY[0], 1.1, TRAY[2]]}>
      <mesh rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.3, 0.1, 12, 24, Math.PI]} />
        <meshStandardMaterial color={C.red} />
      </mesh>
      <Box s={[0.2, 0.25, 0.2]} p={[-0.3, -0.12, 0]} c="#E5E7EB" />
      <Box s={[0.2, 0.25, 0.2]} p={[0.3, -0.12, 0]} c="#E5E7EB" />
    </group>
  );
}

function Wind() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      c.position.x = TRAY[0] - 1.4 + ((clock.elapsedTime * 2.5 + i * 0.4) % 2.8);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[TRAY[0], 0.5 + (i % 3) * 0.25, TRAY[2] - 0.3 + (i % 2) * 0.5]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.6, 6]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
      ))}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Materials workshop: pick a material for every part, then lab-test it.
// ═════════════════════════════════════════════════════════════════════
type Prop = "heat" | "elec" | "clear" | "water" | "strong" | "flex" | "heatproof" | "magnetic" | "absorb" | "elastic" | "soft";
type MatKey = "steel" | "copper" | "aluminium" | "wood" | "plastic" | "glass" | "rubber" | "cotton" | "paper" | "clay";
const MATS: Record<MatKey, { label: string; color: string; metal?: boolean; opacity?: number; props: Prop[] }> = {
  steel: { label: "Steel", color: "#9CA3AF", metal: true, props: ["heat", "elec", "water", "strong", "heatproof", "magnetic"] },
  copper: { label: "Copper", color: "#C2703D", metal: true, props: ["heat", "elec", "water", "strong", "heatproof", "flex"] },
  aluminium: { label: "Aluminium", color: "#D4D4D8", metal: true, props: ["heat", "elec", "water", "strong", "heatproof", "flex"] },
  wood: { label: "Wood", color: "#A16207", props: ["strong"] },
  plastic: { label: "Plastic", color: "#3B82F6", props: ["water", "flex", "strong"] },
  glass: { label: "Glass", color: "#BAE6FD", opacity: 0.45, props: ["clear", "water", "heatproof"] },
  rubber: { label: "Rubber", color: "#292524", props: ["water", "flex", "elastic"] },
  cotton: { label: "Cotton", color: "#F5F5F4", props: ["flex", "absorb", "soft"] },
  paper: { label: "Paper", color: "#FEF9C3", props: ["flex", "absorb"] },
  clay: { label: "Clay", color: "#C2410C", props: ["heatproof"] },
};
const NEED_TEXT: Record<Prop, string> = {
  heat: "conduct heat",
  elec: "conduct electricity",
  clear: "let light through (be transparent)",
  water: "keep water out (be waterproof)",
  strong: "be strong and hard",
  flex: "bend easily (be flexible)",
  heatproof: "stand up to high heat",
  magnetic: "be attracted by a magnet",
  absorb: "soak up sweat (absorb water)",
  elastic: "stretch and spring back (be elastic)",
  soft: "feel soft on skin",
};
const AVOID_TEXT: Record<Prop, string> = {
  heat: "conducts heat",
  elec: "conducts electricity",
  clear: "is see-through",
  water: "is waterproof",
  strong: "is hard",
  flex: "bends",
  heatproof: "is heatproof",
  magnetic: "is magnetic",
  absorb: "soaks up water",
  elastic: "is stretchy",
  soft: "is soft",
};
type ObjPart = { id: string; label: string; needs: Prop[]; avoid?: Prop[] };
const OBJECTS: Record<MaterialObject, { label: string; test: string; parts: ObjPart[] }> = {
  pan: {
    label: "Cooking pan",
    test: "Heat it on the stove and lift it by the handle.",
    parts: [
      { id: "body", label: "Pan body", needs: ["heat", "heatproof", "water"] },
      { id: "handle", label: "Handle", needs: ["strong"], avoid: ["heat"] },
    ],
  },
  wire: {
    label: "Electric wire",
    test: "Connect it to a bulb, then touch the outside.",
    parts: [
      { id: "core", label: "Wire core", needs: ["elec", "flex"] },
      { id: "cover", label: "Outer cover", needs: ["flex", "water"], avoid: ["elec"] },
    ],
  },
  window: {
    label: "Window",
    test: "Shine light through it and knock on the frame.",
    parts: [
      { id: "pane", label: "Pane", needs: ["clear", "water"] },
      { id: "frame", label: "Frame", needs: ["strong"] },
    ],
  },
  raincoat: {
    label: "Raincoat",
    test: "Spray it with water and fold it up.",
    parts: [{ id: "coat", label: "Coat fabric", needs: ["water", "flex"] }],
  },
  bucket: {
    label: "Water bucket",
    test: "Fill it with water and carry it by the handle.",
    parts: [
      { id: "body", label: "Bucket body", needs: ["water", "strong"] },
      { id: "handle", label: "Handle", needs: ["strong"] },
    ],
  },
  tyre: {
    label: "Bicycle wheel",
    test: "Ride it over a bumpy, wet road.",
    parts: [
      { id: "tyre", label: "Tyre", needs: ["elastic", "water"] },
      { id: "rim", label: "Rim", needs: ["strong", "water"] },
    ],
  },
  shirt: {
    label: "Summer T-shirt",
    test: "Wear it on a hot, sweaty day.",
    parts: [{ id: "cloth", label: "Cloth", needs: ["soft", "absorb", "flex"] }],
  },
  screwdriver: {
    label: "Electrician's screwdriver",
    test: "Turn a screw near live wires.",
    parts: [
      { id: "shaft", label: "Metal tip", needs: ["strong", "magnetic"] },
      { id: "handle", label: "Handle", needs: ["strong"], avoid: ["elec"] },
    ],
  },
  bottle: {
    label: "Pickle bottle",
    test: "Fill it, close it and look inside.",
    parts: [
      { id: "body", label: "Bottle", needs: ["clear", "water"] },
      { id: "cap", label: "Cap", needs: ["water", "strong"] },
    ],
  },
};

function judge(obj: MaterialObject, picks: Record<string, MatKey>) {
  return OBJECTS[obj].parts.map((p) => {
    const m = MATS[picks[p.id]!];
    const missing = p.needs.find((n) => !m.props.includes(n));
    const bad = p.avoid?.find((a) => m.props.includes(a));
    const ok = !missing && !bad;
    const why = missing
      ? `The ${p.label.toLowerCase()} must ${NEED_TEXT[missing]}, but ${m.label.toLowerCase()} can't.`
      : bad
        ? `${m.label} ${AVOID_TEXT[bad]}, which is unsafe for the ${p.label.toLowerCase()}.`
        : `${m.label} works for the ${p.label.toLowerCase()}.`;
    return { part: p, ok, why };
  });
}

export function Materials({ meta, config, onScore }: GameProps<"materials">) {
  return (
    <Game3DShell meta={meta} icon={Hammer} onScore={onScore}>
      {(api) => <MaterialsPlay api={api} objects={config.objects} />}
    </Game3DShell>
  );
}

function MaterialsPlay({ api, objects }: { api: GameApi; objects: MaterialObject[] }) {
  const [order] = useState(() => shuffled(objects));
  const obj = order[api.round % order.length]!;
  const def = OBJECTS[obj];
  const [picks, setPicks] = useState<Record<string, MatKey>>({});
  const [sel, setSel] = useState(def.parts[0]!.id);
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<ReturnType<typeof judge> | null>(null);
  const [boom, setBoom] = useState(0);
  const answer = useLatest(api.answer);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setPicks({});
    setSel(OBJECTS[obj].parts[0]!.id);
    setTesting(false);
    setResults(null);
  }, [api.round, obj]);

  const complete = def.parts.every((p) => picks[p.id]);
  const test = () => {
    if (!complete || testing || api.locked) return;
    setTesting(true);
    timer.current = setTimeout(() => {
      const res = judge(obj, picks);
      setResults(res);
      setTesting(false);
      const ok = res.every((r) => r.ok);
      if (ok) setBoom((b) => b + 1);
      answer.current(ok, ok ? undefined : res.find((r) => !r.ok)!.why);
    }, 1600);
  };
  const choose = (m: MatKey) => {
    if (testing || results) return;
    setPicks((p) => ({ ...p, [sel]: m }));
    const next = def.parts.find((p) => p.id !== sel && !picks[p.id]);
    if (next) setSel(next.id);
  };

  return (
    <>
      <Scene camera={{ position: [0, 3, 6], fov: 42 }} target={[0, 1.3, 0]} bg="#FFF7ED" overlay={<PromptCard text={`Build a ${def.label.toLowerCase()}. ${def.test}`} />}>
        <Floor color="#FED7AA" />
        <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.9, 2, 0.3, 40]} />
          <meshStandardMaterial color="#E7E5E4" />
        </mesh>
        <MaterialObjectModel obj={obj} picks={picks} sel={results ? null : sel} testing={testing} results={results} onPick={(id) => !results && setSel(id)} />
        <Burst trigger={boom} position={[0, 2.4, 0]} />
      </Scene>
      <Controls>
        <PillRow>
          {def.parts.map((p) => {
            const r = results?.find((x) => x.part.id === p.id);
            return (
              <Pill key={p.id} active={sel === p.id && !results} tone={r ? (r.ok ? "green" : "ink") : "orange"} onClick={() => !results && setSel(p.id)}>
                {r ? (r.ok ? "✓ " : "✗ ") : ""}
                {p.label}: {picks[p.id] ? MATS[picks[p.id]!].label : "choose…"}
              </Pill>
            );
          })}
        </PillRow>
        <PillRow>
          {(Object.keys(MATS) as MatKey[]).map((m) => (
            <Pill key={m} onClick={() => choose(m)} active={picks[sel] === m} disabled={testing || !!results}>
              <span className="size-3 rounded-full ring-1 ring-black/15" style={{ background: MATS[m].color }} />
              {MATS[m].label}
            </Pill>
          ))}
        </PillRow>
        {results ? (
          <div className="flex flex-col gap-1.5">
            {results.map((r) => (
              <Note key={r.part.id} tone={r.ok ? "good" : "bad"}>
                {r.why}
              </Note>
            ))}
          </div>
        ) : (
          <div className="flex justify-center">
            <CheckButton onClick={test} disabled={!complete || testing}>
              {testing ? "Testing…" : "Test it"}
            </CheckButton>
          </div>
        )}
      </Controls>
    </>
  );
}

function matProps(m: MatKey | undefined, selected: boolean) {
  if (!m)
    return {
      color: selected ? "#FDE68A" : "#E7E5E4",
      metalness: 0,
      roughness: 0.9,
      transparent: true,
      opacity: 0.7,
      emissive: selected ? "#F59E0B" : "#000000",
      emissiveIntensity: selected ? 0.25 : 0,
    };
  const d = MATS[m];
  return {
    color: d.color,
    metalness: d.metal ? 0.75 : 0,
    roughness: d.metal ? 0.3 : m === "glass" ? 0.05 : 0.75,
    transparent: d.opacity != null,
    opacity: d.opacity ?? 1,
    emissive: selected ? "#F59E0B" : "#000000",
    emissiveIntensity: selected ? 0.25 : 0,
  };
}

function MaterialObjectModel({
  obj,
  picks,
  sel,
  testing,
  results,
  onPick,
}: {
  obj: MaterialObject;
  picks: Record<string, MatKey>;
  sel: string | null;
  testing: boolean;
  results: ReturnType<typeof judge> | null;
  onPick: (id: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * (testing ? 2.2 : 0.3);
    ref.current.position.y = 0.3 + (testing ? Math.abs(Math.sin(clock.elapsedTime * 8)) * 0.08 : 0);
  });
  const part = (id: string, children: ReactNode) => {
    const r = results?.find((x) => x.part.id === id);
    return (
      <group
        onClick={(e) => {
          e.stopPropagation();
          onPick(id);
        }}
      >
        {children}
        {r && <Label text={r.ok ? "✓" : "✗"} width={0.4} height={0.4} billboard position={PART_TAG[obj]?.[id] ?? [0, 1.4, 0]} bg={r.ok ? C.green : C.red} fg="#FFFFFF" />}
      </group>
    );
  };
  const M = (id: string) => <meshStandardMaterial {...matProps(picks[id], sel === id)} />;

  let body: ReactNode = null;
  switch (obj) {
    case "pan":
      body = (
        <>
          {part(
            "body",
            <>
              <mesh position={[0, 0.2, 0]} castShadow>
                <cylinderGeometry args={[0.95, 0.85, 0.4, 40, 1, true]} />
                {M("body")}
              </mesh>
              <mesh position={[0, 0.01, 0]}>
                <cylinderGeometry args={[0.85, 0.85, 0.04, 40]} />
                {M("body")}
              </mesh>
            </>,
          )}
          {part(
            "handle",
            <mesh position={[1.55, 0.3, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]} castShadow>
              <cylinderGeometry args={[0.08, 0.1, 1.2, 16]} />
              {M("handle")}
            </mesh>,
          )}
          {testing && (
            <mesh position={[0, -0.15, 0]}>
              <coneGeometry args={[0.5, 0.35, 20]} />
              <meshBasicMaterial color="#FB923C" transparent opacity={0.8} />
            </mesh>
          )}
        </>
      );
      break;
    case "wire":
      body = (
        <group position={[0, 0.4, 0]}>
          {part(
            "core",
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.07, 0.07, 3.6, 16]} />
              {M("core")}
            </mesh>,
          )}
          {part(
            "cover",
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.18, 0.18, 2.8, 24]} />
              {M("cover")}
            </mesh>,
          )}
          <mesh position={[1.95, 0.25, 0]}>
            <sphereGeometry args={[0.28, 20, 16]} />
            <meshStandardMaterial color="#FEF9C3" emissive={testing ? "#FACC15" : "#000000"} emissiveIntensity={testing ? 1.2 : 0} />
          </mesh>
        </group>
      );
      break;
    case "window":
      body = (
        <group position={[0, 0.9, 0]}>
          {part(
            "frame",
            <>
              {[
                [0, 0.85],
                [0, -0.85],
              ].map(([x, y], i) => (
                <mesh key={i} position={[x!, y!, 0]} castShadow>
                  <boxGeometry args={[2, 0.15, 0.15]} />
                  {M("frame")}
                </mesh>
              ))}
              {[
                [-0.93, 0],
                [0.93, 0],
              ].map(([x, y], i) => (
                <mesh key={i} position={[x!, y!, 0]} castShadow>
                  <boxGeometry args={[0.15, 1.85, 0.15]} />
                  {M("frame")}
                </mesh>
              ))}
            </>,
          )}
          {part(
            "pane",
            <mesh>
              <boxGeometry args={[1.72, 1.56, 0.04]} />
              {M("pane")}
            </mesh>,
          )}
          {testing && (
            <mesh position={[0, 0, -1.2]}>
              <sphereGeometry args={[0.3, 16, 12]} />
              <meshBasicMaterial color="#FDE047" />
            </mesh>
          )}
        </group>
      );
      break;
    case "raincoat":
      body = part(
        "coat",
        <group position={[0, 0.2, 0]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <cylinderGeometry args={[0.45, 0.7, 1.4, 24]} />
            {M("coat")}
          </mesh>
          <mesh position={[0, 1.55, 0]}>
            <sphereGeometry args={[0.35, 20, 14]} />
            {M("coat")}
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.62, 0.95, 0]} rotation={[0, 0, s * 0.5]}>
              <cylinderGeometry args={[0.13, 0.15, 0.9, 16]} />
              {M("coat")}
            </mesh>
          ))}
        </group>,
      );
      break;
    case "bucket":
      body = (
        <group position={[0, 0.05, 0]}>
          {part(
            "body",
            <>
              <mesh position={[0, 0.6, 0]} castShadow>
                <cylinderGeometry args={[0.8, 0.6, 1.2, 32, 1, true]} />
                {M("body")}
              </mesh>
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.6, 0.6, 0.04, 32]} />
                {M("body")}
              </mesh>
            </>,
          )}
          {part(
            "handle",
            <mesh position={[0, 1.2, 0]}>
              <torusGeometry args={[0.78, 0.04, 8, 32, Math.PI]} />
              {M("handle")}
            </mesh>,
          )}
        </group>
      );
      break;
    case "tyre":
      body = (
        <group position={[0, 1.1, 0]}>
          {part(
            "tyre",
            <mesh castShadow>
              <torusGeometry args={[0.9, 0.14, 16, 48]} />
              {M("tyre")}
            </mesh>,
          )}
          {part(
            "rim",
            <>
              <mesh>
                <torusGeometry args={[0.76, 0.05, 10, 48]} />
                {M("rim")}
              </mesh>
              {Array.from({ length: 8 }, (_, i) => (
                <mesh key={i} rotation={[0, 0, (i / 8) * Math.PI]}>
                  <boxGeometry args={[1.5, 0.025, 0.025]} />
                  {M("rim")}
                </mesh>
              ))}
            </>,
          )}
        </group>
      );
      break;
    case "shirt":
      body = part(
        "cloth",
        <group position={[0, 0.9, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.2, 1.4, 0.3]} />
            {M("cloth")}
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.8, 0.45, 0]} rotation={[0, 0, s * -0.6]}>
              <boxGeometry args={[0.6, 0.38, 0.28]} />
              {M("cloth")}
            </mesh>
          ))}
        </group>,
      );
      break;
    case "screwdriver":
      body = (
        <group position={[0, 0.45, 0]} rotation={[0, 0, Math.PI / 2]}>
          {part(
            "shaft",
            <>
              <mesh position={[0, -0.9, 0]} castShadow>
                <cylinderGeometry args={[0.05, 0.05, 1.3, 12]} />
                {M("shaft")}
              </mesh>
              <mesh position={[0, -1.6, 0]}>
                <boxGeometry args={[0.16, 0.14, 0.03]} />
                {M("shaft")}
              </mesh>
            </>,
          )}
          {part(
            "handle",
            <mesh position={[0, 0.3, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.17, 1.1, 20]} />
              {M("handle")}
            </mesh>,
          )}
        </group>
      );
      break;
    case "bottle":
      body = (
        <group position={[0, 0.05, 0]}>
          {part(
            "body",
            <>
              <mesh position={[0, 0.7, 0]} castShadow>
                <cylinderGeometry args={[0.55, 0.55, 1.4, 32]} />
                {M("body")}
              </mesh>
              <mesh position={[0, 1.55, 0]}>
                <cylinderGeometry args={[0.35, 0.55, 0.3, 32]} />
                {M("body")}
              </mesh>
            </>,
          )}
          <Sph rad={0.16} p={[0.15, 0.4, 0.1]} c="#65A30D" />
          <Sph rad={0.14} p={[-0.15, 0.55, -0.1]} c="#EA580C" />
          {part(
            "cap",
            <mesh position={[0, 1.8, 0]}>
              <cylinderGeometry args={[0.38, 0.38, 0.22, 32]} />
              {M("cap")}
            </mesh>,
          )}
        </group>
      );
      break;
  }
  return (
    <group ref={ref}>
      <group scale={1.35}>{body}</group>
    </group>
  );
}

const PART_TAG: Partial<Record<MaterialObject, Record<string, V3>>> = {
  pan: { body: [0, 0.9, 0], handle: [1.7, 0.9, 0] },
  wire: { core: [-1.8, 0.9, 0], cover: [0, 0.9, 0] },
  window: { pane: [0, 0.2, 0.3], frame: [0.95, 1.1, 0.3] },
  bucket: { body: [0, 1.0, 0.9], handle: [0, 2.2, 0] },
  tyre: { tyre: [0, 1.25, 0.3], rim: [0, 0, 0.3] },
  screwdriver: { shaft: [-1.6, 0.4, 0], handle: [0.3, 0.5, 0] },
  bottle: { body: [0, 0.8, 0.7], cap: [0, 2.2, 0] },
};
