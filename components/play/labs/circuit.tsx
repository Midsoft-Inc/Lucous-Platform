"use client";

import { useEffect, useRef, useState } from "react";
import { Power } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "../kit";
import type { PlayProps } from "../router";
import { LabShell, Segmented, Slider, useFrame, useLab, type Challenge } from "./lab-kit";

type Pt = [number, number];
type Layout = "series" | "parallel";

const CHALLENGES: Challenge[] = [
  { id: "light", text: "Close the switch and light a bulb." },
  { id: "ohm", text: "Record 3 trials with different voltages but the same bulbs. Is V ÷ I always the same?" },
  { id: "compare", text: "Record 2 bulbs in series and 2 bulbs in parallel at the same voltage. Which are brighter?" },
  { id: "break", text: "Unscrew one bulb in a parallel circuit and keep the others glowing." },
  { id: "big", text: "Push the total current above 2 A." },
];

/** Positions of evenly spaced dots along a polyline, shifted by `offset` pixels. */
function dotsOn(points: Pt[], offset: number, spacing: number) {
  const segs: { a: Pt; b: Pt; len: number; start: number }[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, len, start: total });
    total += len;
  }
  const out: Pt[] = [];
  const shift = ((offset % spacing) + spacing) % spacing;
  for (let d = shift; d < total; d += spacing) {
    const s = segs.find((x) => d >= x.start && d < x.start + x.len) ?? segs[segs.length - 1];
    const t = (d - s.start) / s.len;
    out.push([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]);
  }
  return out;
}

export function CircuitLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [voltage, setVoltage] = useState(6);
  const [resistance, setResistance] = useState(6);
  const [bulbs, setBulbs] = useState(2);
  const [layout, setLayout] = useState<Layout>("series");
  const [closed, setClosed] = useState(false);
  const [unscrewed, setUnscrewed] = useState<number | null>(null);
  const flow = useRef(0);
  const [, setTick] = useState(0);

  const active = Array.from({ length: bulbs }, (_, i) => i !== unscrewed);
  const activeCount = active.filter(Boolean).length;
  const open = !closed || (layout === "series" && unscrewed !== null && unscrewed < bulbs) || activeCount === 0;
  const totalR = layout === "series" ? bulbs * resistance : resistance / Math.max(1, activeCount);
  const current = open ? 0 : voltage / totalR;
  const bulbCurrent = (i: number) => (open || !active[i] ? 0 : layout === "series" ? current : voltage / resistance);
  const bulbPower = (i: number) => bulbCurrent(i) ** 2 * resistance;
  const bulbVoltage = (i: number) => bulbCurrent(i) * resistance;

  useFrame((dt) => {
    flow.current += dt * Math.min(220, 40 + current * 70);
    setTick((n) => (n + 1) % 1e6);
  }, current > 0);

  const toggleSwitch = () => {
    sfx(closed ? "click" : "pop");
    setClosed(!closed);
  };

  const { complete, loaded } = lab;
  const brokenParallel = layout === "parallel" && unscrewed !== null && unscrewed < bulbs && bulbs >= 2;
  useEffect(() => {
    if (!loaded || current <= 0) return;
    complete("light");
    if (current > 2) complete("big");
    if (brokenParallel) complete("break");
  }, [loaded, current, brokenParallel, complete]);

  const record = () => {
    const row = { layout, bulbs, voltage, resistance, totalR: Math.round(totalR * 100) / 100, current: Math.round(current * 1000) / 1000, power: Math.round(bulbPower(active.findIndex(Boolean)) * 100) / 100 };
    lab.addTrial(row);
    const trials = [...lab.trials, row];
    const key = (t: (typeof trials)[number]) => `${t.layout}-${t.bulbs}-${t.resistance}`;
    const groups = new Map<string, Set<number>>();
    for (const t of trials) if (Number(t.current) > 0) groups.set(key(t), (groups.get(key(t)) ?? new Set()).add(Number(t.voltage)));
    if ([...groups.values()].some((s) => s.size >= 3)) lab.complete("ohm");
    const s2 = trials.filter((t) => t.layout === "series" && t.bulbs === 2 && Number(t.current) > 0);
    const p2 = trials.filter((t) => t.layout === "parallel" && t.bulbs === 2 && Number(t.current) > 0);
    if (s2.some((a) => p2.some((b) => a.voltage === b.voltage))) lab.complete("compare");
  };

  // ── Drawing ──
  const W = 860;
  const H = 480;
  const L = 110;
  const R = 760;
  const T = 90;
  const B = 400;
  const branchX = [R - 2 * 150, R - 150, R].slice(3 - bulbs);
  const seriesX = Array.from({ length: bulbs }, (_, i) => 330 + (i + 0.5) * ((R - 40 - 330) / bulbs));
  const loop: Pt[] = [[L, B], [L, T], [R, T], [R, B], [L, B]];

  const bulb = (x: number, y: number, i: number) => {
    const p = bulbPower(i);
    const glow = Math.min(1, p / 12);
    const on = p > 0.01;
    return (
      <g transform={`translate(${x}, ${y})`} className="cursor-pointer" onClick={() => {
        sfx("click");
        setUnscrewed(unscrewed === i ? null : i);
      }}>
        {on && <circle r={30 + glow * 50} fill="#FDE047" opacity={0.15 + glow * 0.45} style={{ filter: "blur(8px)" }} />}
        <rect x="-14" y="18" width="28" height="18" rx="3" fill={active[i] ? "#94A3B8" : "#475569"} stroke="#334155" strokeWidth="2" />
        <path d="M-14 23 H14 M-14 29 H14" stroke="#64748B" strokeWidth="2" />
        {active[i] ? (
          <>
            <circle r="24" fill={on ? `rgba(254, 240, 138, ${0.4 + glow * 0.6})` : "rgba(226,232,240,0.35)"} stroke={on ? "#FACC15" : "#CBD5E1"} strokeWidth="3" />
            <path d="M-7 18 L-5 2 Q0 -8 5 2 L7 18" fill="none" stroke={on ? "#F59E0B" : "#64748B"} strokeWidth="2.5" />
          </>
        ) : (
          <text y="-6" textAnchor="middle" fontSize="12" fontWeight="700" fill="#F87171">
            unscrewed
          </text>
        )}
        <text y={on ? 60 : 54} textAnchor="middle" fontSize="12" fontWeight="700" fill="#E2E8F0">
          {active[i] ? `${bulbVoltage(i).toFixed(1)} V · ${(p).toFixed(1)} W` : "tap to fit"}
        </text>
      </g>
    );
  };

  const dotPaths: Pt[][] =
    layout === "series"
      ? [loop]
      : branchX.map((x, i) => (active[i] ? ([[L, B], [L, T], [x, T], [x, B], [L, B]] as Pt[]) : [])).filter((p) => p.length);

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "layout", label: "Layout" },
        { key: "bulbs", label: "Bulbs" },
        { key: "voltage", label: "Voltage", unit: "V" },
        { key: "resistance", label: "R each", unit: "Ω" },
        { key: "totalR", label: "Total R", unit: "Ω" },
        { key: "current", label: "Current", unit: "A", digits: 3 },
        { key: "power", label: "Bulb power", unit: "W" },
      ]}
      chart={{ x: "voltage", y: "current" }}
      onRecord={record}
      recordLabel="Record meter readings"
      question={{ prompt: "Two identical bulbs on the same battery. Which way are they brighter?", options: ["Connected in series", "Connected in parallel", "Both the same"], answer: "Connected in parallel", why: "In parallel, every bulb gets the full battery voltage. In series they share it, so each bulb gets less power." }}
      readings={[
        { label: "Current (ammeter)", value: `${current.toFixed(2)} A`, tone: "#EA580C" },
        { label: "Battery", value: `${voltage} V` },
        { label: "Total resistance", value: open ? "open circuit" : `${totalR.toFixed(1)} Ω` },
        { label: "V ÷ I", value: current > 0 ? `${(voltage / current).toFixed(1)} Ω` : "–" },
      ]}
      controls={
        <>
          <button type="button" onClick={toggleSwitch} className={cn("flex h-12 w-full items-center justify-center gap-2 rounded-2xl font-bold transition", closed ? "bg-emerald-500 text-white" : "bg-slate-800 text-white")}>
            <Power className="size-4" /> Switch {closed ? "ON (closed)" : "OFF (open)"}
          </button>
          <Slider label="Battery voltage" value={voltage} min={1.5} max={12} step={1.5} unit="V" digits={1} onChange={setVoltage} />
          <Slider label="Resistance of each bulb" value={resistance} min={2} max={20} step={1} unit="Ω" onChange={setResistance} />
          <Segmented
            label="Number of bulbs"
            value={String(bulbs)}
            onChange={(v) => {
              setBulbs(Number(v));
              setUnscrewed(null);
            }}
            options={["1", "2", "3"].map((v) => ({ value: v, label: v }))}
          />
          <Segmented
            label="Connection"
            value={layout}
            onChange={(v) => {
              setLayout(v);
              setUnscrewed(null);
            }}
            options={[
              { value: "series", label: "Series" },
              { value: "parallel", label: "Parallel" },
            ]}
          />
          <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">Tip: tap a bulb in the picture to unscrew it. What happens to the others?</p>
        </>
      }
      theory={
        <>
          <p>
            <b>Ohm&apos;s law</b>: the current through a conductor is proportional to the voltage across it.
          </p>
          <p className="rounded-xl bg-primary-soft/50 p-3 text-center text-base font-bold text-text">V = I × R</p>
          <p>
            In <b>series</b>, there is one path: the resistances add up (R = R₁ + R₂ + …) and removing one bulb breaks the whole circuit.
          </p>
          <p>
            In <b>parallel</b>, each bulb has its own path and gets the full voltage. Adding more bulbs lowers the total resistance, so the battery gives <b>more</b> current. This is how the lights in your home are wired.
          </p>
          <p>Brightness depends on power: P = V × I = I²R.</p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${layout} circuit with ${bulbs} bulbs, current ${current.toFixed(2)} amps`}>
          <defs>
            <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0 H0 V24" fill="none" stroke="#1E293B" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill="#0F172A" />
          <rect width={W} height={H} fill="url(#grid)" />
          {/* wires */}
          {layout === "series" ? (
            <path d={`M${L} ${B} V${T} H${R} V${B} H${L}`} fill="none" stroke="#F59E0B" strokeWidth="6" strokeLinejoin="round" />
          ) : (
            <>
              <path d={`M${branchX[0]} ${B} H${L} V${T} H${R}`} fill="none" stroke="#F59E0B" strokeWidth="6" strokeLinejoin="round" />
              <path d={`M${L} ${B} H${R}`} fill="none" stroke="#F59E0B" strokeWidth="6" />
              {branchX.map((x) => (
                <path key={x} d={`M${x} ${T} V${B}`} stroke="#F59E0B" strokeWidth="6" />
              ))}
            </>
          )}
          {/* electrons */}
          {current > 0 &&
            dotPaths.map((p, k) =>
              dotsOn(p, flow.current, 34).map(([x, y], i) => (layout === "parallel" && x === L && k > 0 ? null : <circle key={`${k}-${i}`} cx={x} cy={y} r="4" fill="#38BDF8" opacity=".9" />)),
            )}
          {/* battery */}
          <g transform={`translate(${L}, ${(T + B) / 2})`}>
            <rect x="-28" y="-60" width="56" height="120" rx="10" fill="#1E293B" stroke="#F59E0B" strokeWidth="3" />
            <rect x="-28" y="-60" width="56" height="34" rx="10" fill="#EA580C" />
            <rect x="-10" y="-70" width="20" height="10" rx="3" fill="#94A3B8" />
            <text y="-37" textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">
              +
            </text>
            <text y="18" textAnchor="middle" fontSize="16" fontWeight="800" fill="#FDE68A">
              {voltage}V
            </text>
          </g>
          {/* switch */}
          <g transform={`translate(${(L + (layout === "series" ? R : branchX[0])) / 2 - 20}, ${T})`} className="cursor-pointer" onClick={toggleSwitch}>
            <rect x="-30" y="-14" width="100" height="28" fill="#0F172A" />
            <circle cx="-22" r="7" fill="#E2E8F0" />
            <circle cx="62" r="7" fill="#E2E8F0" />
            <line x1="-22" y1="0" x2={closed ? 62 : 50} y2={closed ? 0 : -34} stroke="#E2E8F0" strokeWidth="6" strokeLinecap="round" />
            <text x="20" y="34" textAnchor="middle" fontSize="12" fontWeight="700" fill={closed ? "#4ADE80" : "#94A3B8"}>
              {closed ? "ON" : "OFF"}
            </text>
          </g>
          {/* ammeter */}
          <g transform={`translate(${(L + 320) / 2 + 20}, ${B})`}>
            <circle r="26" fill="#0F172A" stroke="#38BDF8" strokeWidth="3" />
            <text y="-4" textAnchor="middle" fontSize="13" fontWeight="900" fill="#38BDF8">
              A
            </text>
            <text y="12" textAnchor="middle" fontSize="11" fontWeight="700" fill="#E2E8F0">
              {current.toFixed(2)}
            </text>
          </g>
          {/* bulbs */}
          {layout === "series"
            ? seriesX.map((x, i) => (
                <g key={i}>
                  <rect x={x - 26} y={B - 8} width="52" height="16" fill="#0F172A" />
                  {bulb(x, B - 40, i)}
                </g>
              ))
            : branchX.map((x, i) => (
                <g key={i}>
                  <rect x={x - 8} y={(T + B) / 2 - 30} width="16" height="60" fill="#0F172A" />
                  {bulb(x, (T + B) / 2 - 18, i)}
                </g>
              ))}
          <text x={W - 16} y={H - 14} textAnchor="end" fontSize="12" fill="#64748B">
            Blue dots show the flow of electrons
          </text>
        </svg>
      }
    />
  );
}
