"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Blocks as BlocksIcon, Box as BoxIcon, Grid3x3, Minus, PieChart, Plus, RotateCcw, Rabbit, Repeat } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { numberName, type SimConfig, type SolidName } from "@/lib/activities3d/types";
import { SimShell, SpeakButton, speak, type ActivityProps } from "@/components/activities/kit";
import { Chip, InfoBar } from "./sims-a";
import { Burst, C, damp, Label, Scene, Tree } from "./three-kit";

type Props<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;
type V3 = [number, number, number];

/** Small stepper: − value + */
function Stepper({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl bg-[#FFF7ED] px-2 py-1 ring-1 ring-[#FED7AA]">
      <span className="px-1 text-xs font-bold text-[#57534E]">{label}</span>
      <button type="button" aria-label={`Less ${label}`} onClick={() => onChange(Math.max(min, value - 1))} className="flex size-8 items-center justify-center rounded-lg bg-white shadow-sm">
        <Minus className="size-4" />
      </button>
      <span className="w-7 text-center text-lg font-bold tabular-nums">{value}</span>
      <button type="button" aria-label={`More ${label}`} onClick={() => onChange(Math.min(max, value + 1))} className="flex size-8 items-center justify-center rounded-lg bg-white shadow-sm">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/** Scales its children in from zero when mounted. */
function PopIn({ children, position, delay = 0 }: { children: ReactNode; position?: V3; delay?: number }) {
  const ref = useRef<THREE.Group>(null);
  const age = useRef(-delay);
  useFrame((_, dt) => {
    age.current += dt;
    if (ref.current) ref.current.scale.setScalar(age.current < 0 ? 0.001 : damp(ref.current.scale.x, 1, 12, dt));
  });
  return (
    <group ref={ref} position={position} scale={0.001}>
      {children}
    </group>
  );
}

/** Eases the camera to a new position when the scene size changes. */
function CameraRig({ position, target }: { position: V3; target: V3 }) {
  const { camera } = useThree();
  useFrame((_, dt) => {
    camera.position.x = damp(camera.position.x, position[0], 4, dt);
    camera.position.y = damp(camera.position.y, position[1], 4, dt);
    camera.position.z = damp(camera.position.z, position[2], 4, dt);
    camera.lookAt(...target);
  });
  return null;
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
// Shapes: spin solid shapes, count faces, edges and corners.
// ═════════════════════════════════════════════════════════════════════
type Solid = { name: string; faces: string; edges: number; corners: number; note: string; examples: string; color: string; geo: () => THREE.BufferGeometry; tips?: V3[] };
const SOLIDS: Record<SolidName, Solid> = {
  cube: { name: "Cube", faces: "6 flat faces", edges: 12, corners: 8, note: "All 6 faces are equal squares.", examples: "dice, ice cube, gift box", color: C.orange, geo: () => new THREE.BoxGeometry(2, 2, 2) },
  cuboid: { name: "Cuboid", faces: "6 flat faces", edges: 12, corners: 8, note: "Its faces are rectangles.", examples: "brick, book, lunch box", color: C.green, geo: () => new THREE.BoxGeometry(3, 1.5, 1.6) },
  sphere: { name: "Sphere", faces: "1 curved surface", edges: 0, corners: 0, note: "Round everywhere. It rolls in every direction.", examples: "ball, orange, globe", color: C.sky, geo: () => new THREE.SphereGeometry(1.4, 48, 32) },
  cylinder: { name: "Cylinder", faces: "2 flat faces and 1 curved surface", edges: 2, corners: 0, note: "It rolls on its curved side and slides on a flat face.", examples: "can, pipe, drum", color: C.pink, geo: () => new THREE.CylinderGeometry(1.1, 1.1, 2.4, 48) },
  cone: { name: "Cone", faces: "1 flat face and 1 curved surface", edges: 1, corners: 1, note: "It has one pointed corner on top.", examples: "ice-cream cone, birthday cap, carrot", color: C.amber, geo: () => new THREE.ConeGeometry(1.3, 2.6, 48), tips: [[0, 1.3, 0]] },
  pyramid: { name: "Square pyramid", faces: "5 flat faces", edges: 8, corners: 5, note: "A square base and 4 triangle faces that meet at the top.", examples: "the pyramids of Egypt, a tent top", color: C.purple, geo: () => new THREE.ConeGeometry(1.7, 2.4, 4, 1).rotateY(Math.PI / 4) },
  prism: { name: "Triangular prism", faces: "5 flat faces", edges: 9, corners: 6, note: "2 triangle ends and 3 rectangle sides.", examples: "a tent, a hut roof", color: C.red, geo: () => new THREE.CylinderGeometry(1.3, 1.3, 2.8, 3, 1).rotateZ(Math.PI / 2) },
};

export function Shapes({ meta, config, onComplete }: Props<"shapes">) {
  return (
    <SimShell
      meta={meta}
      icon={BoxIcon}
      onComplete={onComplete}
      goals={[
        { id: "all", label: `Look at all ${config.shapes.length} shapes` },
        { id: "edges", label: "Show the edges of a shape" },
        { id: "corners", label: "Show the corners of a shape" },
      ]}
    >
      {(mark) => <ShapesLab shapes={config.shapes} mark={mark} />}
    </SimShell>
  );
}

function ShapesLab({ shapes, mark }: { shapes: SolidName[]; mark: (id: string) => void }) {
  const [cur, setCur] = useState<SolidName>(shapes[0]!);
  const [seen, setSeen] = useState<SolidName[]>([shapes[0]!]);
  const [edges, setEdges] = useState(false);
  const [corners, setCorners] = useState(false);
  const s = SOLIDS[cur];
  const choose = (n: SolidName) => {
    setCur(n);
    const next = seen.includes(n) ? seen : [...seen, n];
    setSeen(next);
    if (shapes.every((x) => next.includes(x))) mark("all");
    speak(SOLIDS[n].name);
  };
  const say = `${s.name}. It has ${s.faces}, ${s.edges} edges and ${s.corners} corners. ${s.note} Examples: ${s.examples}.`;
  return (
    <>
      <Scene camera={{ position: [0, 3.2, 8], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF4E6" controls={{ minDistance: 5, maxDistance: 12 }}>
        <ShapeWorld solid={s} showEdges={edges} showCorners={corners} />
      </Scene>
      <InfoBar>
        <div className="flex w-full flex-wrap gap-2">
          {shapes.map((n) => (
            <Chip key={n} onClick={() => choose(n)} active={cur === n}>
              {SOLIDS[n].name}
            </Chip>
          ))}
        </div>
        <div className="flex w-full flex-wrap gap-2">
          <Chip
            onClick={() => {
              setEdges((e) => !e);
              mark("edges");
            }}
            active={edges}
          >
            Edges
          </Chip>
          <Chip
            onClick={() => {
              setCorners((c) => !c);
              mark("corners");
            }}
            active={corners}
          >
            Corners
          </Chip>
        </div>
        <p className="mr-auto text-sm sm:text-base">
          <span className="font-bold text-[#EA580C]">{s.name}:</span> {s.faces} · {s.edges} edges · {s.corners} corners. {s.note}{" "}
          <span className="text-[#57534E]">Like: {s.examples}.</span>
        </p>
        <SpeakButton text={say} className="bg-[#FFEDD5]" />
      </InfoBar>
    </>
  );
}

function Rod({ a, b, color, r = 0.05 }: { a: THREE.Vector3; b: THREE.Vector3; color: string; r?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const dir = new THREE.Vector3().subVectors(b, a);
    return {
      pos: new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
      len: dir.length(),
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 6]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function ShapeWorld({ solid, showEdges, showCorners }: { solid: Solid; showEdges: boolean; showCorners: boolean }) {
  const spin = useRef<THREE.Group>(null);
  const geo = useMemo(() => solid.geo(), [solid]);
  const { segs, points } = useMemo(() => {
    const eg = new THREE.EdgesGeometry(geo, 30);
    const p = eg.getAttribute("position");
    const segs: [THREE.Vector3, THREE.Vector3][] = [];
    const map = new Map<string, THREE.Vector3>();
    for (let i = 0; i < p.count; i += 2) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i);
      const b = new THREE.Vector3().fromBufferAttribute(p, i + 1);
      segs.push([a, b]);
      for (const v of [a, b]) map.set(`${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`, v);
    }
    const curved = solid.edges !== segs.length;
    const points = solid.tips ? solid.tips.map((t) => new THREE.Vector3(...t)) : curved ? [] : [...map.values()];
    return { segs, points };
  }, [geo, solid]);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.5;
  });
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <cylinderGeometry args={[2.4, 2.6, 0.3, 48]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <group ref={spin} position={[0, 1.8, 0]} rotation={[0.25, 0, 0]}>
        <mesh geometry={geo} castShadow>
          <meshStandardMaterial color={solid.color} roughness={0.35} transparent opacity={showEdges || showCorners ? 0.75 : 1} />
        </mesh>
        {showEdges && segs.map(([a, b], i) => <Rod key={i} a={a} b={b} color={C.ink} r={segs.length > 20 ? 0.035 : 0.05} />)}
        {showCorners &&
          points.map((p, i) => (
            <mesh key={i} position={p}>
              <sphereGeometry args={[0.14, 16, 12]} />
              <meshStandardMaterial color={C.yellow} emissive={C.yellow} emissiveIntensity={0.5} />
            </mesh>
          ))}
      </group>
      <Tree position={[-5, 0, -3]} scale={1.4} />
      <Tree position={[5, 0, -3]} scale={1.5} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Blocks: base-ten blocks for place value.
// ═════════════════════════════════════════════════════════════════════
const gridCache = new Map<string, THREE.CanvasTexture>();
function gridTexture(cols: number, rows: number, color: string) {
  const key = `${cols}x${rows}${color}`;
  const hit = gridCache.get(key);
  if (hit) return hit;
  const cell = 24;
  const c = document.createElement("canvas");
  c.width = cols * cell;
  c.height = rows * cell;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cell, 0);
    ctx.lineTo(x * cell, c.height);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * cell);
    ctx.lineTo(c.width, y * cell);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  gridCache.set(key, t);
  return t;
}

const U = 0.26; // size of one unit cube
type Place = "th" | "h" | "t" | "o";
const PLACE_INFO: Record<Place, { name: string; value: number; color: string }> = {
  th: { name: "Thousands", value: 1000, color: C.purple },
  h: { name: "Hundreds", value: 100, color: C.green },
  t: { name: "Tens", value: 10, color: C.orange },
  o: { name: "Ones", value: 1, color: C.sky },
};

export function Blocks({ meta, config, onComplete }: Props<"blocks">) {
  return (
    <SimShell
      meta={meta}
      icon={BlocksIcon}
      onComplete={onComplete}
      goals={[...config.targets.map((n) => ({ id: `t${n}`, label: `Build the number ${n}` })), { id: "trade", label: "Trade 10 ones for 1 ten" }]}
    >
      {(mark) => <BlocksLab places={config.places} targets={config.targets} mark={mark} />}
    </SimShell>
  );
}

function BlocksLab({ places, targets, mark }: { places: 2 | 3 | 4; targets: number[]; mark: (id: string) => void }) {
  const cols = (["th", "h", "t", "o"] as Place[]).slice(4 - places);
  const [n, setN] = useState<Record<Place, number>>({ th: 0, h: 0, t: 1, o: 3 });
  const [boom, setBoom] = useState(0);
  const value = cols.reduce((s, p) => s + n[p] * PLACE_INFO[p].value, 0);
  const target = targets.find((t) => t === value);
  useEffect(() => {
    if (target !== undefined && cols.every((p) => n[p] <= 9)) {
      mark(`t${target}`);
      setBoom((b) => b + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const set = (p: Place, v: number) => setN((s) => ({ ...s, [p]: v }));
  const trade = (from: Place, to: Place) => {
    setN((s) => ({ ...s, [from]: s[from] - 10, [to]: s[to] + 1 }));
    if (from === "o") mark("trade");
    speak(`10 ${PLACE_INFO[from].name.toLowerCase()} make 1 ${PLACE_INFO[to].name.toLowerCase().replace(/s$/, "")}`);
  };
  const expanded = cols
    .map((p) => n[p] * PLACE_INFO[p].value)
    .filter((v) => v > 0)
    .join(" + ");
  return (
    <>
      <Scene camera={{ position: [0, 4 + cols.length, 4.5 + cols.length * 1.5], fov: 45 }} target={[0, 0.5, -0.3]} bg="#FFF4E6">
        <BlocksWorld cols={cols} n={n} />
        <Burst trigger={boom} position={[0, 2.5, 0]} />
      </Scene>
      <InfoBar>
        <div className="flex w-full flex-wrap gap-2">
          {cols.map((p) => (
            <Stepper key={p} label={PLACE_INFO[p].name} value={n[p]} min={0} max={p === "o" || p === "t" ? 19 : 9} onChange={(v) => set(p, v)} />
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2">
          <p className="mr-auto text-sm sm:text-base">
            <span className="text-2xl font-bold text-[#EA580C] tabular-nums">{value}</span>{" "}
            {value > 0 && (
              <>
                = {expanded} · <span className="font-semibold">{numberName(value)}</span>
              </>
            )}
          </p>
          <SpeakButton text={value > 0 ? `${value}. ${numberName(value)}` : "zero"} className="bg-[#FFEDD5]" />
          {n.o >= 10 && (
            <Chip onClick={() => trade("o", "t")} active>
              <Repeat className="size-4" /> 10 ones → 1 ten
            </Chip>
          )}
          {n.t >= 10 && cols.includes("h") && (
            <Chip onClick={() => trade("t", "h")} active>
              <Repeat className="size-4" /> 10 tens → 1 hundred
            </Chip>
          )}
        </div>
        <span className="w-full text-xs text-[#78716C]">Targets: {targets.join(", ")}. Tip: digits show how many of each block. The place gives the value.</span>
      </InfoBar>
    </>
  );
}

function BlocksWorld({ cols, n }: { cols: Place[]; n: Record<Place, number> }) {
  const span = 2.7;
  const x0 = -((cols.length - 1) * span) / 2;
  const tex = {
    o: gridTexture(1, 1, PLACE_INFO.o.color),
    t: gridTexture(1, 10, PLACE_INFO.t.color),
    h: gridTexture(10, 10, PLACE_INFO.h.color),
    th: gridTexture(10, 10, PLACE_INFO.th.color),
  };
  return (
    <group>
      <Floor />
      {cols.map((p, ci) => {
        const x = x0 + ci * span;
        const count = n[p];
        return (
          <group key={p} position={[x, 0, 0]}>
            <mesh position={[0, 0.03, 0]} receiveShadow>
              <boxGeometry args={[span - 0.2, 0.06, 3.6]} />
              <meshStandardMaterial color={ci % 2 ? "#FFFBEB" : "#FFF7ED"} />
            </mesh>
            <Label text={`${PLACE_INFO[p].name}: ${count}`} width={2.3} height={0.5} position={[0, 0.08, 1.95]} rotation={[-Math.PI / 2.6, 0, 0]} bg={PLACE_INFO[p].color} fg="#FFFFFF" />
            {Array.from({ length: count }, (_, i) => {
              if (p === "o") {
                const row = Math.floor(i / 5);
                const col = i % 5;
                return (
                  <PopIn key={i} position={[(col - 2) * (U + 0.08), U / 2 + 0.06, -1.2 + row * (U + 0.1)]}>
                    <mesh castShadow>
                      <boxGeometry args={[U, U, U]} />
                      <meshStandardMaterial map={tex.o} />
                    </mesh>
                  </PopIn>
                );
              }
              if (p === "t") {
                const row = Math.floor(i / 10);
                const col = i % 10;
                return (
                  <PopIn key={i} position={[(col - 4.5) * (U + 0.02), (U * 10) / 2 + 0.06, -1.3 + row * 0.5]}>
                    <mesh castShadow>
                      <boxGeometry args={[U, U * 10, U]} />
                      <meshStandardMaterial map={tex.t} />
                    </mesh>
                  </PopIn>
                );
              }
              if (p === "h") {
                return (
                  <PopIn key={i} position={[0, 0.06 + U / 2 + i * (U + 0.02), -0.2]}>
                    <mesh castShadow>
                      <boxGeometry args={[U * 10, U, U * 10]} />
                      <meshStandardMaterial map={tex.h} />
                    </mesh>
                  </PopIn>
                );
              }
              const s = 0.78;
              return (
                <PopIn key={i} position={[((i % 3) - 1) * (s + 0.06), 0.06 + s / 2, -1 + Math.floor(i / 3) * (s + 0.06)]}>
                  <mesh castShadow>
                    <boxGeometry args={[s, s, s]} />
                    <meshStandardMaterial map={tex.th} />
                  </mesh>
                </PopIn>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Hopper: a frog hops along a 3D number line.
// ═════════════════════════════════════════════════════════════════════
const GAP = 0.62;

export function Hopper({ meta, config, onComplete }: Props<"hopper">) {
  return (
    <SimShell meta={meta} icon={Rabbit} onComplete={onComplete} goals={config.tasks.map((t, i) => ({ id: `k${i}`, label: t.label }))}>
      {(mark) => <HopperLab config={config} mark={mark} />}
    </SimShell>
  );
}

function HopperLab({ config, mark }: { config: Props<"hopper">["config"]; mark: (id: string) => void }) {
  const [start, setStart] = useState(config.tasks[0]?.start ?? 0);
  const [step, setStep] = useState(config.steps[0] ?? 1);
  const [path, setPath] = useState<number[]>([config.tasks[0]?.start ?? 0]);
  const pos = path[path.length - 1]!;
  const [boom, setBoom] = useState(0);

  const reset = (s = start) => {
    setStart(s);
    setPath([s]);
  };
  const hop = () => {
    const next = pos + step;
    if (next < 0 || next > config.max) return;
    const p = [...path, next];
    setPath(p);
    speak(String(next));
    config.tasks.forEach((t, i) => {
      if (t.start === p[0] && t.step === step && next === t.target && p.every((v, k) => k === 0 || v - p[k - 1]! === step)) {
        mark(`k${i}`);
        setBoom((b) => b + 1);
      }
    });
  };
  const chooseStep = (s: number) => {
    setStep(s);
    setPath([pos]);
    setStart(pos);
  };
  const sentence =
    path.length > 1
      ? step > 0
        ? `${path[0]} ${Array(path.length - 1).fill(`+ ${step}`).join(" ")} = ${pos}`
        : `${path[0]} ${Array(path.length - 1).fill(`− ${-step}`).join(" ")} = ${pos}`
      : `Start at ${pos}`;
  return (
    <>
      <Scene camera={{ position: [0, 3.4, 7], fov: 45 }} target={[0, 0.6, 0]} bg="#E0F2FE">
        <HopperWorld max={config.max} path={path} />
        <Burst trigger={boom} position={[(pos - config.max / 2) * GAP, 1.5, 0]} />
      </Scene>
      <InfoBar>
        <Stepper label="Start" value={start} min={0} max={config.max} onChange={(v) => reset(v)} />
        <div className="flex flex-wrap gap-1.5">
          {config.steps.map((s) => (
            <Chip key={s} onClick={() => chooseStep(s)} active={step === s}>
              {s > 0 ? `+${s}` : `−${-s}`}
            </Chip>
          ))}
        </div>
        <Chip onClick={hop} active>
          <Rabbit className="size-4" /> Hop
        </Chip>
        <Chip onClick={() => reset()}>
          <RotateCcw className="size-4" /> Back to start
        </Chip>
        <p className="w-full text-sm font-semibold sm:text-base">
          <span className="text-[#EA580C]">{sentence}</span>
          {path.length > 2 && <span className="ml-2 text-[#57534E]">Numbers visited: {path.join(", ")}</span>}
        </p>
      </InfoBar>
    </>
  );
}

function HopperWorld({ max, path }: { max: number; path: number[] }) {
  const frog = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const from = useRef(path[0]!);
  const to = useRef(path[path.length - 1]!);
  const prog = useRef(1);
  const xOf = (n: number) => (n - max / 2) * GAP;
  useEffect(() => {
    from.current = frog.current ? frog.current.position.x / GAP + max / 2 : path[0]!;
    to.current = path[path.length - 1]!;
    prog.current = 0;
  }, [path, max]);
  useFrame((_, dt) => {
    const f = frog.current;
    if (!f) return;
    prog.current = Math.min(1, prog.current + dt * 2.2);
    const p = prog.current;
    const x = THREE.MathUtils.lerp(xOf(from.current), xOf(to.current), p);
    const height = Math.min(2.2, 0.6 + Math.abs(to.current - from.current) * 0.12);
    f.position.set(x, 0.35 + Math.sin(Math.PI * p) * height, 0);
    f.rotation.y = to.current >= from.current ? Math.PI / 2 : -Math.PI / 2;
    camera.position.x = damp(camera.position.x, x, 3, dt);
    camera.lookAt(camera.position.x, 0.6, 0);
  });
  const visited = new Set(path);
  return (
    <group>
      <Floor color="#86EFAC" />
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[max * GAP + 1.2, 0.16, 0.5]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      {Array.from({ length: max + 1 }, (_, n) => (
        <group key={n} position={[xOf(n), 0, 0]}>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[0.05, 0.2, 0.55]} />
            <meshStandardMaterial color={visited.has(n) ? C.orange : C.ink} />
          </mesh>
          <Label
            text={String(n)}
            width={0.52}
            height={0.4}
            position={[0, 0.2, 0.62]}
            rotation={[-Math.PI / 2.5, 0, 0]}
            bg={visited.has(n) ? C.orange : "#FFFFFF"}
            fg={visited.has(n) ? "#FFFFFF" : C.ink}
          />
        </group>
      ))}
      {Array.from({ length: Math.ceil(max / 6) }, (_, i) => (
        <Tree key={i} position={[xOf(i * 6 + 2), 0, -2.6 - (i % 2)]} scale={1 + (i % 3) * 0.2} color={i % 2 ? "#16A34A" : C.green} />
      ))}
      <group ref={frog} position={[xOf(path[0]!), 0.35, 0]}>
        <mesh castShadow scale={[1, 0.8, 1.2]}>
          <sphereGeometry args={[0.3, 24, 16]} />
          <meshStandardMaterial color={C.green} />
        </mesh>
        {[-0.12, 0.12].map((x) => (
          <group key={x} position={[x, 0.22, 0.18]}>
            <mesh>
              <sphereGeometry args={[0.09, 12, 10]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
              <sphereGeometry args={[0.045, 10, 8]} />
              <meshStandardMaterial color={C.ink} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Arrays: rows × columns, or share items equally on plates.
// ═════════════════════════════════════════════════════════════════════
export function Arrays({ meta, config, onComplete }: Props<"arrays">) {
  const goals =
    config.mode === "multiply"
      ? [...config.tasks.map(([r, c]) => ({ id: `${r}x${c}`, label: `Make ${r} rows of ${c}` })), { id: "turn", label: "Turn an array around" }]
      : config.tasks.map(([n, k]) => ({ id: `${n}/${k}`, label: `Share ${n} laddoos on ${k} plates` }));
  return (
    <SimShell meta={meta} icon={Grid3x3} onComplete={onComplete} goals={goals}>
      {(mark) => (config.mode === "multiply" ? <MultiplyLab mark={mark} /> : <ShareLab mark={mark} />)}
    </SimShell>
  );
}

function MultiplyLab({ mark }: { mark: (id: string) => void }) {
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(3);
  useEffect(() => mark(`${rows}x${cols}`), [rows, cols, mark]);
  const product = rows * cols;
  const d = 3.2 + Math.max(rows, cols) * 0.7;
  return (
    <>
      <Scene camera={{ position: [0, d * 1.05, d * 0.95], fov: 45 }} target={[0, 0, 0]} bg="#FFF4E6">
        <CameraRig position={[0, d * 1.05, d * 0.95]} target={[0, 0, 0]} />
        <Floor />
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[cols * 0.75 + 0.6, 0.06, rows * 0.75 + 0.6]} />
          <meshStandardMaterial color={C.cream} />
        </mesh>
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => (
            <PopIn key={`${r}-${c}-${rows}-${cols}`} delay={(r * cols + c) * 0.02} position={[(c - (cols - 1) / 2) * 0.75, 0.3, (r - (rows - 1) / 2) * 0.75]}>
              <mesh castShadow>
                <sphereGeometry args={[0.27, 20, 14]} />
                <meshStandardMaterial color={r % 2 ? C.orange : C.green} roughness={0.35} />
              </mesh>
            </PopIn>
          )),
        )}
        {Array.from({ length: rows }, (_, r) => (
          <Label key={r} text={`row ${r + 1}`} width={0.9} height={0.32} position={[-(cols * 0.75) / 2 - 0.75, 0.08, (r - (rows - 1) / 2) * 0.75]} rotation={[-Math.PI / 2, 0, 0]} bg={C.ink} fg="#FFFFFF" />
        ))}
      </Scene>
      <InfoBar>
        <Stepper label="Rows" value={rows} min={1} max={10} onChange={setRows} />
        <Stepper label="In each row" value={cols} min={1} max={10} onChange={setCols} />
        <Chip
          onClick={() => {
            setRows(cols);
            setCols(rows);
            mark("turn");
          }}
        >
          <Repeat className="size-4" /> Turn it around
        </Chip>
        <p className="w-full text-sm sm:text-base">
          <span className="text-xl font-bold text-[#EA580C]">
            {rows} × {cols} = {product}
          </span>{" "}
          <span className="text-[#57534E]">
            ({Array(rows).fill(cols).join(" + ")} = {product})
          </span>
        </p>
        <SpeakButton text={`${rows} rows of ${cols} make ${product}. ${rows} times ${cols} is ${product}.`} className="bg-[#FFEDD5]" />
      </InfoBar>
    </>
  );
}

function ShareLab({ mark }: { mark: (id: string) => void }) {
  const [total, setTotal] = useState(12);
  const [plates, setPlates] = useState(3);
  const [shared, setShared] = useState(0);
  const [run, setRun] = useState(0);
  const q = Math.floor(total / plates);
  const r = total % plates;
  const sharing = run > 0 && shared < q * plates;
  useEffect(() => {
    if (run === 0) return;
    if (shared >= q * plates) {
      mark(`${total}/${plates}`);
      speak(`${total} shared equally on ${plates} plates is ${q} each${r ? `, with ${r} left over` : ""}.`);
      return;
    }
    const t = setTimeout(() => setShared((s) => s + 1), 220);
    return () => clearTimeout(t);
  }, [shared, run, q, plates, total, r, mark]);
  const change = (fn: () => void) => {
    fn();
    setShared(0);
    setRun(0);
  };
  const plateXZ = (k: number): [number, number] => {
    const perRow = Math.min(plates, 4);
    const row = Math.floor(k / 4);
    const inRow = row === Math.floor((plates - 1) / 4) ? plates - row * 4 : perRow;
    return [((k % 4) - (inRow - 1) / 2) * 2.1, -1.4 - row * 2];
  };
  return (
    <>
      <Scene camera={{ position: [0, 6.4, 6], fov: 45 }} target={[0, 0, -0.6]} bg="#FFF4E6">
        <Floor />
        {Array.from({ length: plates }, (_, k) => {
          const [x, z] = plateXZ(k);
          return (
            <group key={k} position={[x, 0, z]}>
              <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
                <cylinderGeometry args={[0.9, 0.75, 0.12, 32]} />
                <meshStandardMaterial color="#FFFFFF" />
              </mesh>
              <Label text={`${Math.min(q, Math.floor(shared / plates) + (k < shared % plates ? 1 : 0))}`} width={0.5} height={0.4} position={[0, 0.14, 1.15]} rotation={[-Math.PI / 2, 0, 0]} bg={C.ink} fg="#FFFFFF" />
            </group>
          );
        })}
        {Array.from({ length: total }, (_, i) => {
          const onPlate = i < shared;
          const k = i % plates;
          const slot = Math.floor(i / plates);
          const [px, pz] = plateXZ(k);
          const target: V3 = onPlate
            ? [px + ((slot % 3) - 1) * 0.42, 0.32 + Math.floor(slot / 3) * 0.32, pz + (Math.floor(slot / 3) % 2) * 0.1]
            : [((i % 6) - 2.5) * 0.45, 0.25 + Math.floor(i / 18) * 0.36, 1.5 + (Math.floor(i / 6) % 3) * 0.45];
          return <Laddoo key={i} target={target} />;
        })}
      </Scene>
      <InfoBar>
        <Stepper label="Laddoos" value={total} min={2} max={36} onChange={(v) => change(() => setTotal(v))} />
        <Stepper label="Plates" value={plates} min={1} max={8} onChange={(v) => change(() => setPlates(v))} />
        <Chip
          onClick={() => {
            setShared(0);
            setRun((n) => n + 1);
          }}
          active
          disabled={sharing}
        >
          <PieChart className="size-4" /> Share
        </Chip>
        <p className="w-full text-sm sm:text-base">
          {run > 0 && !sharing ? (
            <span className="text-xl font-bold text-[#EA580C]">
              {total} ÷ {plates} = {q}
              {r ? ` remainder ${r}` : ""}
            </span>
          ) : (
            <span className="text-[#57534E]">Press Share to give one laddoo to each plate in turn.</span>
          )}
        </p>
      </InfoBar>
    </>
  );
}

function Laddoo({ target }: { target: V3 }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    m.position.x = damp(m.position.x, target[0], 7, dt);
    m.position.z = damp(m.position.z, target[2], 7, dt);
    const far = Math.hypot(m.position.x - target[0], m.position.z - target[2]);
    m.position.y = damp(m.position.y, target[1] + Math.min(1.2, far * 0.5), 9, dt);
  });
  return (
    <mesh ref={ref} position={target} castShadow>
      <sphereGeometry args={[0.18, 16, 12]} />
      <meshStandardMaterial color={C.amber} roughness={0.8} />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Fractions: slice a 3D cake and choose parts.
// ═════════════════════════════════════════════════════════════════════
const FRACTION_WORDS: Record<number, string> = { 2: "half", 3: "third", 4: "quarter", 5: "fifth", 6: "sixth", 8: "eighth", 10: "tenth", 12: "twelfth" };
const fractionWords = (a: number, b: number) => {
  if (b === 2 && a === 1) return "one half";
  const w = FRACTION_WORDS[b] ?? `${b}th`;
  return `${numberName(a)} ${w}${a > 1 ? "s" : ""}`;
};

export function Fractions({ meta, config, onComplete }: Props<"fractions">) {
  return (
    <SimShell meta={meta} icon={PieChart} onComplete={onComplete} goals={config.targets.map(([a, b]) => ({ id: `${a}/${b}`, label: `Show ${a}/${b} of the cake` }))}>
      {(mark) => <FractionLab mark={mark} />}
    </SimShell>
  );
}

function FractionLab({ mark }: { mark: (id: string) => void }) {
  const [parts, setParts] = useState(4);
  const [sel, setSel] = useState<number[]>([]);
  const [boom, setBoom] = useState(0);
  const toggle = (i: number) => {
    const next = sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i];
    setSel(next);
    if (next.length > 0) {
      mark(`${next.length}/${parts}`);
      setBoom((b) => b + 1);
      speak(`${next.length} out of ${parts}. ${fractionWords(next.length, parts)}`);
    }
  };
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const k = sel.length ? g(sel.length, parts) : 1;
  return (
    <>
      <Scene camera={{ position: [0, 6, 6.5], fov: 45 }} target={[0, 0.6, 0]} bg="#FFF4E6" controls={{ minDistance: 5, maxDistance: 12 }}>
        <CakeWorld parts={parts} sel={sel} onToggle={toggle} />
        <Burst trigger={boom} position={[0, 1.8, 0]} colors={[C.pink, C.orange, C.yellow]} />
      </Scene>
      <InfoBar>
        <span className="text-xs font-bold text-[#57534E]">Cut into</span>
        {[2, 3, 4, 5, 6, 8, 10, 12].map((p) => (
          <Chip
            key={p}
            onClick={() => {
              setParts(p);
              setSel([]);
            }}
            active={parts === p}
          >
            {p}
          </Chip>
        ))}
        <p className="w-full text-sm sm:text-base">
          <span className="text-2xl font-bold text-[#EA580C]">
            {sel.length}/{parts}
          </span>{" "}
          {sel.length > 0 && <span className="font-semibold">= {fractionWords(sel.length, parts)}</span>}
          {sel.length > 0 && k > 1 && (
            <span className="ml-2 text-[#15803D]">
              (the same as {sel.length / k}/{parts / k})
            </span>
          )}
          {sel.length === 0 && <span className="text-[#57534E]">Tap slices of the cake to colour them.</span>}
        </p>
        <div className="flex h-4 w-full overflow-hidden rounded-full ring-1 ring-[#FED7AA]">
          {Array.from({ length: parts }, (_, i) => (
            <span key={i} className="h-full flex-1 border-r border-white last:border-r-0" style={{ background: i < sel.length ? C.pink : "#FFF7ED" }} />
          ))}
        </div>
      </InfoBar>
    </>
  );
}

function CakeWorld({ parts, sel, onToggle }: { parts: number; sel: number[]; onToggle: (i: number) => void }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => {
    refs.current.forEach((g, i) => {
      if (!g) return;
      const on = sel.includes(i);
      const mid = ((i + 0.5) / parts) * Math.PI * 2;
      g.position.y = damp(g.position.y, on ? 0.35 : 0, 8, dt);
      const out = on ? 0.35 : 0.06;
      g.position.x = damp(g.position.x, Math.sin(mid) * out, 8, dt);
      g.position.z = damp(g.position.z, Math.cos(mid) * out, 8, dt);
    });
  });
  return (
    <group>
      <Floor />
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.6, 0.2, 48]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
      {Array.from({ length: parts }, (_, i) => {
        const on = sel.includes(i);
        return (
          <group
            key={`${parts}-${i}`}
            ref={(el) => {
              refs.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(i);
            }}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <mesh position={[0, 0.65, 0]} castShadow>
              <cylinderGeometry args={[2.1, 2.1, 0.8, 32, 1, false, (i / parts) * Math.PI * 2, (Math.PI * 2) / parts]} />
              <meshStandardMaterial color={on ? C.pink : "#FDE68A"} roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[2.1, 2.1, 0.12, 32, 1, false, (i / parts) * Math.PI * 2, (Math.PI * 2) / parts]} />
              <meshStandardMaterial color={on ? "#BE185D" : "#FFFFFF"} roughness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
