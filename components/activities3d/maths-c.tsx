"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Box as BoxIcon, IndianRupee, Shapes, Triangle } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Cyl } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round1, round2, type V3 } from "./parts";
import { ConeLab, SphereLab } from "./maths-e";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;
type P2 = [number, number];
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Ln({ a, b, color, w = 0.045 }: { a: P2; b: P2; color: string; w?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]}>
      <boxGeometry args={[len, w, 0.02]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}
function Dot({ p, color = C.ink, r = 0.07, label }: { p: P2; color?: string; r?: number; label?: string }) {
  return (
    <group position={[p[0], p[1], 0.04]}>
      <mesh>
        <circleGeometry args={[r, 18]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {label && <Label text={label} width={0.4} height={0.32} position={[0.24, 0.2, 0]} bg="transparent" fg={C.ink} />}
    </group>
  );
}
function Wedge({ at, from, len, r = 0.38, color }: { at: P2; from: number; len: number; r?: number; color: string }) {
  return (
    <mesh position={[at[0], at[1], 0.01]}>
      <circleGeometry args={[r, 32, from, len]} />
      <meshBasicMaterial color={color} transparent opacity={0.75} side={THREE.DoubleSide} />
    </mesh>
  );
}
const deg = (r: number) => Math.round((r * 180) / Math.PI);

// ═════════════════════════════════════════════════════════════════════
// Geometry lab: parallel lines and a transversal; medians and altitudes.
// ═════════════════════════════════════════════════════════════════════
const PAIRS = {
  corresponding: { label: "Corresponding", a: [0, 4], text: "Corresponding angles are in matching positions at the two crossings. With parallel lines they are equal." },
  alternate: { label: "Alternate interior", a: [3, 5], text: "Alternate interior angles lie between the lines on opposite sides of the transversal. With parallel lines they are equal." },
  exterior: { label: "Alternate exterior", a: [0, 6], text: "Alternate exterior angles lie outside the lines on opposite sides. With parallel lines they are equal." },
  interior: { label: "Co-interior", a: [3, 4], text: "Co-interior (interior angles on the same side) lie between the lines on the same side. With parallel lines they add up to 180°." },
} as const;
type PairKey = keyof typeof PAIRS;

export function GeomLab({ meta, config, onComplete }: SimProps<"geomlab">) {
  const goals = [
    ...(config.tabs.includes("transversal")
      ? [
          ...(Object.keys(PAIRS) as PairKey[]).map((k) => ({ id: k, label: `Show a pair of ${PAIRS[k].label.toLowerCase()} angles` })),
          { id: "tilt", label: "Tilt one line and see the pairs stop matching" },
        ]
      : []),
    ...(config.tabs.includes("similar") ? [{ id: "similar", label: "Double a triangle's sides: what happens to its area?" }] : []),
    ...(config.tabs.includes("medians")
      ? [
          { id: "centroid", label: "Draw the medians and find the centroid" },
          { id: "ortho", label: "Draw the altitudes and find the orthocentre" },
          { id: "outside", label: "Make an obtuse triangle: where is the orthocentre now?" },
        ]
      : []),
  ];
  return (
    <SimShell meta={meta} icon={Triangle} goals={goals} onComplete={onComplete}>
      {(mark) => <GeomView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function GeomView({ tabs, mark }: { tabs: ("transversal" | "medians" | "similar")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = { transversal: "Parallel lines and a transversal", medians: "Medians and altitudes", similar: "Similar triangles" };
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
      {tab === "transversal" && <TransversalLab mark={mark} />}
      {tab === "medians" && <MediansLab mark={mark} />}
      {tab === "similar" && <SimilarLab mark={mark} />}
    </>
  );
}

function SimilarLab({ mark }: { mark: (id: string) => void }) {
  const [k, setK] = useState(1.5);
  useEffect(() => {
    if (k === 2) mark("similar");
  }, [k, mark]);
  const base: P2[] = [
    [0, 0],
    [1.2, 0],
    [0, 0.9],
  ];
  const shift = (p: P2, dx: number, s: number): P2 => [dx + p[0] * s, -1.6 + p[1] * s];
  const T1 = base.map((p) => shift(p, -3.6, 1));
  const T2 = base.map((p) => shift(p, -1.4, k));
  return (
    <>
      <Scene camera={{ position: [0, 0, 7.5], fov: 50 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        {[T1, T2].map((T, j) => (
          <group key={j}>
            {T.map((p, i) => (
              <Ln key={i} a={p} b={T[(i + 1) % 3]!} color={j ? C.orange : C.blue} />
            ))}
          </group>
        ))}
        <Label text="3, 4, 5" width={1.2} height={0.3} position={[-3, -1.95, 0]} bg="transparent" fg={C.blue} />
        <Label text={`${round1(3 * k)}, ${round1(4 * k)}, ${round1(5 * k)}`} width={2} height={0.3} position={[-0.4, -1.95, 0]} bg="transparent" fg={C.orange} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Scale factor k" value={k} min={0.5} max={3} step={0.5} onChange={setK} format={(v) => `${v}×`} />
        <div className="flex flex-wrap gap-2">
          <Readout label="Ratio of sides" value={`${k} : 1`} />
          <Readout label="Ratio of perimeters" value={`${k} : 1`} />
          <Readout label="Ratio of areas" value={`${round2(k * k)} : 1`} />
        </div>
        <Note>Similar triangles have equal angles and proportional sides. If the sides are k times longer, the area is k² times bigger: double the sides and the area becomes 4 times.</Note>
      </InfoBar>
    </>
  );
}

function TransversalLab({ mark }: { mark: (id: string) => void }) {
  const [theta, setTheta] = useState(60);
  const [tilt, setTilt] = useState(0);
  const [pair, setPair] = useState<PairKey | null>(null);
  useEffect(() => {
    if (pair) mark(pair);
    if (pair && tilt !== 0) mark("tilt");
  }, [pair, tilt, mark]);
  const t = (theta * Math.PI) / 180;
  const k = (tilt * Math.PI) / 180;
  // Line 1: y = 1. Line 2 through (0,-1) at angle k. Transversal through the origin at angle t.
  const dir: P2 = [Math.cos(t), Math.sin(t)];
  const P1: P2 = [1 / Math.tan(t), 1];
  // Intersection of transversal s·dir with line 2: points (x, -1 + x·tan k).
  const s2 = -1 / (dir[1] - dir[0] * Math.tan(k));
  const P2p: P2 = [s2 * dir[0], s2 * dir[1]];
  // Angles at each crossing, numbered 0-3 (top) and 4-7 (bottom), starting upper-right, anticlockwise.
  const at1 = [t, Math.PI - t, t, Math.PI - t];
  const at2 = [t - k, Math.PI - (t - k), t - k, Math.PI - (t - k)];
  const wedge = (P: P2, slope: number, idx: number, color: string) => {
    // Sector idx between rays: 0: line→transversal(up), 1: transversal(up)→line(left), 2: line(left)→transversal(down), 3: transversal(down)→line(right)
    const rays = [slope, t, slope + Math.PI, t + Math.PI, slope + 2 * Math.PI];
    return <Wedge at={P} from={rays[idx]!} len={rays[idx + 1]! - rays[idx]!} color={color} />;
  };
  const sel = pair ? PAIRS[pair].a : [];
  const vals = [...at1, ...at2].map(deg);
  const relation = pair === "interior" ? `${vals[sel[0]!]}° + ${vals[sel[1]!]}° = ${vals[sel[0]!]! + vals[sel[1]!]!}°` : pair ? `${vals[sel[0]!]}° and ${vals[sel[1]!]}°` : "";
  return (
    <>
      <Scene camera={{ position: [0, 0, 7], fov: 45 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false}>
        <Ln a={[-4, 1]} b={[4, 1]} color={C.blue} />
        <Ln a={[-4, -1 - 4 * Math.tan(k)]} b={[4, -1 + 4 * Math.tan(k)]} color={tilt ? C.red : C.blue} />
        <Ln a={[-dir[0] * 3.2, -dir[1] * 3.2]} b={[dir[0] * 3.2, dir[1] * 3.2]} color={C.ink} />
        {pair && (
          <>
            {sel[0]! < 4 ? wedge(P1, 0, sel[0]!, "#F97316") : wedge(P2p, k, sel[0]! - 4, "#F97316")}
            {sel[1]! < 4 ? wedge(P1, 0, sel[1]!, "#22C55E") : wedge(P2p, k, sel[1]! - 4, "#22C55E")}
          </>
        )}
        {[0, 1, 2, 3].map((i) => {
          const mid = [0, t, Math.PI, t + Math.PI, Math.PI * 2][i]! + ([t, Math.PI - t, t, Math.PI - t][i]! / 2);
          return <Label key={`a${i}`} text={`${vals[i]}°`} width={0.6} height={0.3} position={[P1[0] + Math.cos(mid) * 0.7, P1[1] + Math.sin(mid) * 0.7, 0.05]} bg="transparent" fg={C.ink} />;
        })}
        {[0, 1, 2, 3].map((i) => {
          const rays = [k, t, k + Math.PI, t + Math.PI, k + 2 * Math.PI];
          const mid = (rays[i]! + rays[i + 1]!) / 2;
          return <Label key={`b${i}`} text={`${vals[i + 4]}°`} width={0.6} height={0.3} position={[P2p[0] + Math.cos(mid) * 0.7, P2p[1] + Math.sin(mid) * 0.7, 0.05]} bg="transparent" fg={C.ink} />;
        })}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <PillRow>
          {(Object.keys(PAIRS) as PairKey[]).map((p) => (
            <Pill key={p} active={pair === p} onClick={() => setPair(p)}>
              {PAIRS[p].label}
            </Pill>
          ))}
        </PillRow>
        <ValueSlider label="Transversal angle" value={theta} min={35} max={145} step={5} onChange={setTheta} format={(v) => `${v}°`} />
        <ValueSlider label="Tilt lower line" value={tilt} min={-15} max={15} step={5} onChange={setTilt} format={(v) => (v === 0 ? "parallel" : `${v}°`)} />
        <Note tone={pair && tilt !== 0 ? "bad" : undefined}>
          {pair ? `${PAIRS[pair].text} Here: ${relation}.` : "Choose a pair of angles to highlight them."}
          {tilt !== 0 && pair ? " The lines are no longer parallel, so the rule no longer holds!" : ""}
        </Note>
      </InfoBar>
    </>
  );
}

function MediansLab({ mark }: { mark: (id: string) => void }) {
  const [cx, setCx] = useState(0.5);
  const [cy, setCy] = useState(2.2);
  const [show, setShow] = useState<{ med: boolean; alt: boolean }>({ med: false, alt: false });
  const A: P2 = [-2.2, -1.4];
  const B: P2 = [2.2, -1.4];
  const Cp: P2 = [cx, cy];
  const mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const G: P2 = [(A[0] + B[0] + Cp[0]) / 3, (A[1] + B[1] + Cp[1]) / 3];
  // Foot of the perpendicular from p to line qr.
  const foot = (p: P2, q: P2, r: P2): P2 => {
    const dx = r[0] - q[0];
    const dy = r[1] - q[1];
    const u = ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy);
    return [q[0] + u * dx, q[1] + u * dy];
  };
  // Orthocentre: altitude from C is vertical (AB horizontal); intersect with altitude from A.
  const slopeBC = (Cp[1] - B[1]) / (Cp[0] - B[0]);
  const hx = Cp[0];
  const hy = A[1] + (-1 / slopeBC) * (hx - A[0]);
  const H: P2 = [hx, hy];
  const angC = (() => {
    const v1 = [A[0] - Cp[0], A[1] - Cp[1]];
    const v2 = [B[0] - Cp[0], B[1] - Cp[1]];
    return deg(Math.acos((v1[0]! * v2[0]! + v1[1]! * v2[1]!) / (Math.hypot(v1[0]!, v1[1]!) * Math.hypot(v2[0]!, v2[1]!))));
  })();
  const angA = deg(Math.atan2(Cp[1] - A[1], Cp[0] - A[0]));
  const angB = 180 - angA - angC;
  const obtuse = angA > 90 || angB > 90 || angC > 90;
  const inside = !obtuse;
  useEffect(() => {
    if (show.med) mark("centroid");
    if (show.alt) mark("ortho");
    if (show.alt && obtuse) mark("outside");
  }, [show, obtuse, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 0.4, 8], fov: 50 }} target={[0, 0.4, 0]} bg="#FFFFFF" fog={false}>
        <Ln a={A} b={B} color={C.ink} />
        <Ln a={B} b={Cp} color={C.ink} />
        <Ln a={Cp} b={A} color={C.ink} />
        {show.med && (
          <>
            <Ln a={A} b={mid(B, Cp)} color={C.green} w={0.03} />
            <Ln a={B} b={mid(A, Cp)} color={C.green} w={0.03} />
            <Ln a={Cp} b={mid(A, B)} color={C.green} w={0.03} />
            <Dot p={G} color={C.green} r={0.1} label="G" />
          </>
        )}
        {show.alt && (
          <>
            <Ln a={A} b={foot(A, B, Cp)} color={C.orange} w={0.03} />
            <Ln a={B} b={foot(B, A, Cp)} color={C.orange} w={0.03} />
            <Ln a={Cp} b={foot(Cp, A, B)} color={C.orange} w={0.03} />
            {/* Extend altitudes to meet outside an obtuse triangle. */}
            {obtuse && (
              <>
                <Ln a={foot(A, B, Cp)} b={H} color="#FDBA74" w={0.02} />
                <Ln a={foot(B, A, Cp)} b={H} color="#FDBA74" w={0.02} />
                <Ln a={foot(Cp, A, B)} b={H} color="#FDBA74" w={0.02} />
              </>
            )}
            <Dot p={H} color={C.orange} r={0.1} label="H" />
          </>
        )}
        <Dot p={A} label="A" />
        <Dot p={B} label="B" />
        <Dot p={Cp} label="C" />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Move C sideways" value={cx} min={-4} max={4} step={0.1} onChange={setCx} format={(v) => v.toFixed(1)} />
        <ValueSlider label="Move C up/down" value={cy} min={0.4} max={3} step={0.1} onChange={setCy} format={(v) => v.toFixed(1)} />
        <PillRow>
          <Pill active={show.med} tone="green" onClick={() => setShow((s) => ({ ...s, med: !s.med }))}>
            Medians
          </Pill>
          <Pill active={show.alt} onClick={() => setShow((s) => ({ ...s, alt: !s.alt }))}>
            Altitudes
          </Pill>
          <Readout label="Angles" value={`A ${angA}°, B ${angB}°, C ${angC}°`} />
        </PillRow>
        <Note>
          A median joins a vertex to the midpoint of the opposite side; the three medians meet at the centroid G, always inside. An altitude is the perpendicular from a vertex to the opposite side; they meet at the orthocentre H, which is{" "}
          {inside ? "inside this acute triangle." : "outside this obtuse triangle!"}
        </Note>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Quadrilateral builder: move corners on a grid to make a given shape.
// ═════════════════════════════════════════════════════════════════════
type QuadKind = "square" | "rectangle" | "rhombus" | "parallelogram" | "trapezium" | "kite";
const QUAD_TEXT: Record<QuadKind, string> = {
  square: "a square",
  rectangle: "a rectangle that is not a square",
  rhombus: "a rhombus that is not a square",
  parallelogram: "a parallelogram with no right angles and unequal sides",
  trapezium: "a trapezium (exactly one pair of parallel sides)",
  kite: "a kite that is not a rhombus",
};
const QUAD_RULE: Record<QuadKind, string> = {
  square: "A square has 4 equal sides and 4 right angles.",
  rectangle: "A rectangle has opposite sides equal and 4 right angles.",
  rhombus: "A rhombus has 4 equal sides; its angles need not be right angles.",
  parallelogram: "A parallelogram has both pairs of opposite sides parallel (and equal).",
  trapezium: "A trapezium has exactly one pair of parallel sides.",
  kite: "A kite has two pairs of equal adjacent sides.",
};

function classify(q: P2[]) {
  const [A, B, Cc, D] = q as [P2, P2, P2, P2];
  const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
  const cross = (u: P2, v: P2) => u[0] * v[1] - u[1] * v[0];
  const dot = (u: P2, v: P2) => u[0] * v[0] + u[1] * v[1];
  const len2 = (u: P2) => dot(u, u);
  const sides = [sub(B, A), sub(Cc, B), sub(D, Cc), sub(A, D)];
  // Convex and simple: all turns the same way, none straight.
  const turns = sides.map((s, i) => cross(s, sides[(i + 1) % 4]!));
  const convex = turns.every((t) => t > 0) || turns.every((t) => t < 0);
  const L = sides.map(len2);
  const par = (u: P2, v: P2) => cross(u, v) === 0;
  const p1 = par(sides[0]!, sides[2]!);
  const p2 = par(sides[1]!, sides[3]!);
  const right = sides.every((s, i) => dot(s, sides[(i + 1) % 4]!) === 0);
  const allEq = L.every((l) => l === L[0]);
  const kite = (L[0] === L[1] && L[2] === L[3]) || (L[1] === L[2] && L[3] === L[0]);
  return { convex, p1, p2, right, allEq, kite, oppEq: L[0] === L[2] && L[1] === L[3] };
}

function isKind(q: P2[], k: QuadKind) {
  const c = classify(q);
  if (!c.convex) return false;
  switch (k) {
    case "square":
      return c.allEq && c.right;
    case "rectangle":
      return c.right && !c.allEq;
    case "rhombus":
      return c.allEq && !c.right;
    case "parallelogram":
      return c.p1 && c.p2 && !c.right && !c.allEq;
    case "trapezium":
      return c.p1 !== c.p2;
    case "kite":
      return c.kite && !c.allEq;
  }
}

const GX = 4;
const GY = 3;
const GS = 0.75;

export function QuadGame({ meta, onScore }: GameProps<"quad">) {
  return (
    <Game3DShell meta={meta} icon={Shapes} onScore={onScore}>
      {(api) => <QuadPlay api={api} />}
    </Game3DShell>
  );
}

function startQuad(): P2[] {
  // A deliberately irregular convex quadrilateral.
  return pickOne([
    [[-3, -2], [2, -2], [3, 1], [-1, 2]],
    [[-2, -2], [3, -1], [1, 2], [-3, 1]],
    [[-3, -1], [1, -2], [3, 2], [-2, 2]],
  ] as P2[][]).map((p) => [...p] as P2);
}

function QuadPlay({ api }: { api: GameApi }) {
  const [order] = useState(() => shuffled<QuadKind>(["square", "rectangle", "rhombus", "parallelogram", "trapezium", "kite", "square", "rhombus", "kite", "parallelogram"]));
  const kind = order[api.round % order.length]!;
  const [pts, setPts] = useState<P2[]>(startQuad);
  const [sel, setSel] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setPts(startQuad());
    setSel(0);
  }, [api.round]);
  const move = (p: P2) => {
    if (api.locked) return;
    if (pts.some((q, i) => i !== sel && q[0] === p[0] && q[1] === p[1])) return;
    setPts((ps) => ps.map((q, i) => (i === sel ? p : q)));
    setSel((s) => (s + 1) % 4);
  };
  const nudge = (dx: number, dy: number) => {
    const q = pts[sel]!;
    const p: P2 = [Math.max(-GX, Math.min(GX, q[0] + dx)), Math.max(-GY, Math.min(GY, q[1] + dy))];
    if (api.locked || pts.some((r, i) => i !== sel && r[0] === p[0] && r[1] === p[1])) return;
    setPts((ps) => ps.map((r, i) => (i === sel ? p : r)));
  };
  const check = () => {
    if (api.locked) return;
    const ok = isKind(pts, kind);
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, classify(pts).convex ? QUAD_RULE[kind] : "The shape must not cross over itself or bend inwards. " + QUAD_RULE[kind]);
  };
  const W = (p: P2): P2 => [p[0] * GS, p[1] * GS];
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0] * GS, p[1] * GS) : s.moveTo(p[0] * GS, p[1] * GS)));
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, [pts]);
  const sides = pts.map((p, i) => Math.hypot(pts[(i + 1) % 4]![0] - p[0], pts[(i + 1) % 4]![1] - p[1]));
  const angles = pts.map((p, i) => {
    const a = pts[(i + 3) % 4]!;
    const b = pts[(i + 1) % 4]!;
    const u = [a[0] - p[0], a[1] - p[1]];
    const v = [b[0] - p[0], b[1] - p[1]];
    return deg(Math.acos((u[0]! * v[0]! + u[1]! * v[1]!) / (Math.hypot(u[0]!, u[1]!) * Math.hypot(v[0]!, v[1]!))));
  });
  const names = ["A", "B", "C", "D"];
  return (
    <>
      <Scene camera={{ position: [0, 0, 7.2], fov: 50 }} target={[0, 0, 0]} bg="#FFFFFF" fog={false} overlay={<PromptCard text={`Make ${QUAD_TEXT[kind]}`} />}>
        {Array.from({ length: GX * 2 + 1 }, (_, i) =>
          Array.from({ length: GY * 2 + 1 }, (_, j) => {
            const p: P2 = [i - GX, j - GY];
            return (
              <group
                key={`${i}-${j}`}
                position={[p[0] * GS, p[1] * GS, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  move(p);
                }}
              >
                <mesh>
                  <circleGeometry args={[0.05, 10]} />
                  <meshBasicMaterial color="#CBD5E1" />
                </mesh>
                <mesh visible={false}>
                  <circleGeometry args={[0.33, 8]} />
                </mesh>
              </group>
            );
          }),
        )}
        <mesh geometry={shape} position={[0, 0, -0.01]}>
          <meshBasicMaterial color="#FED7AA" transparent opacity={0.6} />
        </mesh>
        {pts.map((p, i) => (
          <Ln key={`s${i}`} a={W(p)} b={W(pts[(i + 1) % 4]!)} color={C.orange} />
        ))}
        {pts.map((p, i) => (
          <Dot key={`v${i}`} p={W(p)} r={sel === i ? 0.16 : 0.11} color={sel === i ? C.green : C.ink} label={names[i]} />
        ))}
        <Burst trigger={boom} position={[0, 0, 1]} />
      </Scene>
      <Controls>
        <PillRow className="justify-center">
          {names.map((n, i) => (
            <Pill key={n} active={sel === i} tone="green" onClick={() => setSel(i)}>
              Corner {n}
            </Pill>
          ))}
          <Pill onClick={() => nudge(-1, 0)} label="Move left">
            ←
          </Pill>
          <Pill onClick={() => nudge(1, 0)} label="Move right">
            →
          </Pill>
          <Pill onClick={() => nudge(0, 1)} label="Move up">
            ↑
          </Pill>
          <Pill onClick={() => nudge(0, -1)} label="Move down">
            ↓
          </Pill>
        </PillRow>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Readout label="Sides AB, BC, CD, DA" value={sides.map((s) => round1(s)).join(", ")} />
          <Readout label="Angles A, B, C, D" value={angles.map((a) => `${a}°`).join(", ")} />
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Money game: compound interest, discount, commission and GST.
// ═════════════════════════════════════════════════════════════════════
type MoneyRound = { kind: "ci" | "discount" | "commission" | "gst" | "shares"; prompt: string; answer: number; min: number; max: number; step: number; label: string; why: string; P: number; r: number; n: number };
function makeMoney(kinds: MoneyRound["kind"][]): MoneyRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = kinds[i % kinds.length]!;
    if (kind === "ci") {
      const P = pickOne([1000, 2000, 5000, 10000]);
      const r = pickOne([5, 10, 20]);
      const n = pickOne([2, 3]);
      const A = Math.round(P * Math.pow(1 + r / 100, n));
      return { kind, prompt: `${inr(P)} at ${r}% compound interest per year. What is the amount after ${n} years?`, answer: A, min: P, max: Math.round(P * 2), step: 1, label: "Amount", why: `A = P(1 + R/100)ⁿ = ${inr(P)} × ${1 + r / 100}${n === 2 ? "²" : "³"} = ${inr(A)}.`, P, r, n };
    }
    if (kind === "discount") {
      const M = pickOne([400, 600, 800, 1200, 1500, 2000]);
      const r = pickOne([10, 15, 20, 25]);
      const S = M - (M * r) / 100;
      return { kind, prompt: `Marked price ${inr(M)} with ${r}% discount. What is the selling price?`, answer: S, min: 0, max: M, step: 5, label: "Selling price", why: `Discount = ${r}% of ${inr(M)} = ${inr((M * r) / 100)}, so you pay ${inr(S)}.`, P: M, r, n: 1 };
    }
    if (kind === "commission") {
      const V = pickOne([50000, 80000, 120000, 200000]);
      const r = pickOne([1, 2, 5]);
      const c = (V * r) / 100;
      return { kind, prompt: `An agent sells goods worth ${inr(V)} at ${r}% commission. How much commission does the agent earn?`, answer: c, min: 0, max: Math.max(2000, c * 2), step: 100, label: "Commission", why: `${r}% of ${inr(V)} = ${inr(c)}.`, P: V, r, n: 1 };
    }
    if (kind === "shares") {
      if (i % 2) {
        const n = pickOne([50, 100, 200]);
        const mv = pickOne([40, 80, 120, 150]);
        return { kind, prompt: `Buy ${n} shares (face value ₹10) at a market value of ₹${mv} each. How much do you invest?`, answer: n * mv, min: 0, max: n * mv * 2, step: 10, label: "Investment", why: `Investment = number of shares × market value = ${n} × ₹${mv} = ${inr(n * mv)}.`, P: n * mv, r: 0, n: 1 };
      }
      const n = pickOne([100, 200, 500]);
      const r = pickOne([10, 15, 20, 25]);
      const div = (n * 10 * r) / 100;
      return { kind, prompt: `A company declares a ${r}% dividend on shares of face value ₹10. You own ${n} shares. What is your dividend?`, answer: div, min: 0, max: Math.max(2000, div * 2), step: 10, label: "Dividend", why: `Dividend is paid on the face value: ${r}% of ₹10 × ${n} = ${inr(div)}.`, P: n * 10, r, n: 1 };
    }
    const P = pickOne([500, 1000, 1500, 2000, 2500]);
    const r = pickOne([5, 12, 18]);
    const T = P + (P * r) / 100;
    return { kind, prompt: `An item costs ${inr(P)} plus ${r}% GST. What is the total bill?`, answer: T, min: P, max: P * 1.4, step: 5, label: "Total bill", why: `GST = ${r}% of ${inr(P)} = ${inr((P * r) / 100)}; total = ${inr(T)}.`, P, r, n: 1 };
  });
}

export function MoneyGame({ meta, config, onScore }: GameProps<"money">) {
  return (
    <Game3DShell meta={meta} icon={IndianRupee} onScore={onScore}>
      {(api) => <MoneyPlay api={api} kinds={(config as Extract<GameConfig, { engine: "money" }>).kinds} />}
    </Game3DShell>
  );
}

function MoneyPlay({ api, kinds }: { api: GameApi; kinds: MoneyRound["kind"][] }) {
  const [rounds] = useState(() => makeMoney(kinds));
  const r = rounds[api.round % 10]!;
  const [v, setV] = useState(r.min);
  const [boom, setBoom] = useState(0);
  useEffect(() => setV(r.min), [r]);
  const check = () => {
    if (api.locked) return;
    const ok = Math.abs(v - r.answer) < 0.5;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  // Year-by-year compound growth bars, or the price breakdown.
  const bars: { h: number; color: string; label: string }[] =
    r.kind === "ci"
      ? Array.from({ length: r.n + 1 }, (_, y) => ({ h: r.P * Math.pow(1 + r.r / 100, y), color: y === 0 ? C.sky : C.amber, label: `Year ${y}` }))
      : [
          { h: r.P, color: C.sky, label: r.kind === "gst" ? "Price" : r.kind === "discount" ? "Marked" : "Sales" },
          { h: v, color: C.amber, label: "You" },
        ];
  const top = Math.max(...bars.map((b) => b.h), 1);
  return (
    <>
      <Scene camera={{ position: [0, 3, 7.5], fov: 45 }} target={[0, 1.3, 0]} bg="#FEFCE8" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#FEF08A" />
        {bars.map((b, i) => (
          <group key={i} position={[(i - (bars.length - 1) / 2) * 1.4, 0, 0]}>
            {r.kind === "ci" && i > 0 ? <Cyl rt={0.45} h={Math.max(0.02, (bars[0]!.h / top) * 3)} p={[0, ((bars[0]!.h / top) * 3) / 2, 0]} c={C.sky} /> : null}
            <Cyl
              rt={0.45}
              h={Math.max(0.02, r.kind === "ci" && i > 0 ? ((b.h - bars[0]!.h) / top) * 3 : (b.h / top) * 3)}
              p={[0, r.kind === "ci" && i > 0 ? (bars[0]!.h / top) * 3 + ((b.h - bars[0]!.h) / top) * 1.5 : ((b.h / top) * 3) / 2, 0]}
              c={b.color}
            />
            <Label text={b.label} width={1.2} height={0.3} position={[0, 0.02, 0.8]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
          </group>
        ))}
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <Controls>
        <ValueSlider label={r.label} value={v} min={r.min} max={r.max} step={r.step} onChange={setV} format={(x) => inr(x)} />
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Solids lab: unfold nets, fill with unit cubes, surface area and volume.
// ═════════════════════════════════════════════════════════════════════
export function SolidsLab({ meta, config, onComplete }: SimProps<"solids">) {
  const goals = [
    ...(config.tabs.includes("cuboid")
      ? [
          { id: "net", label: "Unfold a cuboid into its net" },
          { id: "fill", label: "Fill a cuboid with unit cubes" },
          { id: "cube", label: "Make a cube and find its volume" },
        ]
      : []),
    ...(config.tabs.includes("cylinder") ? [{ id: "unroll", label: "Unroll a cylinder's curved surface" }] : []),
    ...(config.tabs.includes("cone") ? [{ id: "cone3", label: "Fill a cylinder with conefuls" }] : []),
    ...(config.tabs.includes("sphere") ? [{ id: "sphere", label: "Compare a sphere with the cylinder around it" }] : []),
  ];
  return (
    <SimShell meta={meta} icon={BoxIcon} goals={goals} onComplete={onComplete}>
      {(mark) => <SolidsView tabs={config.tabs} mark={mark} />}
    </SimShell>
  );
}

function SolidsView({ tabs, mark }: { tabs: ("cuboid" | "cylinder" | "cone" | "sphere")[]; mark: (id: string) => void }) {
  const [tab, setTab] = useState(tabs[0]!);
  const names = { cuboid: "Cuboid and cube", cylinder: "Cylinder", cone: "Cone", sphere: "Sphere" };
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
      {tab === "cuboid" && <CuboidLab mark={mark} />}
      {tab === "cylinder" && <CylinderLab mark={mark} />}
      {tab === "cone" && <ConeLab mark={mark} />}
      {tab === "sphere" && <SphereLab mark={mark} />}
    </>
  );
}

function CuboidLab({ mark }: { mark: (id: string) => void }) {
  const [l, setL] = useState(4);
  const [b, setB] = useState(3);
  const [h, setH] = useState(2);
  const [open, setOpen] = useState(false);
  const [fill, setFill] = useState(false);
  useEffect(() => {
    if (open) mark("net");
    if (fill) mark("fill");
    if (fill && l === b && b === h) mark("cube");
  }, [open, fill, l, b, h, mark]);
  const S = 0.45;
  const tsa = 2 * (l * b + b * h + h * l);
  return (
    <>
      <Scene camera={{ position: [3.5, 4.5, 6], fov: 45 }} target={[0, 0.3, 0]} bg="#F0F9FF" controls={{ minDistance: 4, maxDistance: 14 }}>
        <Floor color="#E0F2FE" />
        <CuboidNet l={l * S} b={b * S} h={h * S} open={open} />
        {fill && !open && <UnitCubes l={l} b={b} h={h} s={S} />}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Length" value={l} min={1} max={6} onChange={setL} format={(v) => `${v} cm`} />
        <ValueSlider label="Breadth" value={b} min={1} max={6} onChange={setB} format={(v) => `${v} cm`} />
        <ValueSlider label="Height" value={h} min={1} max={6} onChange={setH} format={(v) => `${v} cm`} />
        <PillRow>
          <Pill
            active={open}
            onClick={() => {
              setOpen((o) => !o);
              setFill(false);
            }}
          >
            {open ? "Fold it up" : "Unfold the net"}
          </Pill>
          <Pill
            active={fill}
            tone="sky"
            onClick={() => {
              setFill((f) => !f);
              setOpen(false);
            }}
          >
            {fill ? "Empty it" : "Fill with 1 cm cubes"}
          </Pill>
        </PillRow>
        <div className="flex flex-wrap gap-2">
          <Readout label="Total surface area" value={`2(lb + bh + hl) = ${tsa} cm²`} />
          <Readout label="Lateral surface area" value={`2h(l + b) = ${2 * h * (l + b)} cm²`} />
          <Readout label="Volume" value={`l × b × h = ${l * b * h} cm³`} />
        </div>
        <Note>{l === b && b === h ? `A cube! Surface area = 6a² = ${6 * l * l} cm², volume = a³ = ${l ** 3} cm³.` : "Unfold the net to see the 6 faces that make the surface area. Fill it with 1 cm cubes to count the volume."}</Note>
      </InfoBar>
    </>
  );
}

/** Six faces hinged around the base; `open` flattens them into a net. */
function CuboidNet({ l, b, h, open }: { l: number; b: number; h: number; open: boolean }) {
  const t = useRef(0);
  const refs = {
    front: useRef<THREE.Group>(null),
    back: useRef<THREE.Group>(null),
    left: useRef<THREE.Group>(null),
    right: useRef<THREE.Group>(null),
    top: useRef<THREE.Group>(null),
  };
  useFrame((_, dt) => {
    t.current = THREE.MathUtils.damp(t.current, open ? 1 : 0, 4, dt);
    const a = t.current * (Math.PI / 2);
    if (refs.front.current) refs.front.current.rotation.x = a;
    if (refs.back.current) refs.back.current.rotation.x = -a;
    if (refs.left.current) refs.left.current.rotation.z = a;
    if (refs.right.current) refs.right.current.rotation.z = -a;
    // The lid lies over the box when folded and continues the back face when flat.
    if (refs.top.current) refs.top.current.rotation.x = (Math.PI / 2) * (1 - t.current);
  });
  const face = (w: number, hh: number, color: string) => (
    <mesh position={[0, hh / 2, 0]}>
      <boxGeometry args={[w, hh, 0.03]} />
      <meshStandardMaterial color={color} transparent opacity={0.92} side={THREE.DoubleSide} />
    </mesh>
  );
  return (
    <group position={[0, 0.02, 0]}>
      <mesh position={[0, 0.015, 0]}>
        <boxGeometry args={[l, 0.03, b]} />
        <meshStandardMaterial color={C.orange} />
      </mesh>
      <group ref={refs.front} position={[0, 0, b / 2]}>
        {face(l, h, "#FDBA74")}
      </group>
      <group ref={refs.back} position={[0, 0, -b / 2]}>
        {face(l, h, "#FDBA74")}
        <group ref={refs.top} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, b / 2, 0]}>
            <boxGeometry args={[l, b, 0.03]} />
            <meshStandardMaterial color={C.orange} transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <group ref={refs.left} position={[-l / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {face(b, h, "#FB923C")}
      </group>
      <group ref={refs.right} position={[l / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {face(b, h, "#FB923C")}
      </group>
    </group>
  );
}

function UnitCubes({ l, b, h, s }: { l: number; b: number; h: number; s: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let n = 0;
    for (let x = 0; x < l; x++)
      for (let y = 0; y < h; y++)
        for (let z = 0; z < b; z++) {
          o.position.set((x - (l - 1) / 2) * s, (y + 0.5) * s + 0.03, (z - (b - 1) / 2) * s);
          o.updateMatrix();
          m.setMatrixAt(n++, o.matrix);
        }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  }, [l, b, h, s]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 216]}>
      <boxGeometry args={[s * 0.9, s * 0.9, s * 0.9]} />
      <meshStandardMaterial color={C.sky} />
    </instancedMesh>
  );
}

function CylinderLab({ mark }: { mark: (id: string) => void }) {
  const [r, setR] = useState(1);
  const [h, setH] = useState(2);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (open) mark("unroll");
  }, [open, mark]);
  const csa = 2 * Math.PI * r * h;
  const tsa = csa + 2 * Math.PI * r * r;
  const vol = Math.PI * r * r * h;
  return (
    <>
      <Scene camera={{ position: [0, 3.5, 7.5], fov: 45 }} target={[0, 1, 0]} bg="#F0FDF4" controls={{ minDistance: 4, maxDistance: 14 }}>
        <Floor color="#DCFCE7" />
        <Unroll r={r * 0.6} h={h * 0.6} open={open} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Radius" value={r} min={0.5} max={2} step={0.5} onChange={setR} format={(v) => `${v} cm`} />
        <ValueSlider label="Height" value={h} min={1} max={4} step={0.5} onChange={setH} format={(v) => `${v} cm`} />
        <div>
          <Pill active={open} onClick={() => setOpen((o) => !o)}>
            {open ? "Roll it back up" : "Unroll the curved surface"}
          </Pill>
        </div>
        <div className="flex flex-wrap gap-2">
          <Readout label="Curved surface area" value={`2πrh = ${round2(csa)} cm²`} />
          <Readout label="Total surface area" value={`2πr(r + h) = ${round2(tsa)} cm²`} />
          <Readout label="Volume" value={`πr²h = ${round2(vol)} cm³`} />
        </div>
        <Note>Unrolled, the curved surface is a rectangle: its length is the circumference 2πr and its width is the height h, so its area is 2πrh.</Note>
      </InfoBar>
    </>
  );
}

/** Vertical strips around a circle that lerp out flat into a rectangle. */
function Unroll({ r, h, open }: { r: number; h: number; open: boolean }) {
  const N = 28;
  const t = useRef(0);
  const group = useRef<THREE.Group>(null);
  const w = (2 * Math.PI * r) / N;
  useFrame((_, dt) => {
    t.current = THREE.MathUtils.damp(t.current, open ? 1 : 0, 3, dt);
    group.current?.children.forEach((c, i) => {
      const phi = (i + 0.5) * ((Math.PI * 2) / N);
      const round: V3 = [Math.sin(phi) * r, h / 2, Math.cos(phi) * r];
      const flat: V3 = [-Math.PI * r + (i + 0.5) * w, h / 2, r + 0.6];
      c.position.set(round[0] + (flat[0] - round[0]) * t.current, h / 2, round[2] + (flat[2] - round[2]) * t.current);
      c.rotation.y = phi * (1 - t.current);
    });
  });
  return (
    <group>
      <group ref={group}>
        {Array.from({ length: N }, (_, i) => (
          <mesh key={i}>
            <boxGeometry args={[w * 1.02, h, 0.03]} />
            <meshStandardMaterial color={i % 2 ? "#22C55E" : "#4ADE80"} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[r, r, 0.04, 40]} />
        <meshStandardMaterial color={C.green} />
      </mesh>
      <mesh position={[open ? r * 2.6 : 0, open ? 0.02 : h, open ? -r * 1.4 : 0]}>
        <cylinderGeometry args={[r, r, 0.04, 40]} />
        <meshStandardMaterial color={C.green} />
      </mesh>
      <Label text={`2πr = ${round2(2 * Math.PI * (r / 0.6))} cm`} width={2.2} height={0.35} position={[0, 0.03, r + 0.6 + 0.4]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
    </group>
  );
}

