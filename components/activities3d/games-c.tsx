"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Minus, Plus, Puzzle } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, shuffled, type GameConfig } from "@/lib/activities3d/types";
import type { ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { ControlButton, Game3DShell, PromptCard, type GameApi } from "./shell";
import { BRIGHT, Burst, C, Cloud, damp, Label, Scene, TextBlock, Tree, useKeys } from "./three-kit";

type Props<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type V3 = [number, number, number];

function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** A thick line between two points (cylinders read better than 1px lines). */
export function Rod({ a, b, color, r = 0.05 }: { a: V3; b: V3; color: string; r?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    return {
      pos: new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
      len: Math.max(0.0001, dir.length()),
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 10]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
  );
}

/** Labelled slider with − / + buttons, used by the puzzle engines. */
export function ValueSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(v),
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  disabled?: boolean;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  return (
    // Phones: label and value on the first line, a full-width slider with − and + on the second.
    <div className={cn("flex w-full flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl bg-white/95 px-3 py-2 shadow-sm ring-1 ring-[#FED7AA] sm:flex-nowrap", disabled && "opacity-60")}>
      <span className="order-1 min-w-0 flex-1 text-xs font-bold text-[#57534E] sm:w-28 sm:flex-none sm:shrink-0 sm:text-sm">{label}</span>
      <span className="order-2 shrink-0 text-right text-sm font-bold tabular-nums text-[#1C1917] sm:order-5 sm:w-20 sm:text-base">{format(value)}</span>
      <span aria-hidden className="order-3 h-0 basis-full sm:hidden" />
      <button
        type="button"
        disabled={disabled}
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(clamp(value - step))}
        className="order-4 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF7ED] text-[#1C1917] sm:order-2 sm:size-8"
      >
        <Minus className="size-4" />
      </button>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        aria-label={label}
        className="order-5 h-8 min-w-0 flex-1 accent-[#EA580C] sm:order-3 sm:h-auto"
      />
      <button
        type="button"
        disabled={disabled}
        aria-label={`Increase ${label}`}
        onClick={() => onChange(clamp(value + step))}
        className="order-6 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF7ED] text-[#1C1917] sm:order-4 sm:size-8"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/** Controls strip under a scene. */
function Controls({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-col gap-2">{children}</div>;
}

function CheckButton({ onClick, disabled, children = "Check" }: { onClick: () => void; disabled?: boolean; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#F97316] px-6 text-base font-bold text-white shadow-[0_5px_0_#9A3412] transition active:translate-y-0.5 active:shadow-[0_3px_0_#9A3412] disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Floor({ color = "#FED7AA" }: { color?: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[40, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Magic square: place tiles so every line makes the magic sum.
// ═════════════════════════════════════════════════════════════════════
const LO_SHU = [2, 7, 6, 9, 5, 1, 4, 3, 8];
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
type MagicPuzzle = { values: number[]; locked: boolean[]; sum: number };

function makeMagic(level: 1 | 2): MagicPuzzle {
  // Rotations and reflections of the Lo Shu square, then scale and shift.
  let g = [...LO_SHU];
  const rot = (x: number[]) => [x[6]!, x[3]!, x[0]!, x[7]!, x[4]!, x[1]!, x[8]!, x[5]!, x[2]!];
  for (let i = rnd(0, 3); i > 0; i--) g = rot(g);
  if (Math.random() < 0.5) g = [g[2]!, g[1]!, g[0]!, g[5]!, g[4]!, g[3]!, g[8]!, g[7]!, g[6]!];
  const a = level === 1 ? pickOne([1, 1, 2]) : pickOne([2, 3, 5]);
  const b = level === 1 ? rnd(0, 4) : rnd(3, 15);
  const values = g.map((v) => a * v + b);
  const blanks = new Set(shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, level === 1 ? 4 : 5));
  return { values, locked: values.map((_, i) => !blanks.has(i)), sum: a * 15 + 3 * b };
}

export function MagicSquare({ meta, config, onScore }: Props<"magic">) {
  return (
    <Game3DShell meta={meta} icon={Puzzle} onScore={onScore}>
      {(api) => <MagicPlay api={api} level={config.level} />}
    </Game3DShell>
  );
}

function MagicPlay({ api, level }: { api: GameApi; level: 1 | 2 }) {
  const [puzzles] = useState(() => Array.from({ length: 10 }, () => makeMagic(level)));
  const pz = puzzles[Math.min(api.round, 9)]!;
  const [cells, setCells] = useState<(number | null)[]>([]);
  const [tray, setTray] = useState<{ id: number; v: number; used: boolean }[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [cellFrom, setCellFrom] = useState<Record<number, number>>({});
  const [boom, setBoom] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    setCells(pz.values.map((v, i) => (pz.locked[i] ? v : null)));
    setTray(shuffled(pz.values.filter((_, i) => !pz.locked[i])).map((v, id) => ({ id, v, used: false })));
    setPicked(null);
    setCellFrom({});
    done.current = false;
  }, [pz]);

  const place = (cell: number) => {
    if (api.locked || done.current || pz.locked[cell]) return;
    if (cells[cell] !== null) {
      // Return a placed tile to the tray.
      const id = cellFrom[cell]!;
      setTray((t) => t.map((x) => (x.id === id ? { ...x, used: false } : x)));
      setCells((c) => c.map((v, i) => (i === cell ? null : v)));
      setCellFrom((m) => {
        const n = { ...m };
        delete n[cell];
        return n;
      });
      return;
    }
    if (picked === null) return;
    const tile = tray.find((x) => x.id === picked)!;
    const next = cells.map((v, i) => (i === cell ? tile.v : v));
    setCells(next);
    setTray((t) => t.map((x) => (x.id === picked ? { ...x, used: true } : x)));
    setCellFrom((m) => ({ ...m, [cell]: picked }));
    setPicked(null);
    if (next.every((v) => v !== null)) {
      done.current = true;
      const ok = LINES.every((l) => l.reduce((s, i) => s + (next[i] ?? 0), 0) === pz.sum);
      if (ok) setBoom((b) => b + 1);
      api.answer(ok, `Not every line adds up to ${pz.sum}. Try the next one!`);
    }
  };

  const lineSum = (l: number[]) => (l.every((i) => cells[i] !== null) ? l.reduce((s, i) => s + (cells[i] ?? 0), 0) : null);
  const T = 1.5;
  const pos = (i: number): V3 => [((i % 3) - 1) * T, 3.4 - Math.floor(i / 3) * T, 0];

  return (
    <Scene camera={{ position: [0, 1.6, 12.5], fov: 46 }} target={[0, 1, 0]} bg="#FFF4E6" overlay={<PromptCard text={`Make every row, column and diagonal add up to ${pz.sum}`} />}>
      <mesh position={[0, 1.6, -0.35]} receiveShadow>
        <boxGeometry args={[6.2, 5.8, 0.3]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      {cells.map((v, i) => (
        <group
          key={i}
          position={pos(i)}
          onClick={(e) => {
            e.stopPropagation();
            place(i);
          }}
        >
          {v === null ? (
            <mesh>
              <boxGeometry args={[1.3, 1.3, 0.08]} />
              <meshStandardMaterial color={picked !== null ? "#FDE68A" : "#FFF7ED"} transparent opacity={0.9} />
            </mesh>
          ) : (
            <TextBlock text={String(v)} size={[1.3, 1.3, 0.35]} color={pz.locked[i] ? C.cream : C.orange} fg={pz.locked[i] ? C.ink : "#FFFFFF"} />
          )}
        </group>
      ))}
      {/* Line totals: rows on the right, columns below, diagonals at corners */}
      {LINES.map((l, k) => {
        const s = lineSum(l);
        const ok = s === pz.sum;
        const p: V3 = k < 3 ? [2.55, pos(l[0]!)[1], 0] : k < 6 ? [pos(l[0]!)[0], -0.55, 0.3] : k === 6 ? [2.55, -0.55, 0.3] : [-2.55, -0.55, 0.3];
        return <Label key={k} text={s === null ? "?" : String(s)} width={0.8} height={0.5} position={p} bg={ok ? C.green : s === null ? "#FFFFFF" : C.red} fg={ok || s !== null ? "#FFFFFF" : C.ink} />;
      })}
      {/* Tray */}
      {tray.map((t, i) => {
        const x = (i - (tray.length - 1) / 2) * 1.35;
        return (
          <group
            key={t.id}
            position={[x, picked === t.id ? -1.6 : -1.9, 1.4]}
            visible={!t.used}
            onClick={(e) => {
              e.stopPropagation();
              if (!t.used && !api.locked) setPicked(picked === t.id ? null : t.id);
            }}
          >
            <TextBlock text={String(t.v)} size={[1.1, 1.1, 0.6]} color={picked === t.id ? C.green : BRIGHT[i % BRIGHT.length]!} />
          </group>
        );
      })}
      <Burst trigger={boom} position={[0, 1.9, 0.6]} />
    </Scene>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Angle launcher: set the cannon angle on a protractor and fire.
// ═════════════════════════════════════════════════════════════════════
type AngleRound = { prompt: string; target: number };
function makeAngleRounds(): AngleRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = i % 5;
    if (kind === 0) {
      const t = 5 * rnd(2, 34);
      return { prompt: `Launch at exactly ${t}°`, target: t };
    }
    if (kind === 1) {
      const a = 5 * rnd(2, 16);
      return { prompt: `Launch at the complement of ${a}°`, target: 90 - a };
    }
    if (kind === 2) {
      const a = 5 * rnd(4, 32);
      return { prompt: `Launch at the supplement of ${a}°`, target: 180 - a };
    }
    if (kind === 3) {
      const a = 5 * rnd(3, 30);
      return { prompt: `Two lines cross. One angle is ${a}°. Launch at the angle vertically opposite it.`, target: a };
    }
    const pair = pickOne<[string, number]>([["a right angle", 90], ["a straight angle", 180], ["half a right angle", 45], ["one third of a straight angle", 60]]);
    return { prompt: `Launch at ${pair[0]}`, target: pair[1] };
  });
}

export function AngleLauncher({ meta, onScore }: Props<"angles">) {
  return (
    <Game3DShell meta={meta} icon={Puzzle} onScore={onScore}>
      {(api) => <AnglePlay api={api} />}
    </Game3DShell>
  );
}

function AnglePlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeAngleRounds);
  const r = rounds[Math.min(api.round, 9)]!;
  const [angle, setAngle] = useState(30);
  const [shot, setShot] = useState<{ round: number; angle: number } | null>(null);
  const set = (v: number) => !shot && setAngle(Math.max(0, Math.min(180, v)));
  useKeys((k) => {
    if (k === "left") set(angle + 1);
    if (k === "right") set(angle - 1);
  });
  useEffect(() => setShot(null), [api.round]);
  const fire = () => {
    if (shot || api.locked) return;
    setShot({ round: api.round, angle });
  };
  const answerRef = useLatest(api.answer);
  const onLanded = () => {
    const ok = Math.abs(angle - r.target) <= 2;
    answerRef.current(ok, `The target was ${r.target}°`);
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.4, 10.5], fov: 46 }} target={[0, 2.1, 0]} bg="#E0F2FE" overlay={<PromptCard text={r.prompt} />}>
        <AngleWorld angle={angle} shot={shot && shot.round === api.round ? shot.angle : null} target={r.target} onLanded={onLanded} />
      </Scene>
      <Controls>
        <ValueSlider label="Angle" value={angle} min={0} max={180} onChange={set} format={(v) => `${v}°`} disabled={Boolean(shot)} />
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[-10, -1, 1, 10].map((d) => (
            <ControlButton key={d} label={`${d > 0 ? "+" : ""}${d}°`} onClick={() => set(angle + d)} disabled={Boolean(shot)}>
              {d > 0 ? "+" : ""}
              {d}°
            </ControlButton>
          ))}
          <CheckButton onClick={fire} disabled={Boolean(shot)}>
            Fire!
          </CheckButton>
        </div>
      </Controls>
    </>
  );
}

function AngleWorld({ angle, shot, target, onLanded }: { angle: number; shot: number | null; target: number; onLanded: () => void }) {
  const barrel = useRef<THREE.Group>(null);
  const ball = useRef<THREE.Mesh>(null);
  const prog = useRef(0);
  const landed = useRef(false);
  const [boom, setBoom] = useState(0);
  const landedRef = useLatest(onLanded);
  const R = 4.2;
  const rad = (d: number) => (d * Math.PI) / 180;
  useEffect(() => {
    prog.current = 0;
    landed.current = false;
  }, [shot]);
  useFrame((_, dt) => {
    if (barrel.current) barrel.current.rotation.z = damp(barrel.current.rotation.z, rad(angle), 12, dt);
    const b = ball.current;
    if (!b) return;
    b.visible = shot !== null && prog.current < 1;
    if (shot === null) return;
    prog.current = Math.min(1, prog.current + dt * 1.4);
    const d = 0.9 + prog.current * (R + 0.4);
    b.position.set(Math.cos(rad(shot)) * d, Math.sin(rad(shot)) * d, 0.1);
    if (prog.current >= 1 && !landed.current) {
      landed.current = true;
      if (Math.abs(shot - target) <= 2) setBoom((x) => x + 1);
      landedRef.current();
    }
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#BBF7D0" />
      </mesh>
      {/* Protractor */}
      <mesh position={[0, 0, -0.1]}>
        <ringGeometry args={[R - 0.6, R, 64, 1, 0, Math.PI]} />
        <meshStandardMaterial color="#FFFFFF" side={THREE.DoubleSide} transparent opacity={0.92} />
      </mesh>
      {Array.from({ length: 37 }, (_, i) => {
        const d = i * 5;
        const long = d % 30 === 0;
        return (
          <group key={d} rotation={[0, 0, rad(d)]}>
            <mesh position={[R - (long ? 0.32 : 0.17), 0, -0.05]}>
              <boxGeometry args={[long ? 0.6 : 0.3, 0.03, 0.02]} />
              <meshBasicMaterial color={C.ink} />
            </mesh>
          </group>
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const d = i * 30;
        return <Label key={d} text={`${d}°`} width={0.7} height={0.36} bg="transparent" position={[Math.cos(rad(d)) * (R - 0.95), Math.sin(rad(d)) * (R - 0.95), -0.04]} />;
      })}
      {/* Cannon */}
      <mesh position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[0.45, 24, 16]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
      <group ref={barrel}>
        <mesh position={[0.65, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.16, 0.2, 1.3, 16]} />
          <meshStandardMaterial color={C.orange} metalness={0.2} roughness={0.4} />
        </mesh>
        <mesh position={[2.1, 0, 0]}>
          <boxGeometry args={[2.6, 0.02, 0.02]} />
          <meshBasicMaterial color={C.orange} transparent opacity={0.5} />
        </mesh>
      </group>
      <mesh ref={ball} visible={false}>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial color={C.orangeDeep} />
      </mesh>
      {/* The target balloon appears once the shot lands */}
      {shot !== null && (
        <group position={[Math.cos(rad(target)) * (R + 0.6), Math.sin(rad(target)) * (R + 0.6), 0.1]}>
          <mesh scale={[1, 1.2, 1]}>
            <sphereGeometry args={[0.32, 20, 16]} />
            <meshStandardMaterial color={Math.abs(shot - target) <= 2 ? C.green : C.pink} />
          </mesh>
          <Label text={`${target}°`} width={0.8} height={0.38} position={[0, 0.6, 0]} bg={C.ink} fg="#FFFFFF" />
        </group>
      )}
      <Burst trigger={boom} position={[Math.cos(rad(target)) * (R + 0.6), Math.sin(rad(target)) * (R + 0.6), 0.2]} />
      <Cloud position={[-5, 6, -6]} />
      <Cloud position={[5, 6.5, -8]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Tile fit: GCD (largest tile) and LCM (rods ending together).
// ═════════════════════════════════════════════════════════════════════
type TileRound = { kind: "gcd"; a: number; b: number; answer: number } | { kind: "lcm"; p: number; q: number; answer: number };
function makeTileRounds(): TileRound[] {
  const pairs: [number, number][] = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 2]];
  const lcmPairs: [number, number][] = [[2, 3], [3, 4], [4, 6], [6, 8], [5, 6], [4, 10], [6, 9], [3, 5]];
  return Array.from({ length: 10 }, (_, i) => {
    if (i % 2 === 0) {
      const g = pickOne([2, 3, 4, 5, 6]);
      const [m, n] = pickOne(pairs);
      return { kind: "gcd", a: g * m, b: g * n, answer: g };
    }
    const [p, q] = pickOne(lcmPairs);
    return { kind: "lcm", p, q, answer: lcm(p, q) };
  });
}

export function TileFit({ meta, onScore }: Props<"tiles">) {
  return (
    <Game3DShell meta={meta} icon={Puzzle} onScore={onScore}>
      {(api) => <TilePlay api={api} />}
    </Game3DShell>
  );
}

function TilePlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeTileRounds);
  const r = rounds[Math.min(api.round, 9)]!;
  const [v, setV] = useState(1);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    setV(1);
    setChecked(false);
  }, [api.round]);
  const max = r.kind === "gcd" ? Math.min(r.a, r.b) : 60;
  const check = () => {
    if (checked || api.locked) return;
    setChecked(true);
    api.answer(v === r.answer, r.kind === "gcd" ? `The largest tile is ${r.answer} × ${r.answer} (the GCD of ${r.a} and ${r.b})` : `They first end together at ${r.answer} m (the LCM of ${r.p} and ${r.q})`);
  };
  const prompt =
    r.kind === "gcd"
      ? `A floor is ${r.a} m × ${r.b} m. Find the LARGEST square tile that covers it exactly.`
      : `Red rods are ${r.p} m, blue rods are ${r.q} m. Find the SHORTEST length where both rows end together.`;
  const fits = r.kind === "gcd" ? r.a % v === 0 && r.b % v === 0 : v % r.p === 0 && v % r.q === 0;
  return (
    <>
      <Scene camera={{ position: [0, 9, 7], fov: 45 }} target={[0, 0, 0]} bg="#FFF4E6" overlay={<PromptCard text={prompt} />}>
        <Floor />
        {r.kind === "gcd" ? <TileFloor a={r.a} b={r.b} s={v} /> : <RodRows p={r.p} q={r.q} L={v} />}
      </Scene>
      <Controls>
        <ValueSlider label={r.kind === "gcd" ? "Tile size" : "Row length"} value={v} min={1} max={max} onChange={(x) => !checked && setV(x)} format={(x) => (r.kind === "gcd" ? `${x} × ${x}` : `${x} m`)} disabled={checked} />
        <div className="flex items-center justify-center gap-3">
          <span className={cn("rounded-full px-3 py-1.5 text-sm font-bold", fits ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#FEE2E2] text-[#B91C1C]")}>
            {r.kind === "gcd" ? (fits ? `Fits exactly: ${(r.a / v) * (r.b / v)} tiles` : "Tiles need cutting") : fits ? "Both rows end here" : "Rows don't end together"}
          </span>
          <CheckButton onClick={check} disabled={checked} />
        </div>
      </Controls>
    </>
  );
}

function TileFloor({ a, b, s }: { a: number; b: number; s: number }) {
  const scale = 8 / Math.max(a, b);
  const W = a * scale;
  const H = b * scale;
  const exact = a % s === 0 && b % s === 0;
  const lines: { x?: number; z?: number }[] = [];
  for (let x = s; x < a; x += s) lines.push({ x: x * scale - W / 2 });
  for (let z = s; z < b; z += s) lines.push({ z: z * scale - H / 2 });
  const coveredW = Math.floor(a / s) * s * scale;
  const coveredH = Math.floor(b / s) * s * scale;
  return (
    <group>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[W, 0.1, H]} />
        <meshStandardMaterial color={exact ? C.greenSoft : "#FECACA"} />
      </mesh>
      <mesh position={[-W / 2 + coveredW / 2, 0.11, -H / 2 + coveredH / 2]}>
        <boxGeometry args={[coveredW, 0.02, coveredH]} />
        <meshStandardMaterial color={exact ? C.green : C.orangeSoft} />
      </mesh>
      {lines.map((l, i) =>
        l.x !== undefined ? (
          <mesh key={i} position={[l.x, 0.14, 0]}>
            <boxGeometry args={[0.04, 0.02, H]} />
            <meshBasicMaterial color={C.ink} />
          </mesh>
        ) : (
          <mesh key={i} position={[0, 0.14, l.z!]}>
            <boxGeometry args={[W, 0.02, 0.04]} />
            <meshBasicMaterial color={C.ink} />
          </mesh>
        ),
      )}
      <Label text={`${a} m`} width={1.2} height={0.5} position={[0, 0.12, H / 2 + 0.55]} rotation={[-Math.PI / 2, 0, 0]} bg={C.ink} fg="#FFFFFF" />
      <Label text={`${b} m`} width={1.2} height={0.5} position={[-W / 2 - 0.8, 0.12, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} bg={C.ink} fg="#FFFFFF" />
    </group>
  );
}

function RodRows({ p, q, L }: { p: number; q: number; L: number }) {
  const maxLen = 60;
  const scale = 10 / Math.max(maxLen / 2, L, lcm(p, q));
  const row = (len: number, z: number, color: string) => {
    const n = Math.floor(L / len);
    const rest = L - n * len;
    return (
      <group position={[0, 0, z]}>
        {Array.from({ length: n }, (_, i) => (
          <mesh key={i} position={[-5 + (i * len + len / 2) * scale, 0.25, 0]} castShadow>
            <boxGeometry args={[len * scale - 0.05, 0.3, 0.45]} />
            <meshStandardMaterial color={color} />
          </mesh>
        ))}
        {rest > 0 && (
          <mesh position={[-5 + (n * len + rest / 2) * scale, 0.25, 0]}>
            <boxGeometry args={[rest * scale - 0.05, 0.3, 0.45]} />
            <meshStandardMaterial color="#FFFFFF" transparent opacity={0.5} />
          </mesh>
        )}
      </group>
    );
  };
  return (
    <group>
      {row(p, -1, C.red)}
      {row(q, 1, C.blue)}
      <mesh position={[-5 + L * scale, 0.5, 0]}>
        <boxGeometry args={[0.06, 1, 3.4]} />
        <meshStandardMaterial color={C.orange} />
      </mesh>
      <Label text={`${p} m rods`} width={1.6} height={0.45} position={[-6.2, 0.1, -1]} rotation={[-Math.PI / 2, 0, 0]} bg={C.red} fg="#FFFFFF" />
      <Label text={`${q} m rods`} width={1.6} height={0.45} position={[-6.2, 0.1, 1]} rotation={[-Math.PI / 2, 0, 0]} bg={C.blue} fg="#FFFFFF" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Balance equations: keep the scale level while isolating x.
// ═════════════════════════════════════════════════════════════════════
type Eq = { a: number; b: number; x: number };
function makeEqs(): Eq[] {
  return Array.from({ length: 10 }, (_, i) => ({ a: i < 3 ? 1 : rnd(2, 4), b: i % 4 === 3 ? 0 : rnd(1, 9), x: rnd(2, 9) }));
}

export function BalanceEquations({ meta, onScore }: Props<"balance">) {
  return (
    <Game3DShell meta={meta} icon={Puzzle} onScore={onScore}>
      {(api) => <BalancePlay api={api} />}
    </Game3DShell>
  );
}

function BalancePlay({ api }: { api: GameApi }) {
  const [eqs] = useState(makeEqs);
  const eq = eqs[Math.min(api.round, 9)]!;
  const [s, setS] = useState({ xs: eq.a, left: eq.b, right: eq.a * eq.x + eq.b, tipped: false });
  const finished = useRef(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setS({ xs: eq.a, left: eq.b, right: eq.a * eq.x + eq.b, tipped: false });
    finished.current = false;
  }, [eq]);

  const after = (next: typeof s) => {
    setS(next);
    if (finished.current) return;
    if (next.tipped) {
      finished.current = true;
      api.answer(false, "Do the same to both sides to keep the scale balanced!");
      return;
    }
    if (next.xs === 1 && next.left === 0) {
      finished.current = true;
      setBoom((b) => b + 1);
      api.answer(true);
    }
  };
  const removeBoth = () => s.left > 0 && s.right > 0 && after({ ...s, left: s.left - 1, right: s.right - 1 });
  const removeLeft = () => s.left > 0 && after({ ...s, left: s.left - 1, tipped: true });
  const removeRight = () => s.right > 0 && after({ ...s, right: s.right - 1, tipped: true });
  const divide = () => s.left === 0 && s.xs > 1 && s.right % s.xs === 0 && after({ ...s, right: s.right / s.xs, xs: 1 });
  const equation = `${s.xs > 1 ? s.xs : ""}x${s.left ? ` + ${s.left}` : ""} = ${s.right}`;

  return (
    <>
      <Scene camera={{ position: [0, 3.6, 9.5], fov: 46 }} target={[0, 1.9, 0]} bg="#FFF4E6" overlay={<PromptCard text={`Solve: ${equation}`} />}>
        <BalanceWorld xs={s.xs} left={s.left} right={s.right} tipped={s.tipped} />
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <Controls>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <ControlButton label="Remove 1 from both sides" onClick={removeBoth} disabled={api.locked || s.left === 0} className="px-4">
            −1 from both sides
          </ControlButton>
          <ControlButton label={`Split both sides into ${s.xs} groups`} onClick={divide} disabled={api.locked || s.left > 0 || s.xs === 1} className="px-4">
            ÷ both sides by {s.xs}
          </ControlButton>
          <ControlButton label="Remove 1 from left only" onClick={removeLeft} disabled={api.locked || s.left === 0} className="px-4">
            −1 left only
          </ControlButton>
          <ControlButton label="Remove 1 from right only" onClick={removeRight} disabled={api.locked} className="px-4">
            −1 right only
          </ControlButton>
        </div>
        <p className="text-center text-sm font-semibold text-[#57534E]">
          Equation now: <span className="text-lg font-bold text-[#EA580C]">{equation}</span>
        </p>
      </Controls>
    </>
  );
}

function Stack({ count, color, size, cols = 5 }: { count: number; color: string; size: number; cols?: number }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const layer = Math.floor(i / (cols * 2));
        const inLayer = i % (cols * 2);
        return (
          <mesh key={i} position={[((inLayer % cols) - (cols - 1) / 2) * (size + 0.04), size / 2 + layer * (size + 0.02), (Math.floor(inLayer / cols) - 0.5) * (size + 0.04)]} castShadow>
            <boxGeometry args={[size, size, size]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );
      })}
    </group>
  );
}

function BalanceWorld({ xs, left, right, tipped }: { xs: number; left: number; right: number; tipped: boolean }) {
  const beam = useRef<THREE.Group>(null);
  const panL = useRef<THREE.Group>(null);
  const panR = useRef<THREE.Group>(null);
  const tilt = tipped ? (left < right ? -0.25 : 0.25) : 0;
  useFrame((_, dt) => {
    if (!beam.current) return;
    beam.current.rotation.z = damp(beam.current.rotation.z, tilt, 4, dt);
    const a = beam.current.rotation.z;
    if (panL.current) panL.current.position.y = 1.5 - Math.sin(a) * 2.4;
    if (panR.current) panR.current.position.y = 1.5 + Math.sin(a) * 2.4;
  });
  return (
    <group>
      <Floor />
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 3, 12]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[1.6, 0.2, 1]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <group ref={beam} position={[0, 3, 0]}>
        <mesh castShadow>
          <boxGeometry args={[5.2, 0.16, 0.22]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
      </group>
      {([-2.4, 2.4] as const).map((x, side) => (
        <group key={x} ref={side === 0 ? panL : panR} position={[x, 1.5, 0]}>
          <mesh position={[0, 0.75, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 1.5, 4]} />
            <meshStandardMaterial color={C.grey} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[1.25, 1.05, 0.12, 32]} />
            <meshStandardMaterial color="#E7E5E4" metalness={0.3} roughness={0.4} />
          </mesh>
          <group position={[0, 0.06, 0]}>
            {side === 0 ? (
              <>
                <group position={[-0.45, 0, 0]}>
                  {Array.from({ length: xs }, (_, i) => (
                    <group key={i} position={[0, 0.25 + i * 0.52, 0]}>
                      <TextBlock text="x" size={[0.5, 0.5, 0.5]} color={C.green} />
                    </group>
                  ))}
                </group>
                <group position={[0.4, 0, 0]}>
                  <Stack count={left} color={C.orange} size={0.2} cols={3} />
                </group>
              </>
            ) : (
              <Stack count={right} color={C.orange} size={0.2} cols={5} />
            )}
          </group>
        </group>
      ))}
      <Tree position={[-5.5, 0, -3]} scale={1.3} />
      <Tree position={[5.5, 0, -3]} scale={1.4} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Ladder: Baudhayana–Pythagoras with a ladder and a window.
// ═════════════════════════════════════════════════════════════════════
type LadderRound = { mode: "length" | "base"; h: number; b: number; L: number };
const TRIPLES: [number, number, number][] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [15, 20, 25]];
function makeLadders(): LadderRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const [p, q, r] = pickOne(TRIPLES);
    const [b, h] = Math.random() < 0.5 ? [p, q] : [q, p];
    return { mode: i % 3 === 2 ? "base" : "length", h, b, L: r };
  });
}

export function LadderGame({ meta, onScore }: Props<"ladder">) {
  return (
    <Game3DShell meta={meta} icon={Puzzle} onScore={onScore}>
      {(api) => <LadderPlay api={api} />}
    </Game3DShell>
  );
}

function LadderPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeLadders);
  const r = rounds[Math.min(api.round, 9)]!;
  const [v, setV] = useState(1);
  const [placed, setPlaced] = useState(false);
  useEffect(() => {
    setV(1);
    setPlaced(false);
  }, [api.round]);
  const L = r.mode === "length" ? v : r.L;
  const b = r.mode === "length" ? r.b : v;
  const reach = L > b ? Math.sqrt(L * L - b * b) : 0;
  const answerRef = useLatest(api.answer);
  const place = () => {
    if (placed || api.locked) return;
    setPlaced(true);
  };
  const onDone = () => answerRef.current(Math.abs(reach - r.h) < 0.01, r.mode === "length" ? `The ladder must be ${r.L} m: ${r.b}² + ${r.h}² = ${r.L}²` : `The foot must be ${r.b} m away: ${r.L}² − ${r.h}² = ${r.b}²`);
  const prompt =
    r.mode === "length"
      ? `The window is ${r.h} m high. The ladder's foot is ${r.b} m from the wall. How long must the ladder be?`
      : `A ${r.L} m ladder must reach a window ${r.h} m high. How far from the wall should its foot be?`;
  return (
    <>
      <Scene camera={{ position: [1.2, 4.6, 14.5], fov: 46 }} target={[1.2, 3.6, 0]} bg="#E0F2FE" overlay={<PromptCard text={prompt} />}>
        <LadderWorld h={r.h} b={b} L={L} placed={placed} onDone={onDone} />
      </Scene>
      <Controls>
        <ValueSlider label={r.mode === "length" ? "Ladder length" : "Distance from wall"} value={v} min={1} max={30} onChange={(x) => !placed && setV(x)} format={(x) => `${x} m`} disabled={placed} />
        <div className="flex justify-center">
          <CheckButton onClick={place} disabled={placed}>
            Place ladder
          </CheckButton>
        </div>
      </Controls>
    </>
  );
}

function LadderWorld({ h, b, L, placed, onDone }: { h: number; b: number; L: number; placed: boolean; onDone: () => void }) {
  const scale = 6.5 / Math.max(h, b, L, 10);
  const ladder = useRef<THREE.Group>(null);
  const prog = useRef(0);
  const doneRef = useRef(false);
  const onDoneRef = useLatest(onDone);
  const [boom, setBoom] = useState(0);
  const finalAngle = L > b ? Math.acos(Math.min(1, b / L)) : 0;
  useEffect(() => {
    prog.current = 0;
    doneRef.current = false;
  }, [placed]);
  useFrame((_, dt) => {
    const g = ladder.current;
    if (!g) return;
    if (placed) prog.current = Math.min(1, prog.current + dt * 0.9);
    const ang = placed ? finalAngle * (1 - (1 - prog.current) ** 3) : 0;
    g.rotation.z = Math.PI - ang;
    if (placed && prog.current >= 1 && !doneRef.current) {
      doneRef.current = true;
      if (L > b && Math.abs(Math.sqrt(L * L - b * b) - h) < 0.01) setBoom((x) => x + 1);
      onDoneRef.current();
    }
  });
  const rungs = Math.max(2, Math.round(L * 1.5));
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#86EFAC" />
      </mesh>
      {/* House wall at x = 0, extending into −x */}
      <mesh position={[-2, (h * scale + 2) / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, h * scale + 2, 3]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <mesh position={[0.02, h * scale, 0]}>
        <boxGeometry args={[0.06, 0.9, 1.1]} />
        <meshStandardMaterial color={C.sky} />
      </mesh>
      {/* Window seen from the front, at the corner the ladder must reach */}
      <mesh position={[-0.55, h * scale, 1.52]}>
        <boxGeometry args={[1.1, 0.9, 0.04]} />
        <meshStandardMaterial color={C.sky} />
      </mesh>
      <mesh position={[-0.55, h * scale, 1.5]}>
        <boxGeometry args={[1.3, 1.1, 0.02]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      <Label text={`${h} m`} width={0.9} height={0.42} position={[0.6, (h * scale) / 2, 1.6]} bg={C.ink} fg="#FFFFFF" />
      <Rod a={[0.3, 0.02, 1.6]} b={[0.3, h * scale, 1.6]} color={C.ink} r={0.02} />
      <Label text={`${b} m`} width={0.9} height={0.42} position={[(b * scale) / 2, 0.05, 1.8]} rotation={[-Math.PI / 2, 0, 0]} bg={C.ink} fg="#FFFFFF" />
      {/* Ladder pivots at its foot */}
      <group position={[b * scale, 0, 0]}>
        <group ref={ladder} rotation={[0, 0, Math.PI]}>
          {[-0.35, 0.35].map((z) => (
            <mesh key={z} position={[(L * scale) / 2, 0, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.06, 0.06, L * scale, 8]} />
              <meshStandardMaterial color={C.orange} />
            </mesh>
          ))}
          {Array.from({ length: rungs }, (_, i) => (
            <mesh key={i} position={[((i + 0.5) / rungs) * L * scale, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.035, 0.035, 0.7, 6]} />
              <meshStandardMaterial color={C.wood} />
            </mesh>
          ))}
        </group>
      </group>
      <Burst trigger={boom} position={[0.3, h * scale, 0.6]} />
      <Cloud position={[5, 7, -6]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Interest vault: simple interest with growing coin stacks.
// ═════════════════════════════════════════════════════════════════════
type InterestRound = { mode: "time" | "rate"; P: number; R: number; T: number };
function makeInterest(): InterestRound[] {
  return Array.from({ length: 10 }, (_, i) => ({
    mode: i % 2 === 0 ? "time" : "rate",
    P: pickOne([1000, 2000, 2500, 4000, 5000, 8000]),
    R: pickOne([4, 5, 6, 8, 10, 12, 15]),
    T: rnd(2, 8),
  }));
}

export function InterestVault({ meta, onScore }: Props<"interest">) {
  return (
    <Game3DShell meta={meta} icon={Puzzle} onScore={onScore}>
      {(api) => <InterestPlay api={api} />}
    </Game3DShell>
  );
}

function InterestPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeInterest);
  const r = rounds[Math.min(api.round, 9)]!;
  const goal = r.P + (r.P * r.R * r.T) / 100;
  const [v, setV] = useState(1);
  const [checked, setChecked] = useState(false);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setV(1);
    setChecked(false);
  }, [api.round]);
  const T = r.mode === "time" ? v : r.T;
  const R = r.mode === "rate" ? v : r.R;
  const si = (r.P * R * T) / 100;
  const check = () => {
    if (checked || api.locked) return;
    setChecked(true);
    const ok = r.P + si === goal;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.mode === "time" ? `It takes ${r.T} years: SI = ${inr(r.P)} × ${r.R} × ${r.T} ÷ 100` : `The rate is ${r.R}%: SI = ${inr(r.P)} × ${r.R} × ${r.T} ÷ 100`);
  };
  const prompt =
    r.mode === "time"
      ? `Deposit ${inr(r.P)} at ${r.R}% simple interest per year. After how many years will the vault hold ${inr(goal)}?`
      : `Deposit ${inr(r.P)} for ${r.T} years. What yearly rate makes it ${inr(goal)}?`;
  return (
    <>
      <Scene camera={{ position: [0, 4, 9.5], fov: 46 }} target={[0, 1.4, 0]} bg="#FFF4E6" overlay={<PromptCard text={prompt} />}>
        <VaultWorld P={r.P} si={si} />
        <Burst trigger={boom} position={[0, 3, 0]} colors={[C.yellow, C.amber, C.green]} />
      </Scene>
      <Controls>
        <ValueSlider
          label={r.mode === "time" ? "Years" : "Rate per year"}
          value={v}
          min={1}
          max={r.mode === "time" ? 12 : 20}
          onChange={(x) => !checked && setV(x)}
          format={(x) => (r.mode === "time" ? `${x} yr` : `${x}%`)}
          disabled={checked}
        />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-sm ring-1 ring-[#FED7AA]">
            Interest {inr(si)} · Total <span className="text-[#EA580C]">{inr(r.P + si)}</span>
          </span>
          <CheckButton onClick={check} disabled={checked} />
        </div>
      </Controls>
    </>
  );
}

function VaultWorld({ P, si }: { P: number; si: number }) {
  // One coin per ₹200 (principal) and per ₹50 of interest, capped for speed.
  const pc = Math.min(40, Math.round(P / 200));
  const ic = Math.min(60, Math.round(si / 50));
  const coin = (i: number, x: number, color: string) => (
    <mesh key={`${x}-${i}`} position={[x + ((Math.floor(i / 20) % 2) * 0.5), 0.08 + (i % 20) * 0.13, Math.floor(i / 40) * 0.6]} castShadow>
      <cylinderGeometry args={[0.35, 0.35, 0.11, 24]} />
      <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
    </mesh>
  );
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[7, 0.1, 3]} />
        <meshStandardMaterial color="#44403C" />
      </mesh>
      {Array.from({ length: pc }, (_, i) => coin(i, -2, C.amber))}
      {Array.from({ length: ic }, (_, i) => coin(i, 1.2, C.green))}
      <Label text="Deposit" width={1.4} height={0.45} position={[-1.75, 0.12, 1.3]} rotation={[-Math.PI / 2, 0, 0]} bg={C.amber} fg="#FFFFFF" />
      <Label text="Interest" width={1.4} height={0.45} position={[1.45, 0.12, 1.3]} rotation={[-Math.PI / 2, 0, 0]} bg={C.green} fg="#FFFFFF" />
      <Tree position={[-5.5, 0, -3]} scale={1.3} />
      <Tree position={[5.5, 0, -3]} scale={1.4} color="#16A34A" />
    </group>
  );
}
