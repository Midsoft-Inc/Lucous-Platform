"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Beaker, Minus, Plus, Store, Triangle as TriangleIcon } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, speak, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { Rod, ValueSlider } from "./games-c";
import { Model } from "./models";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, damp, Label, Scene, Tree } from "./three-kit";

type V3 = [number, number, number];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Floor({ color = "#FED7AA" }: { color?: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[40, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

function CheckButton({ onClick, disabled, children = "Check" }: { onClick: () => void; disabled?: boolean; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#F97316] px-6 text-base font-bold text-white shadow-[0_5px_0_#9A3412] transition active:translate-y-0.5 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Ratio mixer: pour cups of mango and mint into a jar.
// ═════════════════════════════════════════════════════════════════════
export function RatioMixer({ meta, config, onComplete }: { meta: ActivityMeta; config: Extract<SimConfig, { engine: "ratio" }> } & ActivityProps) {
  return (
    <SimShell meta={meta} icon={Beaker} onComplete={onComplete} goals={config.tasks.map((t, i) => ({ id: `r${i}`, label: t.label }))}>
      {(mark) => <RatioLab tasks={config.tasks} mark={mark} />}
    </SimShell>
  );
}

function RatioLab({ tasks, mark }: { tasks: { a: number; b: number; label: string }[]; mark: (id: string) => void }) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    tasks.forEach((t, i) => {
      if (t.a === a && t.b === b) {
        mark(`r${i}`);
        setBoom((x) => x + 1);
        speak(`${a} to ${b}`);
      }
    });
  }, [a, b, tasks, mark]);
  const g = gcd(a, b) || 1;
  const total = a + b;
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 9.5], fov: 45 }} target={[0, 2, 0]} bg="#FFF4E6">
        <JarWorld a={a} b={b} />
        <Burst trigger={boom} position={[0, 2.6, 0]} colors={[C.amber, C.green, C.orange]} />
      </Scene>
      <InfoBar>
        <div className="flex items-center gap-1.5 rounded-xl bg-[#FFF7ED] px-2 py-1 ring-1 ring-[#FED7AA]">
          <span className="size-3 rounded-full bg-[#F59E0B]" />
          <span className="px-1 text-xs font-bold">Mango</span>
          <button type="button" aria-label="Less mango" onClick={() => setA((v) => Math.max(0, v - 1))} className="flex size-8 items-center justify-center rounded-lg bg-white shadow-sm"><Minus className="size-4" /></button>
          <span className="w-6 text-center text-lg font-bold tabular-nums">{a}</span>
          <button type="button" aria-label="More mango" onClick={() => setA((v) => Math.min(12, v + 1))} className="flex size-8 items-center justify-center rounded-lg bg-white shadow-sm"><Plus className="size-4" /></button>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl bg-[#F0FDF4] px-2 py-1 ring-1 ring-[#BBF7D0]">
          <span className="size-3 rounded-full bg-[#22C55E]" />
          <span className="px-1 text-xs font-bold">Mint</span>
          <button type="button" aria-label="Less mint" onClick={() => setB((v) => Math.max(0, v - 1))} className="flex size-8 items-center justify-center rounded-lg bg-white shadow-sm"><Minus className="size-4" /></button>
          <span className="w-6 text-center text-lg font-bold tabular-nums">{b}</span>
          <button type="button" aria-label="More mint" onClick={() => setB((v) => Math.min(12, v + 1))} className="flex size-8 items-center justify-center rounded-lg bg-white shadow-sm"><Plus className="size-4" /></button>
        </div>
        <p className="w-full text-sm sm:text-base">
          <span className="text-xl font-bold text-[#EA580C]">
            {a} : {b}
          </span>
          {g > 1 && total > 0 && (
            <span className="ml-2 text-[#15803D]">
              = {a / g} : {b / g} in simplest form
            </span>
          )}
          {total > 0 && (
            <span className="ml-2 text-[#57534E]">
              · mango is {a}/{total} of the jar ({Math.round((a / total) * 100)}%)
            </span>
          )}
        </p>
      </InfoBar>
    </>
  );
}

function JarWorld({ a, b }: { a: number; b: number }) {
  const mango = useRef<THREE.Mesh>(null);
  const mint = useRef<THREE.Mesh>(null);
  const cup = 0.17;
  useFrame((_, dt) => {
    const ha = Math.max(0.001, a * cup);
    const hb = Math.max(0.001, b * cup);
    if (mango.current) {
      mango.current.scale.y = damp(mango.current.scale.y, ha, 6, dt);
      mango.current.position.y = 0.2 + mango.current.scale.y / 2;
    }
    if (mint.current && mango.current) {
      mint.current.scale.y = damp(mint.current.scale.y, hb, 6, dt);
      mint.current.position.y = 0.2 + mango.current.scale.y + mint.current.scale.y / 2;
    }
  });
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[1.6, 1.6, 0.2, 40]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <mesh ref={mango} position={[0, 0.2, 0]} scale={[1, 0.001, 1]}>
        <cylinderGeometry args={[1.05, 1.05, 1, 40]} />
        <meshStandardMaterial color={C.amber} />
      </mesh>
      <mesh ref={mint} position={[0, 0.2, 0]} scale={[1, 0.001, 1]}>
        <cylinderGeometry args={[1.05, 1.05, 1, 40]} />
        <meshStandardMaterial color={C.green} />
      </mesh>
      <mesh position={[0, 0.2 + 2.2, 0]}>
        <cylinderGeometry args={[1.12, 1.12, 4.4, 40, 1, true]} />
        <meshStandardMaterial color="#FFFFFF" transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {Array.from({ length: 25 }, (_, i) => (
        <mesh key={i} position={[0, 0.2 + (i + 1) * cup, 1.13]}>
          <boxGeometry args={[i % 4 === 3 ? 0.5 : 0.25, 0.015, 0.01]} />
          <meshBasicMaterial color={C.ink} />
        </mesh>
      ))}
      <Tree position={[-4.5, 0, -3]} scale={1.3} />
      <Tree position={[4.5, 0, -3]} scale={1.4} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Triangle builder: three sides make (or fail to make) a triangle.
// ═════════════════════════════════════════════════════════════════════
type Sides = [number, number, number];
const isTriangle = ([a, b, c]: Sides) => a + b > c && b + c > a && a + c > b;
function classify(s: Sides) {
  const [x, y, z] = [...s].sort((p, q) => p - q) as Sides;
  const bySides = s[0] === s[1] && s[1] === s[2] ? "equilateral" : s[0] === s[1] || s[1] === s[2] || s[0] === s[2] ? "isosceles" : "scalene";
  const byAngles = x * x + y * y === z * z ? "right-angled" : x * x + y * y < z * z ? "obtuse-angled" : "acute-angled";
  return { bySides, byAngles };
}
/** Angles opposite sides a, b, c in degrees. */
function angles([a, b, c]: Sides) {
  const deg = (x: number) => (Math.acos(Math.max(-1, Math.min(1, x))) * 180) / Math.PI;
  return [deg((b * b + c * c - a * a) / (2 * b * c)), deg((a * a + c * c - b * b) / (2 * a * c)), deg((a * a + b * b - c * c) / (2 * a * b))];
}

type TriConfig = Extract<GameConfig, { engine: "triangle" }> | Extract<SimConfig, { engine: "triangle" }>;
export function TriangleLab({ meta, config, onScore, onComplete }: { meta: ActivityMeta; config: TriConfig } & ActivityProps) {
  if (config.mode === "game") {
    return (
      <Game3DShell meta={meta} icon={TriangleIcon} onScore={onScore}>
        {(api) => <TriangleChallenge api={api} />}
      </Game3DShell>
    );
  }
  return (
    <SimShell
      meta={meta}
      icon={TriangleIcon}
      onComplete={onComplete}
      goals={[
        { id: "eq", label: "Build an equilateral triangle" },
        { id: "iso", label: "Build an isosceles triangle that is not equilateral" },
        { id: "right", label: "Build a right-angled triangle" },
        { id: "obtuse", label: "Build an obtuse-angled triangle" },
        { id: "bad", label: "Try three sides that cannot make a triangle" },
      ]}
    >
      {(mark) => <TriangleExplore mark={mark} />}
    </SimShell>
  );
}

function TriangleControls({ s, set, disabled }: { s: Sides; set: (s: Sides) => void; disabled?: boolean }) {
  return (
    <>
      {(["a", "b", "c"] as const).map((n, i) => (
        <ValueSlider key={n} label={`Side ${n}`} value={s[i]!} min={1} max={15} onChange={(v) => set(s.map((x, k) => (k === i ? v : x)) as Sides)} format={(v) => `${v} cm`} disabled={disabled} />
      ))}
    </>
  );
}

function TriangleSummary({ s }: { s: Sides }) {
  if (!isTriangle(s)) {
    const [x, y, z] = [...s].sort((p, q) => p - q) as Sides;
    return (
      <p className="text-sm font-semibold text-[#B91C1C]">
        Not a triangle: {x} + {y} = {x + y}, which is not more than {z}. Two sides must always add up to more than the third.
      </p>
    );
  }
  const { bySides, byAngles } = classify(s);
  const ang = angles(s);
  return (
    <p className="text-sm sm:text-base">
      <span className="font-bold capitalize text-[#EA580C]">
        {bySides}, {byAngles}
      </span>
      <span className="ml-2 text-[#57534E]">
        Angles {ang.map((a) => `${Math.round(a)}°`).join(" + ")} = 180° · Perimeter {s[0] + s[1] + s[2]} cm
      </span>
    </p>
  );
}

function TriangleExplore({ mark }: { mark: (id: string) => void }) {
  const [s, setS] = useState<Sides>([6, 6, 6]);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    if (!isTriangle(s)) {
      mark("bad");
      return;
    }
    const { bySides, byAngles } = classify(s);
    const before = boom;
    if (bySides === "equilateral") mark("eq");
    if (bySides === "isosceles") mark("iso");
    if (byAngles === "right-angled") mark("right");
    if (byAngles === "obtuse-angled") mark("obtuse");
    if (byAngles === "right-angled" || bySides === "equilateral") setBoom(before + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 11.5], fov: 45 }} target={[0, 2.6, 0]} bg="#FFF4E6">
        <TriangleWorld s={s} />
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <TriangleControls s={s} set={setS} />
        <TriangleSummary s={s} />
      </InfoBar>
    </>
  );
}

type TriRound = { prompt: string; ok: (s: Sides) => boolean; hint: string };
function makeTriRounds(): TriRound[] {
  const sum = (s: Sides) => s[0] + s[1] + s[2];
  const has = (s: Sides, v: number) => s.includes(v);
  const make: (() => TriRound)[] = [
    () => {
      const k = rnd(3, 12);
      return { prompt: `Build an equilateral triangle with perimeter ${3 * k} cm`, ok: (s) => s[0] === k && s[1] === k && s[2] === k, hint: `Each side is ${3 * k} ÷ 3 = ${k} cm` };
    },
    () => {
      const leg = rnd(5, 12);
      const base = rnd(2, Math.min(15, 2 * leg - 1));
      const ok = (s: Sides) => isTriangle(s) && sum(s) === 2 * leg + base && has(s, base) && [...s].filter((v) => v === leg).length >= 2;
      return { prompt: `Build an isosceles triangle with base ${base} cm and perimeter ${2 * leg + base} cm`, ok, hint: `The two equal sides are (${2 * leg + base} − ${base}) ÷ 2 = ${leg} cm` };
    },
    () => {
      const [p, q, r] = pickOne<Sides>([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]);
      return { prompt: `Build a right-angled triangle whose two shorter sides are ${p} cm and ${q} cm`, ok: (s) => [...s].sort((x, y) => x - y).join() === [p, q, r].join(), hint: `The longest side is √(${p}² + ${q}²) = ${r} cm` };
    },
    () => {
      const P = rnd(12, 30);
      return {
        prompt: `Build a scalene triangle with perimeter ${P} cm`,
        ok: (s) => isTriangle(s) && sum(s) === P && new Set(s).size === 3,
        hint: `All three sides must be different, add up to ${P}, and any two must add up to more than the third`,
      };
    },
    () => {
      const [p, q] = pickOne<[number, number]>([[4, 5], [5, 6], [3, 5], [6, 7]]);
      return {
        prompt: `Build an obtuse-angled triangle with sides ${p} cm and ${q} cm`,
        ok: (s) => isTriangle(s) && has(s, p) && has(s, q) && classify(s).byAngles === "obtuse-angled",
        hint: `The third side must be longer than √(${p}² + ${q}²) ≈ ${Math.sqrt(p * p + q * q).toFixed(1)} but shorter than ${p + q}`,
      };
    },
  ];
  return Array.from({ length: 10 }, (_, i) => make[i % make.length]!());
}

function TriangleChallenge({ api }: { api: GameApi }) {
  const [rounds] = useState(makeTriRounds);
  const r = rounds[Math.min(api.round, 9)]!;
  const [s, setS] = useState<Sides>([5, 5, 5]);
  const [checked, setChecked] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setS([5, 5, 5]);
    setChecked(false);
  }, [api.round]);
  const check = () => {
    if (checked || api.locked) return;
    setChecked(true);
    const ok = r.ok(s);
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.hint);
  };
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 11.5], fov: 45 }} target={[0, 2.6, 0]} bg="#FFF4E6" overlay={<PromptCard text={r.prompt} />}>
        <TriangleWorld s={s} />
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <div className="mt-3 flex flex-col gap-2">
        <TriangleControls s={s} set={(v) => !checked && setS(v)} disabled={checked} />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-[#FED7AA]">
            <TriangleSummary s={s} />
          </div>
          <CheckButton onClick={check} disabled={checked} />
        </div>
      </div>
    </>
  );
}

function TriangleWorld({ s }: { s: Sides }) {
  const [a, b, c] = s;
  const valid = isTriangle(s);
  const scale = 6 / Math.max(a, b, c, 6);
  // A at origin, B along +x (side c), C from the law of cosines.
  const cx = (b * b + c * c - a * a) / (2 * c);
  const cy = Math.sqrt(Math.max(0, b * b - cx * cx));
  const off = -(c * scale) / 2;
  const A: V3 = [off, 0.6, 0];
  const B: V3 = [off + c * scale, 0.6, 0];
  const Cp: V3 = valid ? [off + cx * scale, 0.6 + cy * scale, 0] : [off + Math.min(b, c) * scale * 0.4, 0.6 + 1.2, 0];
  const ang = valid ? angles(s) : [0, 0, 0];
  const color = valid ? C.orange : C.red;
  const mid = (p: V3, q: V3): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.3];
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.3, -0.4]} receiveShadow>
        <boxGeometry args={[9, 0.6, 0.4]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      {valid ? (
        <>
          <Rod a={A} b={B} color={color} r={0.08} />
          <Rod a={B} b={Cp} color={color} r={0.08} />
          <Rod a={A} b={Cp} color={color} r={0.08} />
          {valid && (
            <mesh position={[0, 0, -0.02]}>
              <shapeGeometry args={[new THREE.Shape([new THREE.Vector2(A[0], A[1]), new THREE.Vector2(B[0], B[1]), new THREE.Vector2(Cp[0], Cp[1])])]} />
              <meshStandardMaterial color={C.peach} transparent opacity={0.7} side={THREE.DoubleSide} />
            </mesh>
          )}
        </>
      ) : (
        <>
          {/* Sticks that cannot meet */}
          <Rod a={A} b={B} color={color} r={0.08} />
          <Rod a={A} b={[A[0] + Math.cos(1.1) * b * scale, A[1] + Math.sin(1.1) * b * scale, 0]} color={color} r={0.08} />
          <Rod a={B} b={[B[0] - Math.cos(1.1) * a * scale, B[1] + Math.sin(1.1) * a * scale, 0]} color={color} r={0.08} />
        </>
      )}
      {[A, B, Cp].map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.16, 16, 12]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      ))}
      <Label text={`c = ${c}`} width={1.1} height={0.42} position={[(A[0] + B[0]) / 2, 0.15, 0.4]} bg="#FFFFFF" />
      {valid && <Label text={`b = ${b}`} width={1.1} height={0.42} position={mid(A, Cp)} bg="#FFFFFF" />}
      {valid && <Label text={`a = ${a}`} width={1.1} height={0.42} position={mid(B, Cp)} bg="#FFFFFF" />}
      {valid && (
        <>
          <Label text={`${Math.round(ang[1]!)}°`} width={0.8} height={0.38} position={[A[0] + 0.55, A[1] + 0.3, 0.3]} bg={C.green} fg="#FFFFFF" />
          <Label text={`${Math.round(ang[0]!)}°`} width={0.8} height={0.38} position={[B[0] - 0.55, B[1] + 0.3, 0.3]} bg={C.green} fg="#FFFFFF" />
          <Label text={`${Math.round(ang[2]!)}°`} width={0.8} height={0.38} position={[Cp[0], Cp[1] + 0.45, 0.3]} bg={C.green} fg="#FFFFFF" />
        </>
      )}
      <Tree position={[-5.5, 0, -3]} scale={1.3} />
      <Tree position={[5.5, 0, -3]} scale={1.4} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Shop stall: profit, loss, percentage and discount.
// ═════════════════════════════════════════════════════════════════════
type ShopConfig = Extract<GameConfig, { engine: "shop" }> | Extract<SimConfig, { engine: "shop" }>;
export function ShopStall({ meta, config, onScore, onComplete }: { meta: ActivityMeta; config: ShopConfig } & ActivityProps) {
  if (config.mode === "game") {
    return (
      <Game3DShell meta={meta} icon={Store} onScore={onScore}>
        {(api) => <ShopChallenge api={api} />}
      </Game3DShell>
    );
  }
  return (
    <SimShell
      meta={meta}
      icon={Store}
      onComplete={onComplete}
      goals={[
        { id: "p20", label: "Sell at exactly 20% profit" },
        { id: "loss", label: "Sell at a loss" },
        { id: "even", label: "Sell at no profit, no loss" },
        { id: "p50", label: "Sell at 50% profit or more" },
      ]}
    >
      {(mark) => <ShopExplore mark={mark} />}
    </SimShell>
  );
}

function ShopSummary({ cp, sp }: { cp: number; sp: number }) {
  const diff = sp - cp;
  const pct = cp ? (Math.abs(diff) / cp) * 100 : 0;
  const pctText = Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
  return (
    <p className={cn("text-sm font-bold sm:text-base", diff > 0 ? "text-[#15803D]" : diff < 0 ? "text-[#B91C1C]" : "text-[#57534E]")}>
      {diff > 0 ? `Profit ${inr(diff)} (${pctText})` : diff < 0 ? `Loss ${inr(-diff)} (${pctText})` : "No profit, no loss"}
    </p>
  );
}

function ShopExplore({ mark }: { mark: (id: string) => void }) {
  const [cp, setCp] = useState(400);
  const [sp, setSp] = useState(450);
  useEffect(() => {
    const diff = sp - cp;
    if (diff * 5 === cp) mark("p20");
    if (diff < 0) mark("loss");
    if (diff === 0) mark("even");
    if (diff * 2 >= cp) mark("p50");
  }, [cp, sp, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 9], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF4E6">
        <StallWorld price={sp} profit={sp - cp} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Cost price" value={cp} min={100} max={1000} step={10} onChange={setCp} format={inr} />
        <ValueSlider label="Selling price" value={sp} min={0} max={2000} step={10} onChange={setSp} format={inr} />
        <ShopSummary cp={cp} sp={sp} />
      </InfoBar>
    </>
  );
}

type ShopRound = { prompt: string; edit: "sp" | "cp"; cp: number; sp: number; cpLabel: string; hint: string };
function makeShopRounds(): ShopRound[] {
  const make: (() => ShopRound)[] = [
    () => {
      const cp = pickOne([200, 240, 400, 500, 600, 800]);
      const p = pickOne([10, 20, 25, 50]);
      const sp = cp + (cp * p) / 100;
      return { prompt: `You bought a toy for ${inr(cp)}. Set a price to make ${p}% profit.`, edit: "sp", cp, sp, cpLabel: "Cost price", hint: `${p}% of ${inr(cp)} is ${inr(sp - cp)}, so sell at ${inr(sp)}` };
    },
    () => {
      const cp = pickOne([200, 300, 400, 500, 800]);
      const l = pickOne([10, 20, 25]);
      const sp = cp - (cp * l) / 100;
      return { prompt: `Old stock bought for ${inr(cp)} must go. Set a price for a ${l}% loss.`, edit: "sp", cp, sp, cpLabel: "Cost price", hint: `${l}% of ${inr(cp)} is ${inr(cp - sp)}, so sell at ${inr(sp)}` };
    },
    () => {
      const mp = pickOne([400, 500, 800, 1000, 1200]);
      const d = pickOne([10, 15, 20, 25]);
      const sp = mp - (mp * d) / 100;
      return { prompt: `Festival sale! Marked price ${inr(mp)}, ${d}% off. Set the sale price.`, edit: "sp", cp: mp, sp, cpLabel: "Marked price", hint: `${d}% of ${inr(mp)} is ${inr(mp - sp)}, so the sale price is ${inr(sp)}` };
    },
    () => {
      const cp = pickOne([200, 400, 500, 600, 1000]);
      const p = pickOne([10, 20, 25]);
      const sp = cp + (cp * p) / 100;
      return { prompt: `A bag sold for ${inr(sp)} gave ${p}% profit. Set the price it was bought for.`, edit: "cp", cp, sp, cpLabel: "Cost price", hint: `Cost × ${100 + p}% = ${inr(sp)}, so cost = ${inr(cp)}` };
    },
  ];
  return Array.from({ length: 10 }, (_, i) => make[i % make.length]!());
}

function ShopChallenge({ api }: { api: GameApi }) {
  const [rounds] = useState(makeShopRounds);
  const r = rounds[Math.min(api.round, 9)]!;
  const [v, setV] = useState(0);
  const [checked, setChecked] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setV(r.edit === "sp" ? r.cp : r.sp);
    setChecked(false);
  }, [r]);
  const cp = r.edit === "cp" ? v : r.cp;
  const sp = r.edit === "sp" ? v : r.sp;
  const target = r.edit === "sp" ? r.sp : r.cp;
  const check = () => {
    if (checked || api.locked) return;
    setChecked(true);
    const ok = v === target;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.hint);
  };
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 9], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF4E6" overlay={<PromptCard text={r.prompt} />}>
        <StallWorld price={sp} profit={r.cpLabel === "Marked price" ? 0 : sp - cp} />
        <Burst trigger={boom} position={[0, 2.6, 1]} colors={[C.yellow, C.amber, C.green]} />
      </Scene>
      <div className="mt-3 flex flex-col gap-2">
        <ValueSlider label={r.edit === "sp" ? "Selling price" : "Cost price"} value={v} min={0} max={2000} step={5} onChange={(x) => !checked && setV(x)} format={inr} disabled={checked} />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="rounded-xl bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-[#FED7AA]">
            {r.cpLabel}: <strong>{inr(cp)}</strong> · Selling: <strong>{inr(sp)}</strong>
          </span>
          {r.cpLabel !== "Marked price" && <ShopSummary cp={cp} sp={sp} />}
          <CheckButton onClick={check} disabled={checked} />
        </div>
      </div>
    </>
  );
}

function StallWorld({ price, profit }: { price: number; profit: number }) {
  const coins = Math.min(30, Math.round(Math.abs(profit) / 20));
  const tag = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (tag.current) tag.current.rotation.z = Math.sin(clock.elapsedTime * 1.5) * 0.05;
  });
  const coinMeshes = useMemo(
    () =>
      Array.from({ length: coins }, (_, i) => (
        <mesh key={i} position={[2.4 + (i % 3) * 0.45, 0.06 + Math.floor(i / 3) * 0.12, 1.2]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.1, 20]} />
          <meshStandardMaterial color={profit >= 0 ? C.yellow : C.red} metalness={0.4} roughness={0.3} />
        </mesh>
      )),
    [coins, profit],
  );
  return (
    <group>
      <Floor color="#FDE68A" />
      <group scale={2.2} position={[-0.6, 0, -0.6]}>
        <Model name="shop" />
      </group>
      <group ref={tag} position={[0.2, 2.9, 1]}>
        <Label text={inr(price)} width={1.8} height={0.75} bg="#FFFFFF" border={C.orange} />
      </group>
      {coinMeshes}
      <Tree position={[-5, 0, -3]} scale={1.3} />
      <Tree position={[5, 0, -3.5]} scale={1.4} color="#16A34A" />
    </group>
  );
}

