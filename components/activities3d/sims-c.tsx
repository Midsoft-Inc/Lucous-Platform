"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { BarChart3, Check, Clock as ClockIcon, Eraser, FlipHorizontal2, Grid2x2, Minus, Plus, Ruler, Scale, X } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { clockText, shuffled, timeWords, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, SpeakButton, speak, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { Model } from "./models";
import { Chip, InfoBar } from "./sims-a";
import { BRIGHT, Burst, C, damp, Label, Scene, Tree } from "./three-kit";

type Props<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

function Floor({ color = "#FED7AA" }: { color?: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[40, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

const hover = {
  onPointerOver: () => (document.body.style.cursor = "pointer"),
  onPointerOut: () => (document.body.style.cursor = ""),
};

// ═════════════════════════════════════════════════════════════════════
// Measure: balance scale, ruler and measuring jug.
// ═════════════════════════════════════════════════════════════════════
const WEIGH = [
  { name: "apple", grams: 200, model: "apple" as const },
  { name: "mango", grams: 300, model: "mango" as const },
  { name: "book", grams: 500, model: "book" as const },
  { name: "bucket of sand", grams: 1500, model: "bucket" as const },
  { name: "clay pot of water", grams: 2000, model: "pot" as const },
];
const WEIGHTS = [1000, 500, 200, 100];
const LENGTHS = [
  { name: "pencil", cm: 12, color: C.yellow },
  { name: "crayon", cm: 8, color: C.green },
  { name: "eraser", cm: 5, color: C.pink },
  { name: "comb", cm: 15, color: C.sky },
];
const JUG_TARGETS = [500, 750];
const fmtGrams = (g: number) => (g >= 1000 ? `${g / 1000} kg` : `${g} g`).replace(".5 kg", " kg 500 g");

export function Measure({ meta, config, onComplete }: Props<"measure">) {
  const goals = config.tools.flatMap((t) =>
    t === "balance"
      ? [{ id: "bal", label: "Balance 2 different objects" }]
      : t === "ruler"
        ? [{ id: "rul", label: "Measure 2 objects with the ruler" }]
        : [{ id: "jug", label: "Fill the jug to 500 ml and 750 ml" }],
  );
  return (
    <SimShell meta={meta} icon={Scale} onComplete={onComplete} goals={goals}>
      {(mark) => <MeasureLab tools={config.tools} mark={mark} />}
    </SimShell>
  );
}

function MeasureLab({ tools, mark }: { tools: ("balance" | "ruler" | "jug")[]; mark: (id: string) => void }) {
  const [tool, setTool] = useState(tools[0]!);
  return (
    <>
      <div className="mb-2 flex flex-wrap gap-2">
        {tools.map((t) => (
          <Chip key={t} onClick={() => setTool(t)} active={tool === t}>
            {t === "balance" ? <Scale className="size-4" /> : t === "ruler" ? <Ruler className="size-4" /> : <BeakerGlyph />}
            {t === "balance" ? "Balance" : t === "ruler" ? "Ruler" : "Measuring jug"}
          </Chip>
        ))}
      </div>
      {tool === "balance" && <BalanceTool mark={mark} />}
      {tool === "ruler" && <RulerTool mark={mark} />}
      {tool === "jug" && <JugTool mark={mark} />}
    </>
  );
}

function BeakerGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <path d="M5 3h14M7 3v16a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V3M7 11h10" />
    </svg>
  );
}

function BalanceTool({ mark }: { mark: (id: string) => void }) {
  const [obj, setObj] = useState(0);
  const [weights, setWeights] = useState<number[]>([]);
  const [balanced, setBalanced] = useState<string[]>([]);
  const [boom, setBoom] = useState(0);
  const o = WEIGH[obj]!;
  const right = weights.reduce((a, b) => a + b, 0);
  useEffect(() => {
    if (right !== o.grams) return;
    setBoom((b) => b + 1);
    speak(`Balanced! The ${o.name} weighs ${fmtGrams(o.grams)}.`);
    setBalanced((list) => {
      const next = list.includes(o.name) ? list : [...list, o.name];
      if (next.length >= 2) mark("bal");
      return next;
    });
  }, [right, o, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 4, 8.5], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF4E6">
        <BalanceWorld left={o.grams} right={right} model={o.model} weights={weights} />
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <InfoBar>
        <div className="flex w-full flex-wrap gap-2">
          {WEIGH.map((w, i) => (
            <Chip
              key={w.name}
              onClick={() => {
                setObj(i);
                setWeights([]);
              }}
              active={obj === i}
            >
              {w.name}
            </Chip>
          ))}
        </div>
        <span className="text-xs font-bold text-[#57534E]">Add a weight:</span>
        {WEIGHTS.map((w) => (
          <Chip key={w} onClick={() => setWeights((ws) => (ws.length < 10 ? [...ws, w] : ws))}>
            <Plus className="size-3.5" /> {fmtGrams(w)}
          </Chip>
        ))}
        <Chip onClick={() => setWeights([])}>
          <Eraser className="size-4" /> Clear
        </Chip>
        <p className="w-full text-sm sm:text-base">
          Weights: <span className="font-bold">{fmtGrams(right) === "0 g" ? "none" : fmtGrams(right)}</span> ·{" "}
          {right === o.grams ? (
            <span className="font-bold text-[#15803D]">
              Balanced! The {o.name} weighs {fmtGrams(o.grams)}.
            </span>
          ) : right < o.grams ? (
            <span className="text-[#C2410C]">The {o.name} is heavier. Add more weight.</span>
          ) : (
            <span className="text-[#C2410C]">The weights are heavier. Clear and try smaller weights.</span>
          )}
        </p>
      </InfoBar>
    </>
  );
}

function BalanceWorld({ left, right, model, weights }: { left: number; right: number; model: (typeof WEIGH)[number]["model"]; weights: number[] }) {
  const beam = useRef<THREE.Group>(null);
  const panL = useRef<THREE.Group>(null);
  const panR = useRef<THREE.Group>(null);
  const tilt = THREE.MathUtils.clamp((right - left) / 1500, -1, 1) * 0.32;
  useFrame((_, dt) => {
    if (!beam.current) return;
    beam.current.rotation.z = damp(beam.current.rotation.z, -tilt, 4, dt);
    const a = beam.current.rotation.z;
    if (panL.current) panL.current.position.y = 2.6 + Math.sin(a) * -2.2 - 1.3;
    if (panR.current) panR.current.position.y = 2.6 + Math.sin(a) * 2.2 - 1.3;
  });
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[1.6, 0.2, 1]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 2.6, 12]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <group ref={beam} position={[0, 2.7, 0]}>
        <mesh castShadow>
          <boxGeometry args={[4.6, 0.14, 0.2]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.3, 16]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      </group>
      {([-2.2, 2.2] as const).map((x, side) => (
        <group
          key={x}
          ref={side === 0 ? panL : panR}
          position={[x, 1.3, 0]}
        >
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 1.3, 4]} />
            <meshStandardMaterial color={C.grey} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.9, 0.7, 0.12, 32]} />
            <meshStandardMaterial color="#E7E5E4" metalness={0.3} roughness={0.4} />
          </mesh>
          {side === 0 ? (
            <Model name={model} position={[0, 0.06, 0]} scale={model === "pot" || model === "bucket" ? 0.9 : 1.1} />
          ) : (
            weights.map((w, i) => {
              const s = w >= 1000 ? 0.42 : w >= 500 ? 0.34 : w >= 200 ? 0.27 : 0.22;
              return (
                <group key={i} position={[((i % 3) - 1) * 0.45, 0.06 + s / 2 + Math.floor(i / 3) * 0.4, ((Math.floor(i / 3) % 2) - 0.5) * 0.2]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[s * 0.8, s, s, 16]} />
                    <meshStandardMaterial color="#57534E" metalness={0.4} roughness={0.4} />
                  </mesh>
                  <Label text={fmtGrams(w)} width={s * 1.6} height={s * 0.6} position={[0, 0, s + 0.01]} bg="transparent" fg="#FFFFFF" />
                </group>
              );
            })
          )}
        </group>
      ))}
      <Tree position={[-5.5, 0, -3]} scale={1.4} />
      <Tree position={[5.5, 0, -3]} scale={1.5} color="#16A34A" />
    </group>
  );
}

const CM = 0.38;
function RulerTool({ mark }: { mark: (id: string) => void }) {
  const [obj, setObj] = useState(0);
  const [reading, setReading] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [boom, setBoom] = useState(0);
  const o = LENGTHS[obj]!;
  useEffect(() => {
    if (reading !== o.cm) return;
    setBoom((b) => b + 1);
    speak(`The ${o.name} is ${o.cm} centimetres long.`);
    setDone((d) => {
      const next = d.includes(o.name) ? d : [...d, o.name];
      if (next.length >= 2) mark("rul");
      return next;
    });
  }, [reading, o, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 6, 6.6], fov: 45 }} target={[0, 0, 0.3]} bg="#FFF4E6">
        <Floor color="#FDE68A" />
        {/* Ruler 0–20 cm */}
        <mesh position={[0, 0.06, 0.8]} receiveShadow castShadow>
          <boxGeometry args={[20 * CM + 0.6, 0.12, 1]} />
          <meshStandardMaterial color="#FEF3C7" />
        </mesh>
        {Array.from({ length: 21 }, (_, i) => (
          <group key={i} position={[(i - 10) * CM, 0.125, 0.45]}>
            <mesh>
              <boxGeometry args={[0.03, 0.01, i % 5 === 0 ? 0.35 : 0.2]} />
              <meshBasicMaterial color={C.ink} />
            </mesh>
            <Label text={String(i)} width={0.34} height={0.26} position={[0, 0.01, 0.42]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" />
          </group>
        ))}
        {/* Object lying on the ruler from 0 */}
        <group position={[-10 * CM + (o.cm * CM) / 2, 0.3, -0.05]}>
          <RoundedBox args={[o.cm * CM, 0.3, 0.42]} radius={0.12} castShadow>
            <meshStandardMaterial color={o.color} />
          </RoundedBox>
          <Label text={o.name} width={1.4} height={0.34} position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" />
        </group>
        {/* Reading marker */}
        <RulerMarker x={(reading - 10) * CM} ok={reading === o.cm} />
        <Burst trigger={boom} position={[(o.cm - 10) * CM, 0.8, 0]} />
      </Scene>
      <InfoBar>
        <div className="flex w-full flex-wrap gap-2">
          {LENGTHS.map((l, i) => (
            <Chip
              key={l.name}
              onClick={() => {
                setObj(i);
                setReading(0);
              }}
              active={obj === i}
            >
              {l.name}
            </Chip>
          ))}
        </div>
        <label className="flex w-full items-center gap-3 text-sm font-semibold">
          Move the marker to the end of the {o.name}:
          <input type="range" min={0} max={20} value={reading} onChange={(e) => setReading(Number(e.target.value))} className="flex-1 accent-[#EA580C]" />
          <span className="w-14 text-right text-lg font-bold tabular-nums">{reading} cm</span>
        </label>
        {reading === o.cm && (
          <p className="text-sm font-bold text-[#15803D]">
            The {o.name} is {o.cm} cm long.
          </p>
        )}
      </InfoBar>
    </>
  );
}

function RulerMarker({ x, ok }: { x: number; ok: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.x = damp(ref.current.position.x, x, 12, dt);
  });
  return (
    <group ref={ref} position={[x, 0, 0.5]}>
      <mesh position={[0, 0.8, -0.5]}>
        <boxGeometry args={[0.05, 1.4, 0.05]} />
        <meshStandardMaterial color={ok ? C.green : C.orange} />
      </mesh>
      <mesh position={[0, 1.55, -0.5]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.16, 0.3, 16]} />
        <meshStandardMaterial color={ok ? C.green : C.orange} />
      </mesh>
    </group>
  );
}

function JugTool({ mark }: { mark: (id: string) => void }) {
  const [ml, setMl] = useState(0);
  const [hit, setHit] = useState<number[]>([]);
  const [boom, setBoom] = useState(0);
  const pour = (n: number) => setMl((m) => Math.min(1000, m + n));
  useEffect(() => {
    if (!JUG_TARGETS.includes(ml)) return;
    setBoom((b) => b + 1);
    speak(`${ml} millilitres.`);
    setHit((h) => {
      const next = h.includes(ml) ? h : [...h, ml];
      if (JUG_TARGETS.every((t) => next.includes(t))) mark("jug");
      return next;
    });
  }, [ml, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 3.2, 7], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF4E6">
        <JugWorld ml={ml} />
        <Burst trigger={boom} position={[0, 3.2, 0]} colors={[C.sky, C.blue, "#FFFFFF"]} />
      </Scene>
      <InfoBar>
        <Chip onClick={() => pour(100)}>
          <Plus className="size-3.5" /> Cup of 100 ml
        </Chip>
        <Chip onClick={() => pour(250)}>
          <Plus className="size-3.5" /> Glass of 250 ml
        </Chip>
        <Chip onClick={() => setMl(0)}>
          <Minus className="size-3.5" /> Empty
        </Chip>
        <p className="w-full text-sm sm:text-base">
          <span className="text-2xl font-bold text-[#0284C7] tabular-nums">{ml} ml</span>
          {ml === 1000 && <span className="ml-2 font-bold text-[#15803D]">= 1 litre!</span>}
          <span className="ml-2 text-[#57534E]">
            Targets: {JUG_TARGETS.map((t) => `${t} ml${hit.includes(t) ? " (done)" : ""}`).join(", ")}
          </span>
        </p>
      </InfoBar>
    </>
  );
}

function JugWorld({ ml }: { ml: number }) {
  const water = useRef<THREE.Mesh>(null);
  const H = 3;
  useFrame((_, dt) => {
    const w = water.current;
    if (!w) return;
    const target = Math.max(0.001, (ml / 1000) * H);
    w.scale.y = damp(w.scale.y, target, 5, dt);
    w.position.y = 0.2 + w.scale.y / 2;
  });
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[1.3, 1.3, 0.2, 40]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <mesh ref={water} position={[0, 0.2, 0]} scale={[1, 0.001, 1]}>
        <cylinderGeometry args={[0.95, 0.95, 1, 40]} />
        <meshStandardMaterial color="#38BDF8" transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 0.2 + H / 2 + 0.1, 0]}>
        <cylinderGeometry args={[1, 1, H + 0.2, 40, 1, true]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[250, 500, 750, 1000].map((m) => (
        <group key={m} position={[0, 0.2 + (m / 1000) * H, 1.02]}>
          <mesh>
            <boxGeometry args={[0.5, 0.03, 0.01]} />
            <meshBasicMaterial color={C.ink} />
          </mesh>
          <Label text={m === 1000 ? "1 L" : `${m} ml`} width={0.8} height={0.3} position={[0.75, 0, 0]} bg="transparent" />
        </group>
      ))}
      <mesh position={[1.15, 2, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.5, 0.08, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={0.6} />
      </mesh>
      <Tree position={[-4.5, 0, -3]} scale={1.3} />
      <Tree position={[4.5, 0, -3]} scale={1.4} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Clock: drag the minute hand or use the buttons.
// ═════════════════════════════════════════════════════════════════════
let clockTex: THREE.CanvasTexture | null = null;
function clockFace() {
  if (clockTex) return clockTex;
  const s = 512;
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = s * 0.47;
    const r2 = i % 5 === 0 ? s * 0.42 : s * 0.445;
    ctx.strokeStyle = i % 5 === 0 ? "#1C1917" : "#A8A29E";
    ctx.lineWidth = i % 5 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(s / 2 + Math.sin(a) * r1, s / 2 - Math.cos(a) * r1);
    ctx.lineTo(s / 2 + Math.sin(a) * r2, s / 2 - Math.cos(a) * r2);
    ctx.stroke();
  }
  ctx.fillStyle = "#1C1917";
  ctx.font = `700 ${s * 0.09}px ${getComputedStyle(document.body).fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    ctx.fillText(String(h), s / 2 + Math.sin(a) * s * 0.34, s / 2 - Math.cos(a) * s * 0.34);
  }
  clockTex = new THREE.CanvasTexture(c);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  return clockTex;
}

export function ClockLab({ meta, config, onComplete }: Props<"clock">) {
  return (
    <SimShell meta={meta} icon={ClockIcon} onComplete={onComplete} goals={config.targets.map(([h, m]) => ({ id: `${h}:${m}`, label: `Set the clock to ${timeWords(h, m)}` }))}>
      {(mark) => <ClockBench targets={config.targets} mark={mark} />}
    </SimShell>
  );
}

function ClockBench({ targets, mark }: { targets: [number, number][]; mark: (id: string) => void }) {
  const [mins, setMins] = useState(3 * 60); // minutes after 12:00
  const [boom, setBoom] = useState(0);
  const h = Math.floor(mins / 60) % 12 || 12;
  const m = mins % 60;
  const add = (d: number) => setMins((x) => (((x + d) % 720) + 720) % 720);
  useEffect(() => {
    const hit = targets.find(([th, tm]) => th === h && tm === m);
    if (hit) {
      mark(`${h}:${m}`);
      setBoom((b) => b + 1);
      speak(`${timeWords(h, m)}.`);
    }
  }, [h, m, targets, mark]);
  const setMinuteFromAngle = (minute: number) => {
    setMins((x) => {
      const hour = Math.floor(x / 60);
      const old = x % 60;
      let nh = hour;
      if (old > 45 && minute < 15) nh += 1;
      if (old < 15 && minute > 45) nh -= 1;
      return ((((nh * 60 + minute) % 720) + 720) % 720);
    });
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 7.5], fov: 45 }} target={[0, 2.4, 0]} bg="#FFF4E6">
        <ClockWorld mins={mins} onMinute={setMinuteFromAngle} />
        <Burst trigger={boom} position={[0, 2.4, 0.8]} />
      </Scene>
      <InfoBar>
        <Chip onClick={() => add(-60)}>
          <Minus className="size-3.5" /> 1 hour
        </Chip>
        <Chip onClick={() => add(60)}>
          <Plus className="size-3.5" /> 1 hour
        </Chip>
        <Chip onClick={() => add(-5)}>
          <Minus className="size-3.5" /> 5 min
        </Chip>
        <Chip onClick={() => add(5)}>
          <Plus className="size-3.5" /> 5 min
        </Chip>
        <Chip onClick={() => add(15)}>
          <Plus className="size-3.5" /> 15 min
        </Chip>
        <p className="mr-auto w-full text-sm sm:w-auto sm:text-base">
          <span className="text-2xl font-bold text-[#EA580C] tabular-nums">{clockText(h, m)}</span> <span className="font-semibold">· {timeWords(h, m)}</span>
        </p>
        <SpeakButton text={timeWords(h, m)} className="bg-[#FFEDD5]" />
        <span className="w-full text-xs text-[#78716C]">Tip: drag the long minute hand around the clock face.</span>
      </InfoBar>
    </>
  );
}

function ClockWorld({ mins, onMinute }: { mins: number; onMinute: (m: number) => void }) {
  const hourHand = useRef<THREE.Group>(null);
  const minHand = useRef<THREE.Group>(null);
  const dragging = useRef(false);
  const tex = useMemo(() => clockFace(), []);
  useFrame((_, dt) => {
    const hourA = -((mins / 720) * Math.PI * 2);
    const minA = -(((mins % 60) / 60) * Math.PI * 2);
    if (hourHand.current) hourHand.current.rotation.z = damp(hourHand.current.rotation.z, hourA, 10, dt);
    if (minHand.current) {
      const cur = minHand.current.rotation.z;
      let target = minA;
      while (target - cur > Math.PI) target -= Math.PI * 2;
      while (target - cur < -Math.PI) target += Math.PI * 2;
      minHand.current.rotation.z = damp(cur, target, 12, dt);
    }
  });
  const fromEvent = (e: ThreeEvent<PointerEvent>) => {
    const p = e.point;
    const a = Math.atan2(p.x, p.y - 2.4);
    const minute = Math.round((((a / (Math.PI * 2)) * 60 + 60) % 60) / 5) * 5;
    onMinute(minute % 60);
  };
  return (
    <group>
      <Floor />
      <group position={[0, 2.4, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[2.25, 2.25, 0.4, 64]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
        <mesh
          position={[0, 0, 0.21]}
          onPointerDown={(e) => {
            e.stopPropagation();
            dragging.current = true;
            (e.target as Element | null)?.setPointerCapture?.(e.pointerId);
            fromEvent(e);
          }}
          onPointerMove={(e) => dragging.current && fromEvent(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerLeave={() => (dragging.current = false)}
          {...hover}
        >
          <circleGeometry args={[2, 64]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
        <group ref={hourHand} position={[0, 0, 0.26]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[0.16, 1.1, 0.06]} />
            <meshStandardMaterial color={C.ink} />
          </mesh>
        </group>
        <group ref={minHand} position={[0, 0, 0.3]}>
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[0.09, 1.6, 0.05]} />
            <meshStandardMaterial color={C.orangeDeep} />
          </mesh>
        </group>
        <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.06, 20]} />
          <meshStandardMaterial color={C.green} />
        </mesh>
      </group>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.6, 0.2, 0.9]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <mesh position={[0, 0.2 + 0.0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.2, 8]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <Tree position={[-4.5, 0, -2.5]} scale={1.4} />
      <Tree position={[4.5, 0, -2.5]} scale={1.5} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Symmetry: paint tiles and watch the mirror copy them.
// ═════════════════════════════════════════════════════════════════════
const SC = 8;
const SR = 6;
const PAINTS = [C.orange, C.green, C.sky, C.pink];
const CHALLENGES: number[][][] = [
  // left-half patterns as [row, col] lists (cols 0–3)
  [[0, 3], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3], [3, 3], [4, 2], [5, 3]],
  [[0, 0], [1, 1], [2, 2], [3, 3], [4, 2], [5, 1], [2, 3], [3, 2]],
  [[1, 1], [1, 2], [1, 3], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [5, 3]],
];

export function Symmetry({ meta, onComplete }: Props<"symmetry">) {
  return (
    <SimShell
      meta={meta}
      icon={FlipHorizontal2}
      onComplete={onComplete}
      goals={[
        { id: "paint", label: "Paint 6 tiles with the mirror on" },
        { id: "turn", label: "Try a sideways mirror line" },
        { id: "challenge", label: "Finish a mirror challenge" },
      ]}
    >
      {(mark) => <SymmetryLab mark={mark} />}
    </SimShell>
  );
}

type Cells = Record<string, string>;
function SymmetryLab({ mark }: { mark: (id: string) => void }) {
  const [cells, setCells] = useState<Cells>({});
  const [paint, setPaint] = useState(PAINTS[0]!);
  const [axis, setAxis] = useState<"v" | "h">("v");
  const [challenge, setChallenge] = useState<number | null>(null);
  const [painted, setPainted] = useState(0);
  const [boom, setBoom] = useState(0);
  const mirror = (r: number, c: number): [number, number] => (axis === "v" ? [r, SC - 1 - c] : [SR - 1 - r, c]);

  const tap = (r: number, c: number) => {
    const key = `${r},${c}`;
    if (challenge !== null) {
      if (c < SC / 2) return; // the left half is the given pattern
      const next = { ...cells };
      if (next[key]) delete next[key];
      else next[key] = paint;
      setCells(next);
      const want = CHALLENGES[challenge]!.map(([rr, cc]) => `${rr},${SC - 1 - cc!}`);
      const right = Object.keys(next).filter((k) => Number(k.split(",")[1]) >= SC / 2);
      if (want.length === right.length && want.every((k) => next[k])) {
        mark("challenge");
        setBoom((b) => b + 1);
        speak("Perfect mirror image!");
      }
      return;
    }
    const [mr, mc] = mirror(r, c);
    setCells((s) => {
      const next = { ...s };
      if (next[key]) {
        delete next[key];
        delete next[`${mr},${mc}`];
      } else {
        next[key] = paint;
        next[`${mr},${mc}`] = paint;
      }
      return next;
    });
    const n = painted + 1;
    setPainted(n);
    if (n >= 6) mark("paint");
  };
  const startChallenge = () => {
    const i = Math.floor(Math.random() * CHALLENGES.length);
    setAxis("v");
    setChallenge(i);
    const s: Cells = {};
    for (const [r, c] of CHALLENGES[i]!) s[`${r},${c}`] = C.green;
    setCells(s);
  };
  return (
    <>
      <Scene camera={{ position: [0, 6.4, 5], fov: 45 }} target={[0, 0, 0.4]} bg="#FFF4E6">
        <SymmetryWorld cells={cells} axis={axis} onTap={tap} lockLeft={challenge !== null} />
        <Burst trigger={boom} position={[0, 1.5, 0]} />
      </Scene>
      <InfoBar>
        {PAINTS.map((p) => (
          <button
            key={p}
            type="button"
            aria-label="Choose colour"
            aria-pressed={paint === p}
            onClick={() => setPaint(p)}
            className={cn("size-9 rounded-xl ring-2 ring-offset-2 transition", paint === p ? "ring-[#1C1917]" : "ring-transparent")}
            style={{ background: p }}
          />
        ))}
        <Chip
          onClick={() => {
            setChallenge(null);
            setCells({});
            setAxis((a) => (a === "v" ? "h" : "v"));
            mark("turn");
          }}
          disabled={challenge !== null}
        >
          <FlipHorizontal2 className="size-4" /> {axis === "v" ? "Sideways mirror" : "Upright mirror"}
        </Chip>
        <Chip onClick={startChallenge} active={challenge !== null}>
          <Grid2x2 className="size-4" /> Mirror challenge
        </Chip>
        <Chip
          onClick={() => {
            setCells({});
            setChallenge(null);
          }}
        >
          <Eraser className="size-4" /> Clear
        </Chip>
        <p className="w-full text-sm text-[#57534E]">
          {challenge !== null
            ? "Challenge: the mirror is off! Paint the right side so it is the mirror image of the green left side."
            : "Tap tiles to paint them. The mirror line copies every tile to the other side: that is symmetry."}
        </p>
      </InfoBar>
    </>
  );
}

function SymmetryWorld({ cells, axis, onTap, lockLeft }: { cells: Cells; axis: "v" | "h"; onTap: (r: number, c: number) => void; lockLeft: boolean }) {
  const T = 0.8;
  const refs = useRef<Record<string, THREE.Mesh | null>>({});
  useFrame((_, dt) => {
    for (const [k, m] of Object.entries(refs.current)) {
      if (!m) continue;
      const on = Boolean(cells[k]);
      m.scale.y = damp(m.scale.y, on ? 1 : 0.15, 10, dt);
      m.position.y = (m.scale.y * 0.4) / 2;
    }
  });
  return (
    <group>
      <Floor />
      {Array.from({ length: SR }, (_, r) =>
        Array.from({ length: SC }, (_, c) => {
          const k = `${r},${c}`;
          const color = cells[k];
          const dim = lockLeft && c < SC / 2;
          return (
            <mesh
              key={k}
              ref={(el) => {
                refs.current[k] = el;
              }}
              position={[(c - (SC - 1) / 2) * T, 0.03, (r - (SR - 1) / 2) * T]}
              scale={[1, 0.15, 1]}
              onClick={(e) => {
                e.stopPropagation();
                onTap(r, c);
              }}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[T * 0.92, 0.4, T * 0.92]} />
              <meshStandardMaterial color={color ?? ((r + c) % 2 ? "#FFFFFF" : "#FFF7ED")} transparent={dim && !color} opacity={dim && !color ? 0.6 : 1} />
            </mesh>
          );
        }),
      )}
      {!lockLeft && (
        <mesh position={[0, 0.6, 0]} rotation={axis === "v" ? [0, Math.PI / 2, 0] : [0, 0, 0]}>
          <planeGeometry args={[axis === "v" ? SR * T + 0.4 : SC * T + 0.4, 1.2]} />
          <meshStandardMaterial color="#7DD3FC" transparent opacity={0.35} metalness={0.6} roughness={0.1} side={THREE.DoubleSide} />
        </mesh>
      )}
      <mesh position={[0, 0.02, 0]} rotation={axis === "v" ? [0, 0, 0] : [0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.06, 0.05, (axis === "v" ? SR : SC) * T + 0.4]} />
        <meshStandardMaterial color={C.red} />
      </mesh>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Graph: count objects and build a 3D bar graph.
// ═════════════════════════════════════════════════════════════════════
export function Graph({ meta, config, onComplete }: Props<"graph">) {
  return (
    <SimShell
      meta={meta}
      icon={BarChart3}
      onComplete={onComplete}
      goals={[...config.categories.map((c, i) => ({ id: `c${i}`, label: `Make the ${c.label.toLowerCase()} bar correct` })), { id: "q", label: "Answer the question about the graph" }]}
    >
      {(mark) => <GraphLab config={config} mark={mark} />}
    </SimShell>
  );
}

function GraphLab({ config, mark }: { config: Props<"graph">["config"]; mark: (id: string) => void }) {
  const [bars, setBars] = useState<number[]>(config.categories.map(() => 0));
  const [picked, setPicked] = useState<string | null>(null);
  const options = useMemo(() => shuffled(config.question.options), [config.question]);
  const allRight = config.categories.every((c, i) => bars[i] === c.count);
  const set = (i: number, v: number) => {
    const next = bars.map((b, k) => (k === i ? Math.max(0, Math.min(10, v)) : b));
    setBars(next);
    if (next[i] === config.categories[i]!.count) mark(`c${i}`);
  };
  return (
    <>
      <Scene camera={{ position: [0, 6.5, 9], fov: 45 }} target={[0, 0.8, 0]} bg="#FFF4E6" controls={{ minDistance: 7, maxDistance: 15 }}>
        <GraphWorld categories={config.categories} bars={bars} />
      </Scene>
      <InfoBar>
        <p className="w-full text-sm font-bold">{config.title}: count each kind on the left, then set its bar.</p>
        {config.categories.map((c, i) => (
          <div key={c.label} className="flex items-center gap-1 rounded-xl bg-[#FFF7ED] px-2 py-1 ring-1 ring-[#FED7AA]">
            <span className="size-3 rounded-full" style={{ background: BRIGHT[i % BRIGHT.length] }} />
            <span className="px-1 text-xs font-bold">{c.label}</span>
            <button type="button" aria-label={`Less ${c.label}`} onClick={() => set(i, bars[i]! - 1)} className="flex size-7 items-center justify-center rounded-lg bg-white shadow-sm">
              <Minus className="size-3.5" />
            </button>
            <span className="w-5 text-center font-bold tabular-nums">{bars[i]}</span>
            <button type="button" aria-label={`More ${c.label}`} onClick={() => set(i, bars[i]! + 1)} className="flex size-7 items-center justify-center rounded-lg bg-white shadow-sm">
              <Plus className="size-3.5" />
            </button>
            {bars[i] === c.count && <Check className="size-4 text-[#15803D]" aria-label="Correct" />}
          </div>
        ))}
        {allRight && (
          <div className="flex w-full flex-wrap items-center gap-2 border-t border-[#FFEDD5] pt-2">
            <p className="mr-auto text-sm font-bold">{config.question.prompt}</p>
            {options.map((o) => (
              <Chip
                key={o}
                onClick={() => {
                  setPicked(o);
                  if (o === config.question.answer) {
                    mark("q");
                    speak(`Yes! ${o}.`);
                  }
                }}
                active={picked === o}
              >
                {picked === o && (o === config.question.answer ? <Check className="size-4" /> : <X className="size-4" />)}
                {o}
              </Chip>
            ))}
          </div>
        )}
      </InfoBar>
    </>
  );
}

function GraphWorld({ categories, bars }: { categories: Props<"graph">["config"]["categories"]; bars: number[] }) {
  const items = useMemo(() => {
    const list: { model: (typeof categories)[number]["model"]; x: number; z: number; r: number }[] = [];
    let seed = 7;
    const rnd = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const cells = Array.from({ length: 48 }, (_, i) => i).sort(() => rnd() - 0.5);
    let k = 0;
    categories.forEach((c) => {
      for (let i = 0; i < c.count; i++) {
        const cell = cells[k++]!;
        list.push({ model: c.model, x: -5.2 + (cell % 8) * 0.62 + rnd() * 0.15, z: -2.2 + Math.floor(cell / 8) * 0.8 + rnd() * 0.15, r: rnd() * Math.PI });
      }
    });
    return list;
  }, [categories]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((_, dt) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      const h = Math.max(0.001, bars[i]! * 0.36);
      m.scale.y = damp(m.scale.y, h, 8, dt);
      m.position.y = m.scale.y / 2 + 0.06;
    });
  });
  const span = 4.6 / categories.length;
  return (
    <group>
      <Floor />
      <mesh position={[-3, 0.02, -0.4]} receiveShadow>
        <boxGeometry args={[5.6, 0.04, 5.4]} />
        <meshStandardMaterial color="#FEF3C7" />
      </mesh>
      {items.map((it, i) => (
        <Model key={i} name={it.model} position={[it.x, 0.04, it.z]} rotation={[0, it.r, 0]} scale={0.55} />
      ))}
      {/* Bar graph */}
      <mesh position={[2.8, 0.03, -0.4]} receiveShadow>
        <boxGeometry args={[5.2, 0.06, 4]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      {Array.from({ length: 11 }, (_, n) => (
        <group key={n} position={[0.45, n * 0.36 + 0.06, -1.6]}>
          <mesh position={[2.35, 0, 0]}>
            <boxGeometry args={[4.8, 0.01, 0.01]} />
            <meshBasicMaterial color="#D6D3D1" />
          </mesh>
          {n % 2 === 0 && <Label text={String(n)} width={0.32} height={0.24} position={[-0.1, 0, 0]} bg="transparent" />}
        </group>
      ))}
      {categories.map((c, i) => {
        const x = 0.9 + span / 2 + i * span;
        const ok = bars[i] === c.count;
        return (
          <group key={c.label}>
            <mesh
              ref={(el) => {
                refs.current[i] = el;
              }}
              position={[x, 0.06, -1.2]}
              scale={[1, 0.001, 1]}
              castShadow
            >
              <boxGeometry args={[span * 0.6, 1, 0.7]} />
              <meshStandardMaterial color={ok ? C.green : BRIGHT[i % BRIGHT.length]} />
            </mesh>
            <Label text={c.label} width={span * 0.95} height={0.35} position={[x, 0.08, -0.4]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" />
          </group>
        );
      })}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Area and perimeter: lay tiles and see the fence around them.
// ═════════════════════════════════════════════════════════════════════
const AG = 8;
const AT = 0.72;

export function AreaBuilder({ meta, config, onComplete }: Props<"area">) {
  return (
    <SimShell
      meta={meta}
      icon={Grid2x2}
      onComplete={onComplete}
      goals={config.targets.map((t, i) => ({ id: `a${i}`, label: `Make a shape with area ${t.area}${t.perimeter ? ` and perimeter ${t.perimeter}` : ""}` }))}
    >
      {(mark) => <AreaLab targets={config.targets} mark={mark} />}
    </SimShell>
  );
}

function perimeterOf(tiles: Set<string>) {
  let p = 0;
  for (const k of tiles) {
    const [r, c] = k.split(",").map(Number) as [number, number];
    for (const [dr, dc] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      if (!tiles.has(`${r + dr},${c + dc}`)) p++;
    }
  }
  return p;
}

function AreaLab({ targets, mark }: { targets: { area: number; perimeter?: number }[]; mark: (id: string) => void }) {
  const [tiles, setTiles] = useState<Set<string>>(new Set());
  const [boom, setBoom] = useState(0);
  const area = tiles.size;
  const perimeter = perimeterOf(tiles);
  useEffect(() => {
    targets.forEach((t, i) => {
      if (t.area === area && (t.perimeter === undefined || t.perimeter === perimeter)) {
        mark(`a${i}`);
        setBoom((b) => b + 1);
      }
    });
  }, [area, perimeter, targets, mark]);
  const toggle = (r: number, c: number) =>
    setTiles((s) => {
      const n = new Set(s);
      const k = `${r},${c}`;
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  return (
    <>
      <Scene camera={{ position: [0, 8, 6], fov: 45 }} target={[0, 0, 0.4]} bg="#FFF4E6">
        <AreaWorld tiles={tiles} onToggle={toggle} />
        <Burst trigger={boom} position={[0, 1.4, 0]} />
      </Scene>
      <InfoBar>
        <p className="mr-auto text-sm sm:text-base">
          <span className="font-bold text-[#EA580C]">Area = {area} square units</span>
          <span className="mx-2 text-[#A8A29E]">|</span>
          <span className="font-bold text-[#15803D]">Perimeter = {perimeter} units</span>
        </p>
        <SpeakButton text={`Area is ${area} square units. Perimeter is ${perimeter} units.`} className="bg-[#FFEDD5]" />
        <Chip onClick={() => setTiles(new Set())}>
          <Eraser className="size-4" /> Clear
        </Chip>
        <span className="w-full text-xs text-[#78716C]">Tap squares to lay tiles. Area counts the tiles inside; perimeter counts the fence pieces all the way round.</span>
      </InfoBar>
    </>
  );
}

function AreaWorld({ tiles, onToggle }: { tiles: Set<string>; onToggle: (r: number, c: number) => void }) {
  const off = (i: number) => (i - (AG - 1) / 2) * AT;
  const fences: { x: number; z: number; rot: number }[] = [];
  for (const k of tiles) {
    const [r, c] = k.split(",").map(Number) as [number, number];
    if (!tiles.has(`${r - 1},${c}`)) fences.push({ x: off(c), z: off(r) - AT / 2, rot: 0 });
    if (!tiles.has(`${r + 1},${c}`)) fences.push({ x: off(c), z: off(r) + AT / 2, rot: 0 });
    if (!tiles.has(`${r},${c - 1}`)) fences.push({ x: off(c) - AT / 2, z: off(r), rot: Math.PI / 2 });
    if (!tiles.has(`${r},${c + 1}`)) fences.push({ x: off(c) + AT / 2, z: off(r), rot: Math.PI / 2 });
  }
  return (
    <group>
      <Floor color="#BBF7D0" />
      {Array.from({ length: AG }, (_, r) =>
        Array.from({ length: AG }, (_, c) => {
          const on = tiles.has(`${r},${c}`);
          return (
            <mesh
              key={`${r},${c}`}
              position={[off(c), on ? 0.12 : 0.03, off(r)]}
              onClick={(e) => {
                e.stopPropagation();
                onToggle(r, c);
              }}
              receiveShadow
              castShadow={on}
            >
              <boxGeometry args={[AT * 0.94, on ? 0.24 : 0.06, AT * 0.94]} />
              <meshStandardMaterial color={on ? C.orange : (r + c) % 2 ? "#FFFFFF" : "#F5F5F4"} />
            </mesh>
          );
        }),
      )}
      {fences.map((f, i) => (
        <group key={i} position={[f.x, 0, f.z]} rotation={[0, f.rot, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[AT, 0.08, 0.06]} />
            <meshStandardMaterial color={C.greenDeep} />
          </mesh>
          <mesh position={[-AT / 2 + 0.04, 0.25, 0]}>
            <boxGeometry args={[0.07, 0.5, 0.07]} />
            <meshStandardMaterial color={C.wood} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
