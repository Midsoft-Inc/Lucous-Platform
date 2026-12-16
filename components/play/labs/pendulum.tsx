"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { PlayProps } from "../router";
import { LabShell, Segmented, Slider, useFrame, useLab, type Challenge } from "./lab-kit";

const PLANETS = { earth: { g: 9.8, label: "Earth", sky: ["#38BDF8", "#E0F2FE"] }, moon: { g: 1.62, label: "Moon", sky: ["#0F172A", "#334155"] }, mars: { g: 3.71, label: "Mars", sky: ["#9A3412", "#FDBA74"] }, jupiter: { g: 24.79, label: "Jupiter", sky: ["#78350F", "#FDE68A"] } } as const;
type Planet = keyof typeof PLANETS;

const CHALLENGES: Challenge[] = [
  { id: "three", text: "Record at least 3 trials." },
  { id: "mass", text: "Record two trials that differ only in mass. Does the period change?" },
  { id: "seconds", text: "On Earth, find the length that gives a period of 2.0 s (a 'seconds pendulum')." },
  { id: "double", text: "Make the period double by changing only the length (record both trials)." },
  { id: "moon", text: "Take the pendulum to the Moon and record a trial." },
];

export function PendulumLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [length, setLength] = useState(1);
  const [mass, setMass] = useState(0.5);
  const [amp, setAmp] = useState(15);
  const [planet, setPlanet] = useState<Planet>("earth");
  const [running, setRunning] = useState(true);
  const g = PLANETS[planet].g;

  const sim = useRef({ theta: (15 * Math.PI) / 180, omega: 0, t: 0, lastCross: -1, period: 0, swings: 0 });
  const [, setTick] = useState(0);

  const reset = () => {
    sim.current = { theta: (amp * Math.PI) / 180, omega: 0, t: 0, lastCross: -1, period: 0, swings: 0 };
    setTick((n) => n + 1);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(reset, [length, amp, planet, mass]);

  useFrame((dt) => {
    const s = sim.current;
    // Integrate with small RK-style sub-steps for a stable swing.
    const steps = 8;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const prev = s.theta;
      const a = (-g / length) * Math.sin(s.theta) - 0.02 * s.omega;
      s.omega += a * h;
      s.theta += s.omega * h;
      s.t += h;
      // Crossing the centre moving right = one full period since the last such crossing.
      if (prev < 0 && s.theta >= 0) {
        if (s.lastCross >= 0) {
          s.period = s.t - s.lastCross;
          s.swings += 1;
        }
        s.lastCross = s.t;
      }
    }
    setTick((n) => (n + 1) % 1_000_000);
  }, running);

  const theory = 2 * Math.PI * Math.sqrt(length / g);
  const measured = sim.current.period;
  const T = measured || theory;

  const record = () => {
    const row = { length, mass, amp, g, period: Math.round(T * 1000) / 1000 };
    lab.addTrial(row);
    const trials = [...lab.trials, row];
    if (trials.length >= 3) lab.complete("three");
    const num = (v: unknown) => Number(v);
    for (const a of trials)
      for (const b of trials) {
        if (a === b) continue;
        if (num(a.length) === num(b.length) && num(a.g) === num(b.g) && num(a.amp) === num(b.amp) && num(a.mass) !== num(b.mass)) lab.complete("mass");
        if (num(a.g) === num(b.g) && num(a.mass) === num(b.mass) && Math.abs(num(b.period) / num(a.period) - 2) < 0.08 && num(b.length) !== num(a.length)) lab.complete("double");
      }
    if (planet === "earth" && Math.abs(T - 2) <= 0.05) lab.complete("seconds");
    if (planet === "moon") lab.complete("moon");
  };

  // Drawing
  const W = 800;
  const H = 520;
  const pivot = { x: W / 2, y: 60 };
  const scale = 170; // px per metre
  const L = length * scale;
  const th = sim.current.theta;
  const bob = { x: pivot.x + L * Math.sin(th), y: pivot.y + L * Math.cos(th) };
  const r = 14 + mass * 9;
  const ampRad = (amp * Math.PI) / 180;
  const [skyA, skyB] = PLANETS[planet].sky;

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "length", label: "Length", unit: "m" },
        { key: "mass", label: "Mass", unit: "kg" },
        { key: "amp", label: "Swing", unit: "°" },
        { key: "g", label: "g", unit: "m/s²" },
        { key: "period", label: "Period", unit: "s", digits: 3 },
      ]}
      chart={{ x: "length", y: "period" }}
      onRecord={record}
      question={{ prompt: "If you use a heavier bob (same length), the time for one swing will…", options: ["Get longer", "Get shorter", "Stay the same"], answer: "Stay the same", why: "The period depends only on length and gravity: T = 2π√(L/g). Mass cancels out." }}
      readings={[
        { label: "Period (measured)", value: measured ? `${measured.toFixed(2)} s` : "timing…", tone: "#EA580C" },
        { label: "Period (formula)", value: `${theory.toFixed(2)} s` },
        { label: "Full swings", value: String(sim.current.swings) },
        { label: "Gravity", value: `${g} m/s²` },
      ]}
      controls={
        <>
          <Slider label="Length" value={length} min={0.2} max={2.4} step={0.05} unit="m" digits={2} onChange={setLength} />
          <Slider label="Mass of bob" value={mass} min={0.1} max={2} step={0.1} unit="kg" digits={1} onChange={setMass} />
          <Slider label="Starting angle" value={amp} min={5} max={60} step={1} unit="°" onChange={setAmp} hint="Small angles (under 15°) match the formula best." />
          <Segmented label="Location" value={planet} onChange={setPlanet} options={(Object.keys(PLANETS) as Planet[]).map((k) => ({ value: k, label: PLANETS[k].label }))} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-sm font-semibold hover:bg-surface-2">
              {running ? <Pause className="size-4" /> : <Play className="size-4" />} {running ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={reset} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-sm font-semibold hover:bg-surface-2">
              <RotateCcw className="size-4" /> Release again
            </button>
          </div>
        </>
      }
      theory={
        <>
          <p>
            A <b>pendulum</b> is a weight (the bob) hanging from a fixed point. Its <b>time period</b> is the time for one complete back-and-forth swing.
          </p>
          <p className="rounded-xl bg-primary-soft/50 p-3 text-center text-base font-bold text-text">T = 2π √(L ÷ g)</p>
          <p>
            Longer string, slower swing: making the length <b>4 times</b> longer makes the period <b>2 times</b> longer. Stronger gravity pulls harder, so the swing is faster. The <b>mass</b> of the bob does not matter.
          </p>
          <p>Galileo noticed this while watching a swinging lamp in a cathedral. Pendulums kept time in clocks for nearly 300 years.</p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Pendulum swinging. Angle ${((th * 180) / Math.PI).toFixed(0)} degrees.`}>
          <defs>
            <linearGradient id="pend-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={skyA} />
              <stop offset="1" stopColor={skyB} />
            </linearGradient>
            <radialGradient id="pend-bob" cx="0.35" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#FED7AA" />
              <stop offset="0.5" stopColor="#F97316" />
              <stop offset="1" stopColor="#9A3412" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#pend-sky)" />
          {planet === "moon" && Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={(i * 97) % W} cy={(i * 53) % (H - 120)} r={1.2} fill="#fff" opacity={0.6} />)}
          <rect y={H - 50} width={W} height={50} fill={planet === "earth" ? "#4ADE80" : planet === "moon" ? "#94A3B8" : planet === "mars" ? "#C2410C" : "#B45309"} opacity={0.85} />
          {/* stand */}
          <rect x={pivot.x - 220} y={pivot.y - 22} width={440} height={16} rx={6} fill="#334155" />
          <rect x={pivot.x - 210} y={pivot.y - 10} width={10} height={H - 110} fill="#475569" />
          <rect x={pivot.x - 250} y={H - 60} width={90} height={14} rx={5} fill="#334155" />
          {/* swing arc and protractor */}
          <path d={`M ${pivot.x + L * Math.sin(-ampRad)} ${pivot.y + L * Math.cos(ampRad)} A ${L} ${L} 0 0 0 ${pivot.x + L * Math.sin(ampRad)} ${pivot.y + L * Math.cos(ampRad)}`} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="6 8" />
          <line x1={pivot.x} y1={pivot.y} x2={pivot.x} y2={pivot.y + L + 30} stroke="#fff" strokeOpacity=".35" strokeDasharray="4 6" />
          <path d={`M ${pivot.x} ${pivot.y + 50} A 50 50 0 0 ${th > 0 ? 0 : 1} ${pivot.x + 50 * Math.sin(th)} ${pivot.y + 50 * Math.cos(th)}`} fill="none" stroke="#FACC15" strokeWidth="3" />
          {/* string and bob */}
          <line x1={pivot.x} y1={pivot.y} x2={bob.x} y2={bob.y} stroke="#1E293B" strokeWidth="2.5" />
          <circle cx={pivot.x} cy={pivot.y} r="6" fill="#1E293B" />
          <ellipse cx={bob.x} cy={H - 48} rx={r * 0.9} ry={4} fill="#000" opacity=".15" />
          <circle cx={bob.x} cy={bob.y} r={r} fill="url(#pend-bob)" stroke="#7C2D12" strokeWidth="2" />
          <text x={bob.x} y={bob.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
            {mass.toFixed(1)}kg
          </text>
          {/* length ruler */}
          <g transform={`translate(${pivot.x + 240}, ${pivot.y})`}>
            <line x1="0" y1="0" x2="0" y2={L} stroke="#fff" strokeWidth="3" />
            <line x1="-8" y1="0" x2="8" y2="0" stroke="#fff" strokeWidth="3" />
            <line x1="-8" y1={L} x2="8" y2={L} stroke="#fff" strokeWidth="3" />
            <text x="14" y={L / 2} fill="#fff" fontSize="18" fontWeight="700">
              {length.toFixed(2)} m
            </text>
          </g>
          {/* stopwatch */}
          <g transform={`translate(${W - 130}, ${H - 120})`}>
            <rect width="110" height="56" rx="14" fill="#0F172A" opacity=".85" />
            <text x="55" y="24" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              TIME
            </text>
            <text x="55" y="45" textAnchor="middle" fill="#FDE68A" fontSize="20" fontWeight="800" fontFamily="monospace">
              {sim.current.t.toFixed(1)}s
            </text>
          </g>
        </svg>
      }
    />
  );
}
