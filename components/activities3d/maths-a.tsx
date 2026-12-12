"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Blocks, Grid3x3, Ruler } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, type AlgebraIdentity, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Organism } from "./organisms";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round2, useLatest, type V3 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (p: number, q: number) => {
  const g = gcd(p, q) || 1;
  const a = p / g;
  const b = q / g;
  return b === 1 ? String(a) : `${a}/${b}`;
};
const sup = (n: number) =>
  String(n)
    .split("")
    .map((d) => (d === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]))
    .join("");

// ═════════════════════════════════════════════════════════════════════
// Number line: integer multiplication as hops, rationals and irrationals.
// ═════════════════════════════════════════════════════════════════════
export function NumberLine({ meta, config, onComplete }: SimProps<"numberline">) {
  const rationals = config.rationals ?? [];
  const roots = config.roots ?? [2, 5];
  const goals = [
    ...(config.tabs.includes("integers")
      ? [
          { id: "int_neg", label: "Show a negative × positive product" },
          { id: "int_negneg", label: "Show that negative × negative is positive" },
        ]
      : []),
    ...(config.tabs.includes("rational") ? rationals.map(([p, q], i) => ({ id: `r${i}`, label: `Mark ${frac(p, q)} on the number line` })) : []),
    ...(config.tabs.includes("irrational") ? roots.map((n) => ({ id: `root${n}`, label: `Locate √${n} on the number line` })) : []),
  ];
  return (
    <SimShell meta={meta} icon={Ruler} goals={goals} onComplete={onComplete}>
      {(mark) => <NumberLineView tabs={config.tabs} rationals={rationals} roots={roots} mark={mark} />}
    </SimShell>
  );
}

function NumberLineView({ tabs, rationals, roots, mark }: { tabs: ("integers" | "rational" | "irrational")[]; rationals: [number, number][]; roots: number[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = { integers: "Multiplying integers", rational: "Rational numbers", irrational: "Irrational numbers" };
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
      {tab === "integers" && <IntegerHops mark={mark} />}
      {tab === "rational" && <RationalLine targets={rationals} mark={mark} />}
      {tab === "irrational" && <RootLine roots={roots} mark={mark} />}
    </>
  );
}

function LineAxis({ from, to, scale, every = 1, labelEvery = 5, y = 0 }: { from: number; to: number; scale: number; every?: number; labelEvery?: number; y?: number }) {
  const ticks: number[] = [];
  for (let v = from; v <= to + 1e-9; v += every) ticks.push(Math.round(v * 1000) / 1000);
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[(to - from) * scale + 0.6, 0.06, 0.12]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
      {ticks.map((v) => {
        const major = Math.abs(v / labelEvery - Math.round(v / labelEvery)) < 1e-6;
        return (
          <group key={v} position={[v * scale, 0, 0]}>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[0.03, major ? 0.3 : 0.16, 0.03]} />
              <meshBasicMaterial color={C.ink} />
            </mesh>
            {major && <Label text={String(v)} width={0.7} height={0.32} position={[0, -0.25, 0.2]} bg="transparent" fg={v === 0 ? C.orange : C.ink} />}
          </group>
        );
      })}
    </group>
  );
}

function IntegerHops({ mark }: { mark: (id: string) => void }) {
  const [a, setA] = useState(-3);
  const [b, setB] = useState(4);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const S = 0.3;
  const go = () => {
    setDone(null);
    setRun((r) => r + 1);
  };
  const finish = () => {
    setDone(a * b);
    if (a * b < 0) mark("int_neg");
    if (a < 0 && b < 0) mark("int_negneg");
  };
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 9], fov: 48 }} target={[0, 0.6, 0]} bg="#ECFEFF" controls={{ minDistance: 5, maxDistance: 16, minPolar: 0.6, maxPolar: 1.4 }}>
        <Floor color="#CFFAFE" />
        <LineAxis from={-25} to={25} scale={S} labelEvery={5} />
        <Hopper key={run} a={a} b={b} scale={S} run={run} onDone={finish} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider
          label="Hop size (a)"
          value={a}
          min={-5}
          max={5}
          onChange={(v) => {
            setA(v);
            setDone(null);
          }}
        />
        <ValueSlider
          label="Number of hops (b)"
          value={b}
          min={-5}
          max={5}
          onChange={(v) => {
            setB(v);
            setDone(null);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={go}>Hop {b < 0 ? "(facing backwards)" : ""}</CheckButton>
          {done !== null && <Readout label={`(${a}) × (${b})`} value={`= ${done}`} tone="good" />}
        </div>
        <Note>
          The frog makes {Math.abs(b)} hops of size {a}. A negative number of hops means the frog turns round first, so the direction flips. That is why a negative × a negative
          gives a positive.
        </Note>
      </InfoBar>
    </>
  );
}

function Hopper({ a, b, scale, run, onDone }: { a: number; b: number; scale: number; run: number; onDone: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  const done = useLatest(onDone);
  const fired = useRef(false);
  const dir = b < 0 ? -1 : 1;
  const hops = Math.abs(b);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    if (run === 0) return;
    t.current += dt / 0.45;
    const k = Math.min(hops, Math.floor(t.current));
    const f = Math.min(1, t.current - k);
    const from = dir * a * k;
    const to = dir * a * Math.min(hops, k + 1);
    const x = k >= hops ? dir * a * hops : from + (to - from) * f;
    g.position.x = x * scale;
    g.position.y = k >= hops ? 0 : Math.sin(f * Math.PI) * 0.8;
    g.rotation.y = a * dir >= 0 ? 0 : Math.PI;
    if (k >= hops && !fired.current) {
      fired.current = true;
      done.current();
    }
  });
  return (
    <group ref={ref} position={[0, 0, 0]}>
      <Organism name="frog" scale={1.1} position={[0, 0.12, 0]} />
    </group>
  );
}

function RationalLine({ targets, mark }: { targets: [number, number][]; mark: (id: string) => void }) {
  const [q, setQ] = useState(2);
  const [idx, setIdx] = useState(0);
  const [msg, setMsg] = useState<{ text: string; tone?: "good" | "bad" } | null>(null);
  const [placed, setPlaced] = useState<number[]>([]);
  const [k, setK] = useState(1);
  const S = 2.2;
  const cur = targets[idx];
  const tap = (k: number) => {
    if (!cur) return;
    const ok = k * cur[1] === cur[0] * q;
    if (ok) {
      mark(`r${idx}`);
      setPlaced((p) => [...p, k / q]);
      setMsg({ text: `Yes! ${frac(cur[0], cur[1])} = ${frac(k, q)} sits ${k} steps of 1/${q} from 0.`, tone: "good" });
      setIdx((i) => i + 1);
    } else setMsg({ text: `That point is ${frac(k, q)}. Count steps of 1/${q} from 0 again.`, tone: "bad" });
  };
  const ticks = [];
  for (let k = -3 * q; k <= 3 * q; k++) ticks.push(k);
  return (
    <>
      <Scene camera={{ position: [0, 3.2, 9.5], fov: 48 }} target={[0, 0.3, 0]} bg="#ECFEFF">
        <Floor color="#CFFAFE" />
        <LineAxis from={-3} to={3} scale={S} labelEvery={1} />
        {ticks.map((k) => (
          <group
            key={`${q}-${k}`}
            position={[(k / q) * S, 0.1, 0]}
            onClick={(e) => {
              e.stopPropagation();
              tap(k);
            }}
          >
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[0.025, 0.32, 0.025]} />
              <meshBasicMaterial color={C.sky} />
            </mesh>
            <mesh position={[0, 0.2, 0]} visible={false}>
              <boxGeometry args={[Math.max(0.15, S / q - 0.02), 0.8, 0.6]} />
            </mesh>
          </group>
        ))}
        <mesh position={[(Math.max(-3 * q, Math.min(3 * q, k)) / q) * S, 0.55, 0]}>
          <coneGeometry args={[0.12, 0.3, 14]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
        {placed.map((v, i) => (
          <group key={i} position={[v * S, 0.55, 0]}>
            <mesh>
              <sphereGeometry args={[0.14, 16, 12]} />
              <meshStandardMaterial color={C.green} />
            </mesh>
            <Label text={frac(targets[i]![0], targets[i]![1])} width={0.8} height={0.32} position={[0, 0.4, 0]} bg={C.green} fg="#FFFFFF" />
          </group>
        ))}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Split each unit into" value={q} min={1} max={12} onChange={setQ} format={(v) => `${v} parts`} />
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <ValueSlider label="Steps from 0" value={Math.max(-3 * q, Math.min(3 * q, k))} min={-3 * q} max={3 * q} onChange={setK} format={(v) => frac(v, q)} />
          </div>
          <CheckButton onClick={() => tap(Math.max(-3 * q, Math.min(3 * q, k)))} disabled={!cur}>
            Mark it
          </CheckButton>
        </div>
        <Note tone={msg?.tone}>{cur ? msg?.text ?? `Mark ${frac(cur[0], cur[1])}: split each unit into equal parts, then tap the right tick.` : "All rational numbers placed!"}</Note>
      </InfoBar>
    </>
  );
}

function RootLine({ roots, mark }: { roots: number[]; mark: (id: string) => void }) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [swing, setSwing] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const S = 1.6;
  const n = a * a + b * b;
  const r = Math.sqrt(n);
  const doSwing = () => {
    setSwing((s) => s + 1);
    setTimeout(() => {
      setFound((f) => (f.includes(n) ? f : [...f, n]));
      if (roots.includes(n)) mark(`root${n}`);
    }, 1300);
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 9], fov: 45 }} target={[1.5, 1.2, 0]} bg="#ECFEFF">
        <Floor color="#CFFAFE" />
        <group position={[-3, 0.2, 0]}>
          <LineAxis from={-1} to={5} scale={S} labelEvery={1} />
          {/* Right triangle: base a on the line, height b */}
          <Seg a={[0, 0.1, 0]} b={[a * S, 0.1, 0]} color={C.blue} />
          <Seg a={[a * S, 0.1, 0]} b={[a * S, 0.1 + b * S, 0]} color={C.green} />
          <Seg a={[0, 0.1, 0]} b={[a * S, 0.1 + b * S, 0]} color={C.orange} />
          <SwingArm key={`${swing}-${a}-${b}`} start={Math.atan2(b, a)} length={r * S} swinging={swing > 0} />
          <mesh position={[0, 0.1, 0]}>
            <torusGeometry args={[r * S, 0.015, 6, 64, Math.atan2(b, a)]} />
            <meshBasicMaterial color="#FDBA74" />
          </mesh>
          {found.map((m) => (
            <group key={m} position={[Math.sqrt(m) * S, 0.3, 0]}>
              <mesh>
                <sphereGeometry args={[0.1, 14, 10]} />
                <meshStandardMaterial color={C.red} />
              </mesh>
              <Label text={`√${m}`} width={0.7} height={0.32} position={[0, 0.35, 0]} bg={C.red} fg="#FFFFFF" />
            </group>
          ))}
          <Label text={`${a}`} width={0.4} height={0.3} position={[(a * S) / 2, -0.15, 0.3]} bg="transparent" fg={C.blue} />
          <Label text={`${b}`} width={0.4} height={0.3} position={[a * S + 0.3, 0.1 + (b * S) / 2, 0]} bg="transparent" fg={C.green} />
          <Label text={`√${n}`} width={0.7} height={0.3} position={[(a * S) / 2 - 0.3, 0.3 + (b * S) / 2, 0]} bg="transparent" fg={C.orange} />
        </group>
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Base" value={a} min={1} max={3} onChange={setA} />
        <ValueSlider label="Height" value={b} min={1} max={3} onChange={setB} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={doSwing}>Swing the compass</CheckButton>
          <Readout label="Hypotenuse" value={`√(${a}² + ${b}²) = √${n} ≈ ${round2(r)}`} />
        </div>
        <Note>By Pythagoras, the hypotenuse is √(base² + height²). Swing it down with a compass centred at 0 to mark the irrational number exactly on the line.</Note>
      </InfoBar>
    </>
  );
}

/** The compass arm: starts along the hypotenuse and swings down onto the number line. */
function SwingArm({ start, length, swinging }: { start: number; length: number; swinging: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!ref.current) return;
    if (swinging) t.current = Math.min(1, t.current + dt * 0.8);
    ref.current.rotation.z = start * (1 - t.current);
  });
  return (
    <group ref={ref} position={[0, 0.1, 0]} rotation={[0, 0, start]}>
      <Seg a={[0, 0, 0.02]} b={[length, 0, 0.02]} color="#F97316" />
    </group>
  );
}

function Seg({ a, b, color, r = 0.035 }: { a: V3; b: V3; color: string; r?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rotation={[0, 0, ang - Math.PI / 2]}>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Algebra tiles: area models of the identities, and expand/factor puzzles.
// ═════════════════════════════════════════════════════════════════════
const ID_INFO: Record<AlgebraIdentity, { title: string; formula: string }> = {
  square_sum: { title: "(a + b)²", formula: "a² + 2ab + b²" },
  square_diff: { title: "(a − b)²", formula: "a² − 2ab + b²" },
  diff_squares: { title: "(a + b)(a − b)", formula: "a² − b²" },
};
const U = 0.5;

function Tile({ w, d, color, position, label, lift = 0 }: { w: number; d: number; color: string; position: V3; label?: string; lift?: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, position[1] + lift, 6, dt);
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, position[0], 6, dt);
    ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, position[2], 6, dt);
  });
  return (
    <group ref={ref} position={position}>
      <mesh position={[w / 2, 0.08, d / 2]} castShadow receiveShadow>
        <boxGeometry args={[Math.max(0.02, w - 0.04), 0.16, Math.max(0.02, d - 0.04)]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {label && w > 0.4 && d > 0.3 && <Label text={label} width={Math.min(1.4, w * 0.9)} height={Math.min(0.45, d * 0.6)} position={[w / 2, 0.17, d / 2]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg="#FFFFFF" />}
    </group>
  );
}

export function Algebra(props: SimProps<"algebra"> | GameProps<"algebra">) {
  if (props.config.mode === "sim") return <AlgebraSim {...(props as SimProps<"algebra">)} />;
  return <AlgebraGame {...(props as GameProps<"algebra">)} />;
}

function AlgebraSim({ meta, config, onComplete }: SimProps<"algebra">) {
  const ids = (config as Extract<SimConfig, { engine: "algebra"; mode: "sim" }>).identities;
  const goals = [...ids.map((i) => ({ id: i, label: `Split the model for ${ID_INFO[i].title} and check the formula` })), { id: "numbers", label: "Try the identity with 3 different pairs of numbers" }];
  return (
    <SimShell meta={meta} icon={Grid3x3} goals={goals} onComplete={onComplete}>
      {(mark) => <IdentityLab ids={ids} mark={mark} />}
    </SimShell>
  );
}

function IdentityLab({ ids, mark }: { ids: AlgebraIdentity[]; mark: (id: string) => void }) {
  const [id, setId] = useState(ids[0]!);
  const [a, setA] = useState(5);
  const [b, setB] = useState(2);
  const [split, setSplit] = useState(false);
  const pairs = useRef(new Set<string>());
  useEffect(() => {
    if (!split) return;
    mark(id);
    pairs.current.add(`${a},${b}`);
    if (pairs.current.size >= 3) mark("numbers");
  }, [split, id, a, b, mark]);
  const bb = id === "square_sum" ? b : Math.min(b, a - 1);
  const gap = split ? 0.35 : 0;
  const A = a * U;
  const B = bb * U;
  const tiles: { w: number; d: number; c: string; p: V3; l: string; lift?: number }[] = [];
  if (id === "square_sum") {
    tiles.push({ w: A, d: A, c: C.blue, p: [0, 0, 0], l: `a² = ${a * a}` });
    tiles.push({ w: B, d: A, c: C.orange, p: [A + gap, 0, 0], l: `ab = ${a * bb}` });
    tiles.push({ w: A, d: B, c: C.orange, p: [0, 0, A + gap], l: `ab = ${a * bb}` });
    tiles.push({ w: B, d: B, c: C.green, p: [A + gap, 0, A + gap], l: `b² = ${bb * bb}` });
  } else if (id === "square_diff") {
    const s = A - B;
    tiles.push({ w: s, d: s, c: C.blue, p: [0, 0, 0], l: `(a−b)² = ${(a - bb) ** 2}` });
    tiles.push({ w: B, d: A, c: C.red, p: [s + gap, 0, 0], l: `ab`, lift: split ? 0.6 : 0 });
    tiles.push({ w: s, d: B, c: C.red, p: [0, 0, s + gap], l: `ab−b²`, lift: split ? 0.6 : 0 });
  } else {
    // a² with the b² corner taken away; the leftover strip moves round to make (a + b)(a − b).
    tiles.push({ w: A, d: A - B, c: C.blue, p: [0, 0, 0], l: `a(a−b)` });
    tiles.push(split ? { w: B, d: A - B, c: C.orange, p: [A + gap, 0, 0], l: `b(a−b)` } : { w: A - B, d: B, c: C.orange, p: [0, 0, A - B], l: `b(a−b)` });
    tiles.push({ w: B, d: B, c: C.red, p: [A - B, 0, A - B], l: `b²`, lift: split ? 1 : 0 });
  }
  const off = -((id === "square_sum" ? A + B : A) / 2);
  const value = id === "square_sum" ? (a + bb) ** 2 : id === "square_diff" ? (a - bb) ** 2 : (a + bb) * (a - bb);
  const rhs = id === "square_sum" ? `${a * a} + ${2 * a * bb} + ${bb * bb}` : id === "square_diff" ? `${a * a} − ${2 * a * bb} + ${bb * bb}` : `${a * a} − ${bb * bb}`;
  return (
    <>
      {ids.length > 1 && (
        <PillRow className="mb-2">
          {ids.map((i) => (
            <Pill
              key={i}
              active={i === id}
              onClick={() => {
                setId(i);
                setSplit(false);
              }}
            >
              {ID_INFO[i].title}
            </Pill>
          ))}
        </PillRow>
      )}
      <Scene camera={{ position: [0, 6.5, 4.5], fov: 45 }} target={[0, 0, 0.2]} bg="#F5F3FF">
        <Floor color="#EDE9FE" />
        <group position={[off, 0.01, off]}>
          {tiles.map((t, i) => (
            <Tile key={`${id}-${i}`} w={t.w} d={t.d} color={t.c} position={t.p} label={t.l} lift={t.lift} />
          ))}
        </group>
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="a" value={a} min={3} max={8} onChange={setA} />
        <ValueSlider label="b" value={b} min={1} max={4} onChange={setB} />
        <div className="flex flex-wrap items-center gap-2">
          <CheckButton onClick={() => setSplit((s) => !s)}>{split ? "Join the pieces" : "Split the pieces"}</CheckButton>
          <Readout label={ID_INFO[id].title} value={`= ${ID_INFO[id].formula}`} />
        </div>
        <Note>
          With a = {a}, b = {bb}: {id === "square_sum" ? `(${a} + ${bb})²` : id === "square_diff" ? `(${a} − ${bb})²` : `(${a} + ${bb})(${a} − ${bb})`} = {value}, and {rhs} = {value}.
        </Note>
      </InfoBar>
    </>
  );
}

type AlgRound = { kind: "expand" | "factor"; p: number; q: number };
function AlgebraGame({ meta, config, onScore }: GameProps<"algebra">) {
  return (
    <Game3DShell meta={meta} icon={Grid3x3} onScore={onScore}>
      {(api) => <AlgebraPlay api={api} kinds={(config as Extract<GameConfig, { engine: "algebra" }>).kinds} />}
    </Game3DShell>
  );
}

function AlgebraPlay({ api, kinds }: { api: GameApi; kinds: ("expand" | "factor")[] }) {
  const [rounds] = useState<AlgRound[]>(() => Array.from({ length: 10 }, (_, i) => ({ kind: kinds[i % kinds.length]!, p: rnd(1, 5), q: rnd(1, 5) })));
  const r = rounds[api.round % 10]!;
  const [u, setU] = useState(1);
  const [v, setV] = useState(1);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setU(1);
    setV(1);
  }, [api.round]);
  const B = r.p + r.q;
  const Cn = r.p * r.q;
  const show = r.kind === "expand" ? { p: r.p, q: r.q } : { p: u, q: v };
  const prompt = r.kind === "expand" ? `Expand (x + ${r.p})(x + ${r.q}) = x² + __x + __` : `Factorise x² + ${B}x + ${Cn} = (x + __)(x + __)`;
  const check = () => {
    if (api.locked) return;
    const ok = r.kind === "expand" ? u === B && v === Cn : (u === r.p && v === r.q) || (u === r.q && v === r.p);
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.kind === "expand" ? `(x + ${r.p})(x + ${r.q}) = x² + ${B}x + ${Cn}: count ${B} strips and ${Cn} small squares.` : `x² + ${B}x + ${Cn} = (x + ${r.p})(x + ${r.q}), because ${r.p} + ${r.q} = ${B} and ${r.p} × ${r.q} = ${Cn}.`);
  };
  const X = 2.2;
  const tiles: { w: number; d: number; c: string; p: V3; l?: string }[] = [{ w: X, d: X, c: C.blue, p: [0, 0, 0], l: "x²" }];
  for (let i = 0; i < show.p; i++) tiles.push({ w: U, d: X, c: C.green, p: [X + i * U, 0, 0], l: "x" });
  for (let j = 0; j < show.q; j++) tiles.push({ w: X, d: U, c: C.green, p: [0, 0, X + j * U] });
  for (let i = 0; i < show.p; i++) for (let j = 0; j < show.q; j++) tiles.push({ w: U, d: U, c: C.amber, p: [X + i * U, 0, X + j * U] });
  const off = -(X + 2.5 * U) / 2;
  return (
    <>
      <Scene camera={{ position: [0, 7, 4.8], fov: 46 }} target={[0, 0, 0.6]} bg="#F5F3FF" overlay={<PromptCard text={prompt} />}>
        <Floor color="#EDE9FE" />
        <group position={[off, 0.01, off]}>
          {tiles.map((t, i) => (
            <Tile key={i} w={t.w} d={t.d} color={t.c} position={t.p} label={t.l} />
          ))}
          <Label text={`x + ${show.p}`} width={1.2} height={0.35} position={[(X + show.p * U) / 2, 0.05, -0.35]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
          <Label text={`x + ${show.q}`} width={1.2} height={0.35} position={[-0.5, 0.05, (X + show.q * U) / 2]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} bg="transparent" fg={C.ink} />
        </group>
        <Burst trigger={boom} position={[0, 1.5, 0]} />
      </Scene>
      <Controls>
        {r.kind === "expand" ? (
          <>
            <ValueSlider label="x coefficient" value={u} min={1} max={12} onChange={setU} format={(n) => `${n}x`} />
            <ValueSlider label="Constant" value={v} min={1} max={30} onChange={setV} />
          </>
        ) : (
          <>
            <ValueSlider label="First number" value={u} min={1} max={6} onChange={setU} format={(n) => `x + ${n}`} />
            <ValueSlider label="Second number" value={v} min={1} max={6} onChange={setV} format={(n) => `x + ${n}`} />
          </>
        )}
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Power builder: build aⁿ out of cubes; use index laws and roots.
// ═════════════════════════════════════════════════════════════════════
type PowRound = { prompt: string; base: number | null; exp: number | null; answer: [number, number]; why: string };
function makePowers(level: 1 | 2): PowRound[] {
  const make = (): PowRound => {
    const t = pickOne(level === 1 ? ["value", "product", "quotient", "power", "zero", "value"] : ["product", "quotient", "power", "cube", "square", "negative"]);
    const a = pickOne([2, 3, 4, 5]);
    switch (t) {
      case "product": {
        const m = rnd(1, 3);
        const n = rnd(1, 3);
        return { prompt: `${a}${sup(m)} × ${a}${sup(n)} = ${a}^?`, base: a, exp: null, answer: [a, m + n], why: `Add the indices: ${a}${sup(m)} × ${a}${sup(n)} = ${a}${sup(m + n)}.` };
      }
      case "quotient": {
        const n = rnd(1, 3);
        const m = n + rnd(1, 3);
        return { prompt: `${a}${sup(m)} ÷ ${a}${sup(n)} = ${a}^?`, base: a, exp: null, answer: [a, m - n], why: `Subtract the indices: ${m} − ${n} = ${m - n}.` };
      }
      case "power": {
        const m = rnd(1, 2);
        const n = rnd(2, 3);
        const b = m * n > 4 ? 2 : a;
        return { prompt: `(${b}${sup(m)})${sup(n)} = ${b}^?`, base: b, exp: null, answer: [b, m * n], why: `Multiply the indices: ${m} × ${n} = ${m * n}.` };
      }
      case "zero": {
        const m = rnd(2, 4);
        return { prompt: `${a}${sup(m)} ÷ ${a}${sup(m)} = ${a}^?`, base: a, exp: null, answer: [a, 0], why: `${m} − ${m} = 0, and anything divided by itself is 1, so ${a}⁰ = 1.` };
      }
      case "negative": {
        const n = rnd(1, 3);
        return { prompt: `${a}${sup(-n)} = 1 ÷ ${a}^?`, base: a, exp: null, answer: [a, n], why: `A negative index means the reciprocal: ${a}${sup(-n)} = 1/${a}${sup(n)}.` };
      }
      case "cube": {
        const s = rnd(2, 6);
        return { prompt: `Build a cube from ${s ** 3} small cubes. Side = ∛${s ** 3} = ?`, base: null, exp: 3, answer: [s, 3], why: `${s} × ${s} × ${s} = ${s ** 3}, so ∛${s ** 3} = ${s}.` };
      }
      case "square": {
        const s = rnd(3, 9);
        return { prompt: `Make a square from ${s * s} tiles. Side = √${s * s} = ?`, base: null, exp: 2, answer: [s, 2], why: `${s} × ${s} = ${s * s}, so √${s * s} = ${s}.` };
      }
      default: {
        const n = rnd(2, a === 2 ? 6 : 3);
        return { prompt: `Write ${a ** n} as a power of ${a}`, base: a, exp: null, answer: [a, n], why: `${a ** n} = ${Array(n).fill(a).join(" × ")} = ${a}${sup(n)}.` };
      }
    }
  };
  return Array.from({ length: 10 }, make);
}

export function Powers({ meta, config, onScore }: GameProps<"powers">) {
  return (
    <Game3DShell meta={meta} icon={Blocks} onScore={onScore}>
      {(api) => <PowersPlay api={api} level={(config as Extract<GameConfig, { engine: "powers" }>).level} />}
    </Game3DShell>
  );
}

function PowersPlay({ api, level }: { api: GameApi; level: 1 | 2 }) {
  const [rounds] = useState(() => makePowers(level));
  const r = rounds[api.round % 10]!;
  const [base, setBase] = useState(2);
  const [exp, setExp] = useState(1);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setBase(r.base ?? 2);
    setExp(r.exp ?? 1);
  }, [api.round, r]);
  const value = base ** exp;
  const check = () => {
    if (api.locked) return;
    const ok = base === r.answer[0] && exp === r.answer[1];
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <Scene camera={{ position: [5, 6, 8], fov: 45 }} target={[0, 1.2, 0]} bg="#FEF9C3" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#FEF08A" />
        <PowerCubes base={base} exp={exp} />
        <Label text={`${base}${sup(exp)} = ${value}`} width={2.4} height={0.5} position={[0, 0.05, 3]} rotation={[-Math.PI / 2, 0, 0]} bg="#FFFFFF" fg={C.ink} />
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <Controls>
        <ValueSlider label="Base" value={base} min={2} max={9} onChange={setBase} disabled={r.base !== null} />
        <ValueSlider label="Index (power)" value={exp} min={0} max={8} onChange={setExp} disabled={r.exp !== null} />
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

/** aⁿ drawn as unit cubes: a row, a square, a cube, then copies of the cube. */
function PowerCubes({ base, exp }: { base: number; exp: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const positions = useMemo(() => {
    const out: V3[] = [];
    const total = base ** exp;
    if (total > 1500) return out;
    const s = Math.min(0.42, 4 / Math.max(base, 1) / Math.max(1, Math.ceil(Math.sqrt(base ** Math.max(0, exp - 3)))));
    const cubes = exp <= 3 ? 1 : base ** (exp - 3);
    const per = Math.ceil(Math.sqrt(cubes));
    const block = base * s + s;
    for (let k = 0; k < cubes; k++) {
      const ox = (k % per) * block - ((per - 1) * block) / 2;
      const oz = Math.floor(k / per) * block - ((per - 1) * block) / 2;
      const nx = exp >= 1 ? base : 1;
      const nz = exp >= 2 ? base : 1;
      const ny = exp >= 3 ? base : 1;
      for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) out.push([ox + (x - (nx - 1) / 2) * s, s / 2 + y * s, oz + (z - (nz - 1) / 2) * s]);
    }
    return out.slice(0, 1500);
  }, [base, exp]);
  const size = positions.length > 1 ? Math.abs(positions[1]![0] - positions[0]![0]) || Math.abs(positions[1]![1] - positions[0]![1]) || 0.4 : 0.5;
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    positions.forEach((p, i) => {
      o.position.set(...p);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(BRIGHT_CUBE[Math.floor(i / Math.max(1, positions.length / 6)) % BRIGHT_CUBE.length]!));
    });
    m.count = positions.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [positions]);
  if (!positions.length) return <Label text="Too many cubes to show!" width={3} height={0.6} position={[0, 1, 0]} bg="#FFFFFF" fg={C.ink} />;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 1500]} castShadow>
      <boxGeometry args={[size * 0.92, size * 0.92, size * 0.92]} />
      <meshStandardMaterial />
    </instancedMesh>
  );
}
const BRIGHT_CUBE = [C.orange, C.sky, C.green, C.pink, C.amber, C.purple];

