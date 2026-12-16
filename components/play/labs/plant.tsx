"use client";

import { useRef, useState } from "react";
import { FastForward, Play, RotateCcw } from "lucide-react";
import { sfx } from "../kit";
import type { PlayProps } from "../router";
import { LabShell, Segmented, Slider, useFrame, useLab, type Challenge } from "./lab-kit";

const LIGHT_COLORS = { white: { label: "White", hex: "#FEF9C3", factor: 1 }, red: { label: "Red", hex: "#FCA5A5", factor: 0.9 }, blue: { label: "Blue", hex: "#93C5FD", factor: 0.85 }, green: { label: "Green", hex: "#86EFAC", factor: 0.3 } } as const;
type LightColor = keyof typeof LIGHT_COLORS;
const CO2 = { low: { label: "Low", factor: 0.55 }, normal: { label: "Normal", factor: 1 }, high: { label: "High", factor: 1.25 } } as const;
type Co2 = keyof typeof CO2;
const DAYS = 14;

const CHALLENGES: Challenge[] = [
  { id: "grow", text: "Grow a plant for all 14 days." },
  { id: "tall", text: "Grow a healthy plant taller than 25 cm." },
  { id: "dark", text: "Grow a plant with very little light (under 10%). What happens?" },
  { id: "green", text: "Compare green light with white light (finish a run with each)." },
  { id: "temp", text: "Finish runs at 3 different temperatures to find the best one." },
];

/** Growth model: each factor is 0–1(ish); their product scales daily growth. */
function factors(light: number, color: LightColor, water: number, temp: number, co2: Co2) {
  const l = (light / (light + 25)) * 1.25 * LIGHT_COLORS[color].factor;
  const w = water < 10 ? 0.05 : water < 40 ? water / 40 : water <= 75 ? 1 : Math.max(0.2, 1 - (water - 75) / 35);
  const t = Math.exp(-(((temp - 25) / 8) ** 2));
  const c = CO2[co2].factor;
  return { l, w, t, c, rate: l * w * t * c };
}

export function PlantLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [light, setLight] = useState(70);
  const [color, setColor] = useState<LightColor>("white");
  const [water, setWater] = useState(60);
  const [temp, setTemp] = useState(25);
  const [co2, setCo2] = useState<Co2>("normal");
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const sim = useRef({ day: 0, height: 2, history: [{ day: 0, h: 2 }] as { day: number; h: number }[], bubbles: [] as { x: number; y: number; r: number; id: number }[], finished: false });
  const [, setTick] = useState(0);
  const f = factors(light, color, water, temp, co2);
  const dark = light < 10;
  const wilting = water < 15 || temp > 38 || temp < 6;
  const health = Math.max(0, Math.min(1, f.w * f.t * (dark ? 0.5 : 1)));

  const reset = () => {
    sim.current = { day: 0, height: 2, history: [{ day: 0, h: 2 }], bubbles: [], finished: false };
    setRunning(false);
    setTick((n) => n + 1);
  };

  useFrame((dt) => {
    const s = sim.current;
    const daysPerSec = fast ? 3 : 0.9;
    const step = dt * daysPerSec;
    // In very dim light plants stretch (etiolation): a little growth, but weak.
    const growth = (2.4 * f.rate + (dark ? 0.6 : 0)) * step;
    s.day = Math.min(DAYS, s.day + step);
    s.height = Math.min(60, s.height + growth);
    if (Math.floor(s.day * 2) !== Math.floor((s.day - step) * 2)) s.history.push({ day: Math.round(s.day * 10) / 10, h: s.height });
    // Oxygen bubbles from photosynthesis.
    if (Math.random() < f.rate * dt * 14) s.bubbles.push({ x: 360 + (Math.random() - 0.5) * 80, y: 380 - s.height * 5 * Math.random(), r: 2 + Math.random() * 4, id: Math.random() });
    s.bubbles = s.bubbles.map((b) => ({ ...b, y: b.y - dt * 60 })).filter((b) => b.y > 40).slice(-60);
    if (s.day >= DAYS && !s.finished) {
      s.finished = true;
      setRunning(false);
      finish();
    }
    setTick((n) => (n + 1) % 1e6);
  }, running);

  const finish = () => {
    sfx("level");
    const s = sim.current;
    const row = { light, color: LIGHT_COLORS[color].label, water, temp, co2: CO2[co2].label, height: Math.round(s.height * 10) / 10, health: Math.round(health * 100) };
    lab.addTrial(row);
    const trials = [...lab.trials, row];
    lab.complete("grow");
    if (s.height > 25 && health > 0.6) lab.complete("tall");
    if (light < 10) lab.complete("dark");
    if (trials.some((t) => t.color === "Green") && trials.some((t) => t.color === "White")) lab.complete("green");
    if (new Set(trials.map((t) => t.temp)).size >= 3) lab.complete("temp");
  };

  const record = () => {
    if (sim.current.day >= DAYS) reset();
    sfx("pop");
    setRunning(true);
  };

  // ── Drawing ──
  const W = 760;
  const H = 500;
  const s = sim.current;
  const soilY = 400;
  const stemTop = soilY - s.height * 5.2;
  const leafColor = wilting ? "#A16207" : dark ? "#D9F99D" : health > 0.7 ? "#16A34A" : "#65A30D";
  const leafDark = wilting ? "#713F12" : dark ? "#BEF264" : "#14532D";
  const droop = wilting ? 0.6 : 0;
  const sway = Math.sin(performance.now() / 900) * 3;
  const leaves = Math.max(0, Math.floor(s.height / 3.5));
  const lc = LIGHT_COLORS[color];
  const lamp = light / 100;

  const leafPath = (side: 1 | -1, size: number) => `M0 0 Q${side * size * 0.6} ${-size * 0.55 + droop * size} ${side * size} ${droop * size * 0.8} Q${side * size * 0.5} ${size * 0.25 + droop * size * 0.5} 0 0Z`;

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "light", label: "Light", unit: "%" },
        { key: "color", label: "Colour" },
        { key: "water", label: "Water", unit: "%" },
        { key: "temp", label: "Temp", unit: "°C" },
        { key: "co2", label: "CO₂" },
        { key: "height", label: "Height", unit: "cm" },
        { key: "health", label: "Health", unit: "%" },
      ]}
      chart={{ x: "light", y: "height" }}
      onRecord={record}
      recordLabel={running ? "Growing…" : s.day >= DAYS ? "Plant a new seed" : s.day > 0 ? "Continue growing" : "Start 14-day experiment"}
      question={{ prompt: "A plant is grown under green light only. Compared with white light, it will grow…", options: ["Faster", "About the same", "Much slower"], answer: "Much slower", why: "Leaves look green because chlorophyll reflects green light. It mostly absorbs red and blue, so green light gives little energy for photosynthesis." }}
      readings={[
        { label: "Day", value: `${Math.floor(s.day)} / ${DAYS}`, tone: "#16A34A" },
        { label: "Height", value: `${s.height.toFixed(1)} cm`, tone: "#EA580C" },
        { label: "Photosynthesis", value: `${Math.round(f.rate * 100)}%` },
        { label: "Health", value: wilting ? "Wilting" : dark ? "Pale, stretched" : health > 0.7 ? "Healthy" : "Weak" },
      ]}
      controls={
        <>
          <Slider label="Light intensity" value={light} min={0} max={100} step={5} unit="%" onChange={setLight} />
          <Segmented label="Light colour" value={color} onChange={setColor} options={(Object.keys(LIGHT_COLORS) as LightColor[]).map((k) => ({ value: k, label: LIGHT_COLORS[k].label, color: LIGHT_COLORS[k].hex }))} />
          <Slider label="Water each day" value={water} min={0} max={100} step={5} unit="%" onChange={setWater} hint="Too little dries the plant; too much rots the roots." />
          <Slider label="Temperature" value={temp} min={0} max={45} step={1} unit="°C" onChange={setTemp} />
          <Segmented label="Carbon dioxide" value={co2} onChange={setCo2} options={(Object.keys(CO2) as Co2[]).map((k) => ({ value: k, label: CO2[k].label }))} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setFast((v) => !v)} aria-pressed={fast} className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold ${fast ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface hover:bg-surface-2"}`}>
              <FastForward className="size-4" /> Fast
            </button>
            <button type="button" onClick={() => setRunning((r) => !r)} disabled={s.day >= DAYS} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-sm font-semibold hover:bg-surface-2 disabled:opacity-40">
              <Play className="size-4" /> {running ? "Pause" : "Run"}
            </button>
            <button type="button" onClick={reset} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-sm font-semibold hover:bg-surface-2">
              <RotateCcw className="size-4" /> Reset
            </button>
          </div>
        </>
      }
      theory={
        <>
          <p>
            Green plants make their own food by <b>photosynthesis</b>:
          </p>
          <p className="rounded-xl bg-primary-soft/50 p-3 text-center text-sm font-bold text-text">carbon dioxide + water → glucose + oxygen (with sunlight and chlorophyll)</p>
          <p>
            Growth is limited by whichever factor is in shortest supply: <b>light</b>, <b>water</b>, <b>carbon dioxide</b> or a suitable <b>temperature</b>. This is called a <b>limiting factor</b>.
          </p>
          <p>Plants in the dark grow tall, thin and pale looking for light. Green light helps least, because chlorophyll reflects green and absorbs red and blue. The bubbles in the picture are the oxygen being released.</p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Plant, day ${Math.floor(s.day)}, height ${s.height.toFixed(1)} centimetres`}>
          <defs>
            <linearGradient id="pl-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0F172A" />
              <stop offset="1" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id="pl-lamp" cx="0.5" cy="0" r="0.9">
              <stop offset="0" stopColor={lc.hex} stopOpacity={0.15 + lamp * 0.55} />
              <stop offset="1" stopColor={lc.hex} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#pl-bg)" />
          {/* lamp and light cone */}
          <path d={`M330 70 L390 70 L${380 + 260} ${soilY} L${380 - 260} ${soilY} Z`} fill="url(#pl-lamp)" />
          <rect x="300" y="30" width="160" height="40" rx="12" fill="#334155" />
          <rect x="316" y="64" width="128" height="10" rx="5" fill={lc.hex} opacity={0.3 + lamp * 0.7} />
          <line x1="380" y1="0" x2="380" y2="30" stroke="#475569" strokeWidth="4" />
          {/* thermometer */}
          <g transform="translate(70, 120)">
            <rect x="-8" y="0" width="16" height="200" rx="8" fill="#E2E8F0" />
            <rect x="-4" y={200 - (temp / 45) * 190} width="8" height={(temp / 45) * 190} rx="4" fill={temp > 32 ? "#EF4444" : temp < 12 ? "#3B82F6" : "#F97316"} />
            <circle cx="0" cy="208" r="14" fill={temp > 32 ? "#EF4444" : temp < 12 ? "#3B82F6" : "#F97316"} />
            <text x="0" y="250" textAnchor="middle" fill="#E2E8F0" fontSize="15" fontWeight="700">
              {temp}°C
            </text>
          </g>
          {/* CO2 cloud */}
          <g transform="translate(640, 150)" opacity={co2 === "low" ? 0.35 : co2 === "normal" ? 0.65 : 1}>
            <ellipse cx="0" cy="0" rx="50" ry="26" fill="#94A3B8" />
            <ellipse cx="-30" cy="6" rx="26" ry="18" fill="#94A3B8" />
            <ellipse cx="30" cy="8" rx="28" ry="18" fill="#94A3B8" />
            <text x="0" y="8" textAnchor="middle" fill="#0F172A" fontSize="16" fontWeight="800">
              CO₂
            </text>
          </g>
          {/* bubbles */}
          {s.bubbles.map((b) => (
            <circle key={b.id} cx={b.x} cy={b.y} r={b.r} fill="none" stroke="#7DD3FC" strokeWidth="1.5" opacity=".8" />
          ))}
          {/* stem and leaves */}
          <g transform={`translate(380, ${soilY})`}>
            <path d={`M0 0 Q${sway + (dark ? 10 : 4)} ${-(soilY - stemTop) / 2} ${sway} ${-(soilY - stemTop)}`} stroke={dark ? "#D9F99D" : wilting ? "#A16207" : "#15803D"} strokeWidth={dark ? 3 : 4 + s.height / 12} fill="none" strokeLinecap="round" />
            {Array.from({ length: leaves }).map((_, i) => {
              const t = (i + 1) / (leaves + 1);
              const y = -(soilY - stemTop) * t;
              const side = i % 2 === 0 ? 1 : -1;
              const size = (dark ? 10 : 16) + Math.min(20, s.height / 2) * (1 - t * 0.4);
              return (
                <g key={i} transform={`translate(${sway * t}, ${y}) rotate(${side * -18})`}>
                  <path d={leafPath(side as 1 | -1, size)} fill={leafColor} stroke={leafDark} strokeWidth="1.5" />
                  <path d={`M0 0 L${side * size * 0.85} ${droop * size * 0.6}`} stroke={leafDark} strokeWidth="1" opacity=".6" />
                </g>
              );
            })}
            {s.height > 3 && (
              <g transform={`translate(${sway}, ${-(soilY - stemTop)})`}>
                <path d={leafPath(1, 12)} fill={leafColor} transform="rotate(-60)" />
                <path d={leafPath(-1, 12)} fill={leafColor} transform="rotate(60)" />
              </g>
            )}
          </g>
          {/* pot */}
          <path d="M300 395 L460 395 L445 470 L315 470 Z" fill="#C2410C" stroke="#7C2D12" strokeWidth="3" />
          <rect x="290" y="385" width="180" height="22" rx="6" fill="#EA580C" stroke="#7C2D12" strokeWidth="3" />
          <ellipse cx="380" cy="392" rx="84" ry="8" fill={water < 15 ? "#A16207" : water > 80 ? "#1C1917" : "#44403C"} />
          {water > 80 && <ellipse cx="380" cy="391" rx="60" ry="4" fill="#38BDF8" opacity=".5" />}
          {/* ruler */}
          <g transform={`translate(520, ${soilY})`}>
            <rect x="0" y="-320" width="34" height="320" rx="4" fill="#FDE68A" opacity=".9" />
            {Array.from({ length: 13 }).map((_, i) => (
              <g key={i}>
                <line x1="0" x2={i % 2 === 0 ? 14 : 8} y1={-i * 26} y2={-i * 26} stroke="#78350F" strokeWidth="2" />
                {i % 2 === 0 && (
                  <text x="16" y={-i * 26 + 4} fontSize="10" fill="#78350F" fontWeight="700">
                    {i * 5}
                  </text>
                )}
              </g>
            ))}
            <line x1="-150" x2="34" y1={-s.height * 5.2} y2={-s.height * 5.2} stroke="#F97316" strokeWidth="2" strokeDasharray="4 4" />
          </g>
          {/* mini growth chart */}
          <g transform="translate(590, 300)">
            <rect width="150" height="110" rx="12" fill="#0F172A" stroke="#334155" />
            <text x="10" y="18" fill="#94A3B8" fontSize="11" fontWeight="700">
              HEIGHT OVER DAYS
            </text>
            <path
              d={s.history.map((p, i) => `${i ? "L" : "M"}${10 + (p.day / DAYS) * 130} ${100 - Math.min(60, p.h) * 1.3}`).join(" ")}
              fill="none"
              stroke="#4ADE80"
              strokeWidth="2.5"
            />
          </g>
          <text x="380" y={H - 8} textAnchor="middle" fill="#94A3B8" fontSize="13" fontWeight="700">
            Day {Math.floor(s.day)}
          </text>
        </svg>
      }
    />
  );
}
