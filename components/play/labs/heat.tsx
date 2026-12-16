"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FastForward, Flame, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "../kit";
import type { PlayProps } from "../router";
import { LabShell, Segmented, Slider, useFrame, useLab, type Challenge } from "./lab-kit";

const C_ICE = 2.1; // J/g°C
const C_WATER = 4.18;
const C_STEAM = 2.0;
const L_FUSION = 334; // J/g
const L_VAPOUR = 2260;
const START_T = -20;
const MAX_T = 130;

const PLACES = { sea: { label: "Sea level", boil: 100 }, hill: { label: "Shimla (2,200 m)", boil: 93 }, high: { label: "Leh (3,500 m)", boil: 88 } } as const;
type Place = keyof typeof PLACES;

type Phase = "solid" | "melting" | "liquid" | "boiling" | "gas";
const PHASE_LABEL: Record<Phase, string> = { solid: "Solid ice", melting: "Melting", liquid: "Liquid water", boiling: "Boiling", gas: "Steam (gas)" };

const CHALLENGES: Challenge[] = [
  { id: "melt", text: "Melt all the ice." },
  { id: "flat", text: "Record a reading while the ice is melting. What is the temperature?" },
  { id: "boil", text: "Boil the water." },
  { id: "mountain", text: "Boil water in Leh. Is the boiling point the same?" },
  { id: "salt", text: "Add salt and record a melting reading below 0 °C." },
];

type Sim = { energy: number; time: number; history: { t: number; T: number }[] };

export function HeatLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [mass, setMass] = useState(200);
  const [power, setPower] = useState(500);
  const [place, setPlace] = useState<Place>("sea");
  const [salt, setSalt] = useState(false);
  const [on, setOn] = useState(false);
  const [fast, setFast] = useState(false);
  const sim = useRef<Sim>({ energy: 0, time: 0, history: [{ t: 0, T: START_T }] });
  const [, setTick] = useState(0);

  const melt = salt ? -6 : 0;
  const boil = PLACES[place].boil + (salt ? 2 : 0);

  // Energy thresholds for each stage of the heating curve.
  const stages = useMemo(() => {
    const e1 = mass * C_ICE * (melt - START_T);
    const e2 = e1 + mass * L_FUSION;
    const e3 = e2 + mass * C_WATER * (boil - melt);
    const e4 = e3 + mass * L_VAPOUR;
    return { e1, e2, e3, e4 };
  }, [mass, melt, boil]);

  const state = (energy: number): { T: number; phase: Phase; frac: number } => {
    const { e1, e2, e3, e4 } = stages;
    if (energy < e1) return { T: START_T + energy / (mass * C_ICE), phase: "solid", frac: 0 };
    if (energy < e2) return { T: melt, phase: "melting", frac: (energy - e1) / (e2 - e1) };
    if (energy < e3) return { T: melt + (energy - e2) / (mass * C_WATER), phase: "liquid", frac: 1 };
    if (energy < e4) return { T: boil, phase: "boiling", frac: (energy - e3) / (e4 - e3) };
    return { T: Math.min(MAX_T, boil + (energy - e4) / (mass * C_STEAM)), phase: "gas", frac: 1 };
  };

  const reset = () => {
    sim.current = { energy: 0, time: 0, history: [{ t: 0, T: START_T }] };
    setOn(false);
    setTick((n) => n + 1);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(reset, [mass, place, salt]);

  useFrame((dt) => {
    const s = sim.current;
    const speed = fast ? 160 : 45; // simulated seconds per real second
    const simDt = dt * speed;
    s.energy += power * simDt;
    s.time += simDt;
    const now = state(s.energy);
    const last = s.history[s.history.length - 1];
    if (s.time - last.t > 4) s.history.push({ t: s.time, T: now.T });
    if (now.T >= MAX_T) setOn(false);
    if (now.phase === "liquid" || now.phase === "boiling" || now.phase === "gas") lab.complete("melt");
    if (now.phase === "boiling") {
      lab.complete("boil");
      if (place === "high") lab.complete("mountain");
    }
    setTick((n) => (n + 1) % 1e6);
  }, on);

  const cur = state(sim.current.energy);

  const record = () => {
    lab.addTrial({ time: Math.round(sim.current.time), temp: Math.round(cur.T * 10) / 10, state: PHASE_LABEL[cur.phase], mass, power, place: PLACES[place].label, salt: salt ? "Yes" : "No" });
    if (cur.phase === "melting") {
      lab.complete("flat");
      if (salt && cur.T < 0) lab.complete("salt");
    }
  };

  // ── Drawing ──
  const W = 900;
  const H = 500;
  const g = { x: 470, y: 40, w: 400, h: 300 };
  const tMax = Math.max(240, ...sim.current.history.map((p) => p.t)) * 1.05;
  const gx = (t: number) => g.x + (t / tMax) * g.w;
  const gy = (T: number) => g.y + g.h - ((T - START_T) / (MAX_T - START_T)) * g.h;
  const now = performance.now() / 1000;
  const iceLeft = cur.phase === "solid" ? 1 : cur.phase === "melting" ? 1 - cur.frac : 0;
  const waterLeft = cur.phase === "boiling" ? 1 - cur.frac : cur.phase === "gas" ? 0 : cur.phase === "solid" ? 0 : cur.frac;

  // Particle box: positions depend on the state.
  const particles = Array.from({ length: 30 }, (_, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const baseX = 40 + col * 26;
    const baseY = 380 + row * 18;
    const speed = cur.phase === "solid" ? 0.6 : cur.phase === "melting" ? 1 : cur.phase === "liquid" ? 2 : 4;
    const amp = cur.phase === "solid" ? 1.5 + (cur.T - START_T) / 20 : cur.phase === "melting" ? 3 + cur.frac * 6 : 0;
    if (amp) return { x: baseX + Math.sin(now * 9 * speed + i) * amp, y: baseY + Math.cos(now * 11 * speed + i * 2) * amp };
    // Bounce smoothly inside the box using triangle waves (spread by particle index).
    const tri = (v: number) => Math.abs(((v % 2) + 2) % 2 - 1);
    const gas = cur.phase === "gas" || (cur.phase === "boiling" && i / 30 < cur.frac);
    if (gas) return { x: 34 + tri(now * (0.35 + (i % 5) * 0.08) + i * 0.37) * 160, y: 360 + tri(now * (0.3 + (i % 4) * 0.09) + i * 0.61) * 112 };
    return { x: 34 + tri(now * 0.12 + i * 0.173) * 160, y: 418 + tri(now * 0.2 + i * 0.29) * 54 };
  });

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "time", label: "Time", unit: "s" },
        { key: "temp", label: "Temp", unit: "°C", digits: 1 },
        { key: "state", label: "State" },
        { key: "mass", label: "Mass", unit: "g" },
        { key: "power", label: "Heater", unit: "W" },
        { key: "place", label: "Place" },
        { key: "salt", label: "Salt" },
      ]}
      chart={{ x: "time", y: "temp", line: true }}
      onRecord={record}
      recordLabel="Record reading"
      question={{ prompt: "While ice is melting, if you keep heating it, its temperature will…", options: ["Keep rising", "Stay at 0 °C until all the ice melts", "Drop below 0 °C"], answer: "Stay at 0 °C until all the ice melts", why: "The heat energy is used to break the bonds holding the ice together (latent heat), not to raise the temperature." }}
      readings={[
        { label: "Temperature", value: `${cur.T.toFixed(1)} °C`, tone: cur.T > 50 ? "#DC2626" : cur.T < 0 ? "#2563EB" : "#EA580C" },
        { label: "State", value: PHASE_LABEL[cur.phase] },
        { label: "Time", value: `${Math.floor(sim.current.time)} s` },
        { label: "Energy given", value: `${(sim.current.energy / 1000).toFixed(1)} kJ` },
      ]}
      controls={
        <>
          <div className="flex gap-2">
            <button type="button" onClick={() => { sfx(on ? "click" : "whoosh"); setOn((v) => !v); }} className={cn("inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl font-bold transition", on ? "bg-rose-500 text-white" : "bg-slate-800 text-white")}>
              <Flame className="size-4" /> Heater {on ? "ON" : "OFF"}
            </button>
            <button type="button" onClick={() => setFast((v) => !v)} aria-pressed={fast} className={cn("inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border px-3 text-sm font-semibold", fast ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface")}>
              <FastForward className="size-4" />
            </button>
            <button type="button" onClick={reset} className="inline-flex h-12 items-center justify-center rounded-2xl border border-border bg-surface px-3 text-sm font-semibold" aria-label="Start again with fresh ice">
              <RotateCcw className="size-4" />
            </button>
          </div>
          <Slider label="Heater power" value={power} min={100} max={1500} step={50} unit="W" onChange={setPower} />
          <Slider label="Mass of ice" value={mass} min={50} max={500} step={25} unit="g" onChange={setMass} />
          <Segmented label="Location" value={place} onChange={setPlace} options={(Object.keys(PLACES) as Place[]).map((k) => ({ value: k, label: PLACES[k].label }))} />
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={salt} onChange={(e) => setSalt(e.target.checked)} className="size-4 accent-[rgb(var(--primary))]" /> Add salt to the ice
          </label>
          <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">
            Melting point: <b className="text-text">{melt} °C</b> · Boiling point: <b className="text-text">{boil} °C</b>
          </p>
        </>
      }
      theory={
        <>
          <p>
            Matter exists as <b>solid</b>, <b>liquid</b> and <b>gas</b>. Heating makes particles move faster. In a solid they vibrate in place, in a liquid they slide past each other, and in a gas they fly freely.
          </p>
          <p>
            During <b>melting</b> and <b>boiling</b> the temperature stays flat. The energy (called <b>latent heat</b>) goes into breaking the forces between particles. That&apos;s why the graph has two flat steps.
          </p>
          <p>
            Lower air pressure on mountains makes water boil at a <b>lower</b> temperature, so food takes longer to cook there (pressure cookers help!). Salt lowers the melting point of ice, which is why it&apos;s spread on icy roads.
          </p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Heating curve. ${PHASE_LABEL[cur.phase]} at ${cur.T.toFixed(1)} degrees Celsius`}>
          <rect width={W} height={H} fill="#0F172A" />
          {/* beaker on burner */}
          <g>
            <rect x="80" y="290" width="200" height="16" rx="4" fill="#475569" />
            <rect x="150" y="306" width="60" height="30" fill="#334155" />
            {on &&
              [0, 1, 2, 3, 4].map((i) => (
                <path key={i} d={`M${140 + i * 20} 290 q-8 -${18 + Math.sin(now * 12 + i) * 6} 0 -${30 + Math.sin(now * 9 + i) * 8} q8 ${14} 0 ${30}`} fill={i % 2 ? "#F97316" : "#FACC15"} opacity=".9" />
              ))}
            <path d="M100 100 L100 270 Q100 286 116 286 L244 286 Q260 286 260 270 L260 100" fill="#E0F2FE" fillOpacity=".06" stroke="#E2E8F0" strokeWidth="4" />
            {/* water */}
            {waterLeft > 0 && <rect x="104" y={282 - 130 * waterLeft} width="152" height={130 * waterLeft} rx="6" fill="#38BDF8" opacity=".7" />}
            {/* ice cubes */}
            {iceLeft > 0 &&
              [0, 1, 2, 3, 4].map((i) => {
                const size = 38 * Math.sqrt(iceLeft);
                const x = 112 + (i % 3) * 46 + (i > 2 ? 22 : 0);
                const y = 282 - size - (i > 2 ? size * 0.9 : 0) - (waterLeft > 0 ? 130 * waterLeft * 0.3 : 0);
                return <rect key={i} x={x} y={y} width={size} height={size} rx="6" fill="#E0F2FE" fillOpacity=".9" stroke="#BAE6FD" strokeWidth="2" transform={`rotate(${(i - 2) * 6} ${x + size / 2} ${y + size / 2})`} />;
              })}
            {/* bubbles */}
            {cur.phase === "boiling" &&
              Array.from({ length: 14 }).map((_, i) => {
                const p = (now * 0.9 + i * 0.13) % 1;
                return <circle key={i} cx={115 + ((i * 37) % 130)} cy={282 - p * 120 * Math.max(0.2, waterLeft)} r={3 + (i % 3)} fill="none" stroke="#fff" strokeWidth="1.5" opacity={1 - p} />;
              })}
            {/* steam */}
            {(cur.phase === "boiling" || cur.phase === "gas") &&
              Array.from({ length: 6 }).map((_, i) => {
                const p = (now * 0.35 + i / 6) % 1;
                return <ellipse key={i} cx={150 + i * 12 + Math.sin(now * 2 + i) * 12} cy={100 - p * 80} rx={12 + p * 20} ry={8 + p * 10} fill="#E2E8F0" opacity={0.5 * (1 - p)} />;
              })}
            {/* thermometer */}
            <rect x="220" y="40" width="12" height="230" rx="6" fill="#E2E8F0" />
            <rect x="223" y={40 + 220 * (1 - (cur.T - START_T) / (MAX_T - START_T))} width="6" height={220 * ((cur.T - START_T) / (MAX_T - START_T))} fill="#EF4444" />
            <text x="180" y="30" fill="#FDE68A" fontSize="22" fontWeight="800">
              {cur.T.toFixed(1)}°C
            </text>
          </g>

          {/* particle model */}
          <g>
            <rect x="24" y="350" width="180" height="130" rx="14" fill="#1E293B" stroke="#334155" />
            <text x="34" y="344" fill="#94A3B8" fontSize="12" fontWeight="700">
              PARTICLES
            </text>
            {particles.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r="7" fill={cur.phase === "solid" || cur.phase === "melting" ? "#7DD3FC" : cur.phase === "gas" ? "#F1F5F9" : "#38BDF8"} />
            ))}
          </g>
          <text x="214" y="420" fill="#E2E8F0" fontSize="15" fontWeight="700">
            {PHASE_LABEL[cur.phase]}
          </text>

          {/* graph */}
          <rect x={g.x} y={g.y} width={g.w} height={g.h} fill="#020617" stroke="#334155" />
          {[-20, 0, 20, 40, 60, 80, 100, 120].map((T) => (
            <g key={T}>
              <line x1={g.x} x2={g.x + g.w} y1={gy(T)} y2={gy(T)} stroke="#1E293B" />
              <text x={g.x - 8} y={gy(T) + 4} textAnchor="end" fill="#64748B" fontSize="11">
                {T}
              </text>
            </g>
          ))}
          <line x1={g.x} x2={g.x + g.w} y1={gy(melt)} y2={gy(melt)} stroke="#38BDF8" strokeDasharray="5 5" strokeOpacity=".6" />
          <line x1={g.x} x2={g.x + g.w} y1={gy(boil)} y2={gy(boil)} stroke="#F87171" strokeDasharray="5 5" strokeOpacity=".6" />
          <text x={g.x + g.w - 4} y={gy(melt) - 6} textAnchor="end" fill="#38BDF8" fontSize="11" fontWeight="700">
            melting {melt}°C
          </text>
          <text x={g.x + g.w - 4} y={gy(boil) - 6} textAnchor="end" fill="#F87171" fontSize="11" fontWeight="700">
            boiling {boil}°C
          </text>
          <path d={[...sim.current.history, { t: sim.current.time, T: cur.T }].map((p, i) => `${i ? "L" : "M"}${gx(p.t).toFixed(1)} ${gy(p.T).toFixed(1)}`).join(" ")} fill="none" stroke="#FACC15" strokeWidth="3" strokeLinejoin="round" />
          <circle cx={gx(sim.current.time)} cy={gy(cur.T)} r="6" fill="#FACC15" />
          <text x={g.x + g.w / 2} y={g.y + g.h + 28} textAnchor="middle" fill="#94A3B8" fontSize="12">
            Time (s) →
          </text>
          <text x={g.x} y={g.y - 12} fill="#94A3B8" fontSize="12" fontWeight="700">
            TEMPERATURE (°C) AGAINST TIME
          </text>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <text key={f} x={g.x + f * g.w} y={g.y + g.h + 14} textAnchor="middle" fill="#64748B" fontSize="10">
              {Math.round(f * tMax)}
            </text>
          ))}
        </svg>
      }
    />
  );
}
