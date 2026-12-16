"use client";

import { useMemo, useRef, useState } from "react";
import { Crosshair, Rocket } from "lucide-react";
import { randInt } from "@/lib/play/questions";
import { sfx } from "../kit";
import type { PlayProps } from "../router";
import { LabShell, Segmented, Slider, useFrame, useLab, type Challenge } from "./lab-kit";

const WORLDS = { earth: { g: 9.8, label: "Earth" }, moon: { g: 1.62, label: "Moon" }, mars: { g: 3.71, label: "Mars" }, jupiter: { g: 24.79, label: "Jupiter" } } as const;
type World = keyof typeof WORLDS;
const TRAIL_COLORS = ["#F97316", "#22D3EE", "#A3E635", "#F472B6", "#FACC15"];

const CHALLENGES: Challenge[] = [
  { id: "hit", text: "Hit the bullseye target." },
  { id: "best", text: "At the same speed, launch at 30°, 45° and 60°. Which goes farthest?" },
  { id: "pair", text: "Find two different angles (same speed) that land at the same distance." },
  { id: "high", text: "Reach a maximum height of more than 25 m." },
  { id: "moon", text: "Launch on the Moon. How much farther does it go?" },
];

type Shot = { angle: number; speed: number; h0: number; g: number; color: string; range: number; maxH: number; time: number };

function flight(angle: number, speed: number, h0: number, g: number) {
  const r = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(r);
  const vy = speed * Math.sin(r);
  const time = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
  return { vx, vy, time, range: vx * time, maxH: h0 + (vy * vy) / (2 * g) };
}

export function ProjectileLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [angle, setAngle] = useState(45);
  const [speed, setSpeed] = useState(20);
  const [h0, setH0] = useState(0);
  const [world, setWorld] = useState<World>("earth");
  const [target, setTarget] = useState(() => randInt(15, 45));
  const [shots, setShots] = useState<Shot[]>([]);
  const [live, setLive] = useState<{ shot: Shot; t: number } | null>(null);
  const [hitFlash, setHitFlash] = useState(false);
  const g = WORLDS[world].g;
  const preview = flight(angle, speed, h0, g);

  // World size: fit the longest shot so far (or the preview) with some margin.
  const span = useMemo(() => {
    const far = Math.max(60, target + 10, preview.range * 1.1, ...shots.map((s) => s.range * 1.05));
    const nice = [60, 80, 100, 150, 200, 300, 500, 800, 1200];
    return nice.find((n) => n >= far) ?? 1200;
  }, [shots, preview.range, target]);
  const tallest = Math.max(30, preview.maxH * 1.15, ...shots.map((s) => s.maxH * 1.1));

  const W = 900;
  const H = 480;
  const ground = H - 50;
  const ox = 70;
  const sx = (W - ox - 30) / span;
  const sy = Math.min(sx, (ground - 40) / tallest);
  const toX = (x: number) => ox + x * sx;
  const toY = (y: number) => ground - y * sy;

  const liveRef = useRef(live);
  liveRef.current = live;
  useFrame((dt) => {
    const l = liveRef.current;
    if (!l) return;
    // Every flight plays in about 2 seconds, however long it is in real time.
    const speedUp = Math.max(1, l.shot.time / 2);
    const t = l.t + dt * speedUp;
    if (t >= l.shot.time) {
      land(l.shot);
      setLive(null);
    } else setLive({ shot: l.shot, t });
  }, Boolean(live));

  const fire = () => {
    if (live) return;
    sfx("whoosh");
    const f = flight(angle, speed, h0, g);
    const shot: Shot = { angle, speed, h0, g, color: TRAIL_COLORS[shots.length % TRAIL_COLORS.length], range: f.range, maxH: f.maxH, time: f.time };
    setLive({ shot, t: 0 });
  };

  const land = (s: Shot) => {
    setShots((prev) => [...prev.slice(-4), s]);
    const row = { angle: s.angle, speed: s.speed, height: s.h0, g: s.g, range: Math.round(s.range * 100) / 100, maxH: Math.round(s.maxH * 100) / 100, time: Math.round(s.time * 100) / 100 };
    lab.addTrial(row);
    const trials = [...lab.trials, row];
    if (Math.abs(s.range - target) <= 1.5) {
      sfx("level");
      setHitFlash(true);
      setTimeout(() => setHitFlash(false), 1200);
      lab.complete("hit");
    } else sfx("hit");
    if (s.maxH > 25) lab.complete("high");
    if (s.g === WORLDS.moon.g) lab.complete("moon");
    const same = (a: (typeof trials)[number], b: (typeof trials)[number]) => a.speed === b.speed && a.g === b.g && a.height === b.height;
    for (const a of trials) {
      const set = new Set(trials.filter((b) => same(a, b)).map((b) => b.angle));
      if (set.has(30) && set.has(45) && set.has(60)) lab.complete("best");
      for (const b of trials) if (same(a, b) && a.angle !== b.angle && Math.abs(Number(a.range) - Number(b.range)) <= 0.3) lab.complete("pair");
    }
  };

  const pathFor = (s: { angle: number; speed: number; h0: number; g: number }, until?: number) => {
    const f = flight(s.angle, s.speed, s.h0, s.g);
    const end = until ?? f.time;
    const pts: string[] = [];
    const n = 60;
    for (let i = 0; i <= n; i++) {
      const t = (end * i) / n;
      pts.push(`${toX(f.vx * t).toFixed(1)},${toY(Math.max(0, s.h0 + f.vy * t - 0.5 * s.g * t * t)).toFixed(1)}`);
    }
    return `M${pts.join(" L")}`;
  };

  const ball = live ? (() => {
    const f = flight(live.shot.angle, live.shot.speed, live.shot.h0, live.shot.g);
    return { x: toX(f.vx * live.t), y: toY(live.shot.h0 + f.vy * live.t - 0.5 * live.shot.g * live.t * live.t) };
  })() : null;

  const ticks = Array.from({ length: 6 }, (_, i) => (span / 5) * i);

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "angle", label: "Angle", unit: "°" },
        { key: "speed", label: "Speed", unit: "m/s" },
        { key: "height", label: "Height", unit: "m" },
        { key: "g", label: "g", unit: "m/s²" },
        { key: "range", label: "Range", unit: "m" },
        { key: "maxH", label: "Max height", unit: "m" },
        { key: "time", label: "Flight time", unit: "s" },
      ]}
      chart={{ x: "angle", y: "range" }}
      onRecord={fire}
      recordLabel={live ? "In flight…" : "Launch!"}
      question={{ prompt: "At the same speed, which launch angle sends the ball the farthest (on flat ground)?", options: ["30°", "45°", "60°", "80°"], answer: "45°", why: "45° balances going up (time in the air) and going forward (horizontal speed), so it gives the longest range." }}
      readings={[
        { label: "Predicted range", value: `${preview.range.toFixed(1)} m`, tone: "#EA580C" },
        { label: "Max height", value: `${preview.maxH.toFixed(1)} m` },
        { label: "Flight time", value: `${preview.time.toFixed(2)} s` },
        { label: "Target", value: `${target} m` },
      ]}
      controls={
        <>
          <Slider label="Launch angle" value={angle} min={5} max={85} step={1} unit="°" onChange={setAngle} />
          <Slider label="Launch speed" value={speed} min={5} max={40} step={1} unit="m/s" onChange={setSpeed} />
          <Slider label="Launch height" value={h0} min={0} max={20} step={1} unit="m" onChange={setH0} />
          <Segmented label="World" value={world} onChange={setWorld} options={(Object.keys(WORLDS) as World[]).map((k) => ({ value: k, label: WORLDS[k].label }))} />
          <button type="button" onClick={() => setTarget(randInt(15, 60))} className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-sm font-semibold hover:bg-surface-2">
            <Crosshair className="size-4" /> Move the target
          </button>
        </>
      }
      theory={
        <>
          <p>
            A <b>projectile</b> moves forward at a steady speed while gravity pulls it down, so its path is a curve called a <b>parabola</b>.
          </p>
          <p className="rounded-xl bg-primary-soft/50 p-3 text-center font-bold text-text">Range = v² × sin(2θ) ÷ g</p>
          <p>
            On flat ground, <b>45°</b> gives the longest range. Angles that add up to 90° (like 30° and 60°) land at the <b>same spot</b>. Doubling the speed makes the range <b>4 times</b> longer.
          </p>
          <p>Weaker gravity (the Moon) keeps the ball in the air longer, so it flies much farther.</p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Projectile launcher">
          <defs>
            <linearGradient id="proj-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={world === "moon" ? "#020617" : world === "mars" ? "#7C2D12" : world === "jupiter" ? "#78350F" : "#0EA5E9"} />
              <stop offset="1" stopColor={world === "moon" ? "#1E293B" : world === "mars" ? "#FDBA74" : world === "jupiter" ? "#FCD34D" : "#BAE6FD"} />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="url(#proj-sky)" />
          {world === "earth" && (
            <g opacity=".9">
              <ellipse cx="200" cy="70" rx="60" ry="18" fill="#fff" />
              <ellipse cx="240" cy="60" rx="40" ry="20" fill="#fff" />
              <ellipse cx="650" cy="100" rx="70" ry="16" fill="#fff" opacity=".8" />
            </g>
          )}
          {world === "moon" && Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i * 131) % W} cy={(i * 71) % (H - 100)} r="1.3" fill="#fff" opacity=".7" />)}
          {/* height grid */}
          {[10, 20, 30, 50, 80, 120, 200].filter((h) => toY(h) > 20).map((h) => (
            <g key={h}>
              <line x1={ox} x2={W} y1={toY(h)} y2={toY(h)} stroke="#fff" strokeOpacity=".15" />
              <text x={8} y={toY(h) + 4} fill="#fff" fillOpacity=".7" fontSize="11">
                {h} m
              </text>
            </g>
          ))}
          <rect y={ground} width={W} height={H - ground} fill={world === "earth" ? "#16A34A" : world === "moon" ? "#64748B" : world === "mars" ? "#9A3412" : "#A16207"} />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={toX(t)} x2={toX(t)} y1={ground} y2={ground + 8} stroke="#fff" strokeWidth="2" />
              <text x={toX(t)} y={ground + 24} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="600">
                {Math.round(t)} m
              </text>
            </g>
          ))}
          {/* target */}
          <g transform={`translate(${toX(target)}, ${ground})`}>
            <ellipse rx={Math.max(10, 1.5 * sx)} ry="7" fill={hitFlash ? "#FACC15" : "#DC2626"} />
            <ellipse rx={Math.max(6, 0.9 * sx)} ry="4.5" fill="#fff" />
            <ellipse rx={Math.max(3, 0.4 * sx)} ry="2.5" fill="#DC2626" />
            <line y1="0" y2="-34" stroke="#fff" strokeWidth="2" />
            <path d="M0 -34 L18 -28 L0 -22 Z" fill="#DC2626" />
          </g>
          {/* platform and cannon */}
          {h0 > 0 && <rect x={ox - 30} y={toY(h0)} width="50" height={ground - toY(h0)} fill="#57534E" stroke="#292524" />}
          <g transform={`translate(${ox}, ${toY(h0)}) rotate(${-angle})`}>
            <rect x="-6" y="-9" width="56" height="18" rx="7" fill="#1E293B" />
            <rect x="40" y="-11" width="12" height="22" rx="4" fill="#0F172A" />
          </g>
          <circle cx={ox} cy={toY(h0)} r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
          {/* preview arc */}
          {!live && <path d={pathFor({ angle, speed, h0, g })} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" strokeDasharray="3 7" />}
          {/* past shots */}
          {shots.map((s, i) => (
            <g key={i}>
              <path d={pathFor(s)} fill="none" stroke={s.color} strokeWidth="3" strokeOpacity={0.4 + (i / shots.length) * 0.6} />
              <circle cx={toX(s.range)} cy={ground} r="5" fill={s.color} />
            </g>
          ))}
          {live && <path d={pathFor(live.shot, live.t)} fill="none" stroke={live.shot.color} strokeWidth="3.5" />}
          {ball && (
            <g>
              <circle cx={ball.x} cy={ball.y} r="10" fill="#0F172A" />
              <circle cx={ball.x - 3} cy={ball.y - 3} r="3" fill="#fff" opacity=".6" />
            </g>
          )}
          {hitFlash && (
            <text x={W / 2} y={90} textAnchor="middle" fontSize="44" fontWeight="900" fill="#FACC15" stroke="#7C2D12" strokeWidth="2">
              BULLSEYE!
            </text>
          )}
          <g transform={`translate(${W - 200}, 16)`}>
            <rect width="184" height="40" rx="12" fill="#0F172A" opacity=".7" />
            <Rocket x="12" y="10" width="20" height="20" color="#FDE68A" />
            <text x="40" y="26" fill="#fff" fontSize="14" fontWeight="700">
              {angle}° · {speed} m/s
            </text>
          </g>
        </svg>
      }
    />
  );
}
