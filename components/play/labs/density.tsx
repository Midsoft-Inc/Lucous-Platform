"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "../kit";
import type { PlayProps } from "../router";
import { LabShell, Segmented, Slider, useFrame, useLab, type Challenge } from "./lab-kit";

type ObjKey = "cork" | "wood" | "apple" | "ice" | "egg" | "stone" | "aluminium" | "iron" | "mystery";
const OBJECTS: Record<Exclude<ObjKey, "mystery">, { label: string; density: number; volume: number }> = {
  cork: { label: "Cork", density: 0.24, volume: 60 },
  wood: { label: "Wood block", density: 0.6, volume: 120 },
  apple: { label: "Apple", density: 0.8, volume: 150 },
  ice: { label: "Ice cube", density: 0.92, volume: 80 },
  egg: { label: "Egg", density: 1.03, volume: 55 },
  stone: { label: "Stone", density: 2.6, volume: 70 },
  aluminium: { label: "Aluminium", density: 2.7, volume: 60 },
  iron: { label: "Iron bolt", density: 7.87, volume: 25 },
};
const LIQUIDS = {
  water: { label: "Water", density: 1.0, color: "#38BDF8" },
  salt: { label: "Salt water", density: 1.2, color: "#7DD3FC" },
  oil: { label: "Cooking oil", density: 0.92, color: "#FACC15" },
  alcohol: { label: "Alcohol", density: 0.79, color: "#E0F2FE" },
  honey: { label: "Honey", density: 1.42, color: "#D97706" },
} as const;
type Liquid = keyof typeof LIQUIDS;

const CHALLENGES: Challenge[] = [
  { id: "float", text: "Make an object float." },
  { id: "egg", text: "Make the egg float. (Hint: change the liquid!)" },
  { id: "ice", text: "Find a liquid in which ice sinks." },
  { id: "mystery", text: "Design a mystery block that only just floats in water (density 0.95–0.99 g/cm³)." },
  { id: "five", text: "Record 5 trials." },
];

export function DensityLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [obj, setObj] = useState<ObjKey>("wood");
  const [liquid, setLiquid] = useState<Liquid>("water");
  const [mMass, setMMass] = useState(90);
  const [mVol, setMVol] = useState(100);
  const [dropped, setDropped] = useState(false);
  const sim = useRef({ y: -1.6, v: 0 }); // depth of the object's bottom below the surface, in object heights (0 = touching, 1 = fully under)
  const [, setTick] = useState(0);

  const props = obj === "mystery" ? { label: "Mystery block", density: mMass / mVol, volume: mVol } : OBJECTS[obj];
  const rhoL = LIQUIDS[liquid].density;
  const ratio = props.density / rhoL;
  const floats = ratio < 1;
  const submerged = floats ? ratio : 1;
  const massG = props.density * props.volume;
  const buoyant = (Math.min(1, submerged) * props.volume * rhoL * 9.8) / 1000; // newtons
  const weight = (massG * 9.8) / 1000;

  // ── Drawing ──
  const W = 760;
  const H = 500;
  const tank = { x: 180, y: 120, w: 400, h: 330 };
  const surfaceBase = tank.y + 90;
  const objH = obj === "iron" ? 38 : 30 + Math.cbrt(props.volume) * 8;
  const objW = obj === "iron" ? 46 : objH * (obj === "wood" || obj === "mystery" ? 1.3 : 1);
  const floorY = (tank.y + tank.h - 6 - surfaceBase) / objH;

  useEffect(() => {
    setDropped(false);
    sim.current = { y: -1.6, v: 0 };
    setTick((n) => n + 1);
  }, [obj, liquid, mMass, mVol]);

  // Simple buoyancy physics: gravity down, buoyancy up in proportion to how much is under the surface.
  useFrame((dt) => {
    const s = sim.current;
    const sub = Math.max(0, Math.min(1, s.y));
    const g = 9.8;
    const acc = g - g * (sub / props.density) * rhoL - s.v * (sub > 0 ? 3.2 : 0.2);
    s.v += acc * dt * 0.35;
    s.y += s.v * dt;
    if (s.y > floorY) {
      s.y = floorY;
      s.v = 0;
    }
    setTick((n) => (n + 1) % 1e6);
  }, dropped);

  const drop = () => {
    sfx("whoosh");
    sim.current = { y: -1.6, v: 0 };
    setDropped(true);
    setTimeout(() => sfx("pop"), 450);
  };

  const record = () => {
    if (!dropped) drop();
    const row = { object: props.label, liquid: LIQUIDS[liquid].label, objDensity: Math.round(props.density * 1000) / 1000, liquidDensity: rhoL, result: floats ? "Floats" : "Sinks", submerged: Math.round(submerged * 100) };
    lab.addTrial(row);
    if (floats) lab.complete("float");
    if (obj === "egg" && floats) lab.complete("egg");
    if (obj === "ice" && !floats) lab.complete("ice");
    if (obj === "mystery" && liquid === "water" && props.density >= 0.95 && props.density <= 0.99) lab.complete("mystery");
    if (lab.trials.length + 1 >= 5) lab.complete("five");
  };

  // Water rises with the submerged volume (displacement).
  const subNow = dropped ? Math.max(0, Math.min(1, sim.current.y)) : 0;
  const rise = (subNow * props.volume) / 22;
  const surface = surfaceBase - rise;
  const objBottom = surface + sim.current.y * objH;
  const yTop = Math.min(objBottom - objH, tank.y + tank.h - objH - 6);
  const cx = tank.x + tank.w / 2;
  const liq = LIQUIDS[liquid];

  const objShape = (() => {
    const x = cx - objW / 2;
    const y = dropped ? yTop : 30;
    switch (obj) {
      case "cork":
        return <rect x={x} y={y} width={objW} height={objH} rx="10" fill="#D6A574" stroke="#92400E" strokeWidth="3" />;
      case "wood":
        return (
          <g>
            <rect x={x} y={y} width={objW} height={objH} rx="6" fill="#B45309" stroke="#78350F" strokeWidth="3" />
            <path d={`M${x + 8} ${y + objH * 0.3} Q${cx} ${y + objH * 0.15} ${x + objW - 8} ${y + objH * 0.35} M${x + 8} ${y + objH * 0.65} Q${cx} ${y + objH * 0.8} ${x + objW - 8} ${y + objH * 0.6}`} stroke="#78350F" strokeWidth="2" fill="none" />
          </g>
        );
      case "apple":
        return (
          <g>
            <circle cx={cx} cy={y + objH / 2} r={objH / 2} fill="#DC2626" stroke="#7F1D1D" strokeWidth="3" />
            <path d={`M${cx} ${y + 4} q4 -12 14 -12`} stroke="#166534" strokeWidth="4" fill="none" />
            <ellipse cx={cx - objH / 5} cy={y + objH / 3} rx="6" ry="4" fill="#fff" opacity=".35" />
          </g>
        );
      case "ice":
        return (
          <g>
            <rect x={x} y={y} width={objW} height={objH} rx="8" fill="#E0F2FE" fillOpacity=".75" stroke="#7DD3FC" strokeWidth="3" />
            <path d={`M${x + 8} ${y + 8} l14 0 M${x + 8} ${y + 8} l0 14`} stroke="#fff" strokeWidth="3" />
          </g>
        );
      case "egg":
        return <ellipse cx={cx} cy={y + objH / 2} rx={objH * 0.38} ry={objH / 2} fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />;
      case "stone":
        return <path d={`M${x} ${y + objH * 0.6} Q${x + 4} ${y + 4} ${cx} ${y} Q${x + objW} ${y + 6} ${x + objW} ${y + objH * 0.55} Q${x + objW - 6} ${y + objH} ${cx} ${y + objH} Q${x + 4} ${y + objH} ${x} ${y + objH * 0.6}Z`} fill="#78716C" stroke="#44403C" strokeWidth="3" />;
      case "aluminium":
        return <rect x={x} y={y} width={objW} height={objH} rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="3" />;
      case "iron":
        return (
          <g>
            <rect x={cx - 9} y={y + 10} width="18" height={objH - 10} fill="#475569" stroke="#1E293B" strokeWidth="2" />
            <rect x={x} y={y} width={objW} height="14" rx="3" fill="#334155" stroke="#1E293B" strokeWidth="2" />
            {[0, 1, 2].map((i) => (
              <line key={i} x1={cx - 9} x2={cx + 9} y1={y + 18 + i * 7} y2={y + 22 + i * 7} stroke="#1E293B" strokeWidth="2" />
            ))}
          </g>
        );
      default:
        return (
          <g>
            <rect x={x} y={y} width={objW} height={objH} rx="8" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="3" />
            <text x={cx} y={y + objH / 2 + 8} textAnchor="middle" fontSize="24" fontWeight="900" fill="#fff">
              ?
            </text>
          </g>
        );
    }
  })();

  const settled = dropped && Math.abs(sim.current.v) < 0.02;

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "object", label: "Object" },
        { key: "liquid", label: "Liquid" },
        { key: "objDensity", label: "Object ρ", unit: "g/cm³", digits: 2 },
        { key: "liquidDensity", label: "Liquid ρ", unit: "g/cm³" },
        { key: "result", label: "Result" },
        { key: "submerged", label: "Under surface", unit: "%" },
      ]}
      chart={{ x: "objDensity", y: "submerged" }}
      onRecord={record}
      recordLabel="Drop and record"
      question={{ prompt: "An egg sinks in tap water. What could make it float?", options: ["Use a bigger glass", "Dissolve lots of salt in the water", "Use colder water", "Nothing can make it float"], answer: "Dissolve lots of salt in the water", why: "Salt makes the water denser than the egg (1.03 g/cm³), so the water pushes up harder than the egg's weight." }}
      readings={[
        { label: "Object density", value: `${props.density.toFixed(2)} g/cm³`, tone: "#7C3AED" },
        { label: "Liquid density", value: `${rhoL.toFixed(2)} g/cm³`, tone: "#0284C7" },
        { label: "Prediction", value: floats ? `Floats (${Math.round(submerged * 100)}% under)` : "Sinks", tone: floats ? "#16A34A" : "#DC2626" },
        { label: "Weight / Upthrust", value: `${weight.toFixed(2)} N / ${buoyant.toFixed(2)} N` },
      ]}
      controls={
        <>
          <div>
            <p className="mb-2 text-sm font-semibold">Object</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([...Object.keys(OBJECTS), "mystery"] as ObjKey[]).map((k) => (
                <button key={k} type="button" aria-pressed={obj === k} onClick={() => setObj(k)} className={cn("rounded-xl border px-2 py-2 text-xs font-semibold transition", obj === k ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:border-primary/40")}>
                  {k === "mystery" ? "Mystery ?" : OBJECTS[k as Exclude<ObjKey, "mystery">].label}
                </button>
              ))}
            </div>
          </div>
          {obj === "mystery" && (
            <div className="space-y-4 rounded-2xl bg-surface-2 p-3">
              <Slider label="Mass" value={mMass} min={10} max={300} step={1} unit="g" onChange={setMMass} />
              <Slider label="Volume" value={mVol} min={20} max={300} step={1} unit="cm³" onChange={setMVol} />
              <p className="text-xs text-muted">
                Density = mass ÷ volume = <b className="text-text">{(mMass / mVol).toFixed(3)} g/cm³</b>
              </p>
            </div>
          )}
          <Segmented label="Liquid" value={liquid} onChange={setLiquid} options={(Object.keys(LIQUIDS) as Liquid[]).map((k) => ({ value: k, label: LIQUIDS[k].label, color: LIQUIDS[k].color }))} />
          <button type="button" onClick={drop} className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-sm font-semibold hover:bg-surface-2">
            <ArrowDownToLine className="size-4" /> Drop it in
          </button>
        </>
      }
      theory={
        <>
          <p>
            <b>Density</b> is how much mass is packed into each cubic centimetre: <b>density = mass ÷ volume</b>.
          </p>
          <p>
            A liquid pushes up on anything in it. This push is called <b>upthrust</b> (buoyancy), and it equals the weight of liquid pushed aside (<b>Archimedes&apos; principle</b>).
          </p>
          <p className="rounded-xl bg-primary-soft/50 p-3 text-center font-bold text-text">Floats if object density &lt; liquid density</p>
          <p>
            A floating object sinks until the liquid it pushes aside weighs as much as it does. That&apos;s why the fraction under the surface equals <b>object density ÷ liquid density</b>. Ice is 92% under water, which is why most of an iceberg is hidden.
          </p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${props.label} in ${liq.label}: ${floats ? "floats" : "sinks"}`}>
          <defs>
            <linearGradient id="dens-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1E293B" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id="dens-liq" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={liq.color} stopOpacity=".55" />
              <stop offset="1" stopColor={liq.color} stopOpacity=".85" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="url(#dens-bg)" />
          <rect x="0" y={tank.y + tank.h + 4} width={W} height={H} fill="#334155" />
          {/* measuring marks */}
          {Array.from({ length: 9 }).map((_, i) => (
            <g key={i}>
              <line x1={tank.x + tank.w - 24} x2={tank.x + tank.w - 4} y1={tank.y + 40 + i * 32} y2={tank.y + 40 + i * 32} stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
            </g>
          ))}
          {/* liquid */}
          <rect x={tank.x + 4} y={surface} width={tank.w - 8} height={tank.y + tank.h - surface - 4} fill="url(#dens-liq)" />
          <path d={`M${tank.x + 4} ${surface} Q${tank.x + tank.w / 4} ${surface - 4} ${cx} ${surface} T${tank.x + tank.w - 4} ${surface}`} stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" />
          {objShape}
          {/* glass tank */}
          <rect x={tank.x} y={tank.y} width={tank.w} height={tank.h} rx="14" fill="none" stroke="#E2E8F0" strokeOpacity=".8" strokeWidth="5" />
          <rect x={tank.x + 14} y={tank.y + 16} width="10" height={tank.h - 40} rx="5" fill="#fff" opacity=".12" />
          {/* labels */}
          <text x={tank.x} y={tank.y + tank.h + 30} fill="#E2E8F0" fontSize="16" fontWeight="700">
            {liq.label} · {rhoL} g/cm³
          </text>
          <text x={W - 20} y={40} textAnchor="end" fill="#E2E8F0" fontSize="16" fontWeight="700">
            {props.label}: {props.density.toFixed(2)} g/cm³
          </text>
          {!dropped && (
            <text x={cx} y={tank.y - 14} textAnchor="middle" fill="#94A3B8" fontSize="14">
              Press &ldquo;Drop it in&rdquo;
            </text>
          )}
          {settled && (
            <g transform={`translate(${tank.x + tank.w + 24}, ${tank.y + 60})`}>
              <rect width="140" height="60" rx="14" fill={floats ? "#16A34A" : "#DC2626"} />
              <text x="70" y="38" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff">
                {floats ? "FLOATS" : "SINKS"}
              </text>
            </g>
          )}
          {/* force arrows: weight pulls down, upthrust pushes up */}
          {dropped && subNow > 0.05 && (() => {
            const mid = yTop + objH / 2;
            const wLen = Math.min(90, 24 + weight * 50);
            const uLen = Math.min(90, 24 + buoyant * 50);
            const wx = cx + objW / 2 + 26;
            const ux = cx - objW / 2 - 26;
            return (
              <g fontSize="13" fontWeight="700">
                <line x1={wx} y1={mid} x2={wx} y2={mid + wLen} stroke="#F87171" strokeWidth="5" strokeLinecap="round" />
                <path d={`M${wx - 8} ${mid + wLen - 6} L${wx} ${mid + wLen + 6} L${wx + 8} ${mid + wLen - 6}Z`} fill="#F87171" />
                <text x={wx + 10} y={mid + 14} fill="#FCA5A5">weight</text>
                <line x1={ux} y1={mid} x2={ux} y2={mid - uLen} stroke="#4ADE80" strokeWidth="5" strokeLinecap="round" />
                <path d={`M${ux - 8} ${mid - uLen + 6} L${ux} ${mid - uLen - 6} L${ux + 8} ${mid - uLen + 6}Z`} fill="#4ADE80" />
                <text x={ux - 10} y={mid - 4} textAnchor="end" fill="#86EFAC">upthrust</text>
              </g>
            );
          })()}
        </svg>
      }
    />
  );
}
