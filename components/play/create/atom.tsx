"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { confettiBurst, PlayFrame, sfx, usePlaySave, useReward } from "../kit";
import type { PlayProps } from "../router";

const ELEMENTS = [
  ["H", "Hydrogen", 1], ["He", "Helium", 4], ["Li", "Lithium", 7], ["Be", "Beryllium", 9], ["B", "Boron", 11],
  ["C", "Carbon", 12], ["N", "Nitrogen", 14], ["O", "Oxygen", 16], ["F", "Fluorine", 19], ["Ne", "Neon", 20],
  ["Na", "Sodium", 23], ["Mg", "Magnesium", 24], ["Al", "Aluminium", 27], ["Si", "Silicon", 28], ["P", "Phosphorus", 31],
  ["S", "Sulphur", 32], ["Cl", "Chlorine", 35], ["Ar", "Argon", 40], ["K", "Potassium", 39], ["Ca", "Calcium", 40],
] as const;
const GROUP_COLOR = (z: number) => ([2, 10, 18].includes(z) ? "#8B5CF6" : [1, 6, 7, 8, 15, 16].includes(z) ? "#22C55E" : [9, 17].includes(z) ? "#06B6D4" : [5, 14].includes(z) ? "#F59E0B" : "#F97316");
/** Table position (column, row) for the first 20 elements. */
const POS: [number, number][] = [[1, 1], [18, 1], [1, 2], [2, 2], [13, 2], [14, 2], [15, 2], [16, 2], [17, 2], [18, 2], [1, 3], [2, 3], [13, 3], [14, 3], [15, 3], [16, 3], [17, 3], [18, 3], [1, 4], [2, 4]];

type Goal = { id: string; text: string; check: (p: number, n: number, e: number) => boolean };
const GOALS: Goal[] = [
  { id: "h", text: "Build a hydrogen atom (1 proton, 1 electron).", check: (p, n, e) => p === 1 && e === 1 },
  { id: "c12", text: "Build carbon-12 (mass number 12, neutral).", check: (p, n, e) => p === 6 && n === 6 && e === 6 },
  { id: "o", text: "Build a neutral oxygen atom with a stable nucleus.", check: (p, n, e) => p === 8 && e === 8 && n === 8 },
  { id: "ne", text: "Build an atom with a full outer shell (a noble gas) other than helium.", check: (p, n, e) => (p === 10 || p === 18) && e === p && stable(p, n) },
  { id: "na", text: "Make a sodium ion, Na⁺ (it has lost one electron).", check: (p, n, e) => p === 11 && e === 10 && stable(p, n) },
  { id: "cl", text: "Make a chloride ion, Cl⁻ (it has gained one electron).", check: (p, n, e) => p === 17 && e === 18 && stable(p, n) },
];

function stable(p: number, n: number) {
  if (p === 0) return false;
  if (p === 1) return n <= 2;
  return n >= p && n <= Math.ceil(p * 1.25) + 1;
}
const shells = (e: number) => {
  const caps = [2, 8, 8, 2];
  const out: number[] = [];
  let left = e;
  for (const c of caps) {
    if (left <= 0) break;
    out.push(Math.min(c, left));
    left -= c;
  }
  return out;
};

export function AtomBuilder({ item }: PlayProps) {
  const { data, save } = usePlaySave<{ done: string[] }>(item.key);
  const { reward } = useReward(item.key);
  const [done, setDone] = useState<string[]>([]);
  const [p, setP] = useState(1);
  const [n, setN] = useState(0);
  const [e, setE] = useState(1);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (data?.done) setDone(data.done);
  }, [data]);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      setT(performance.now() / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const el = p > 0 ? ELEMENTS[p - 1] : null;
  const charge = p - e;
  const isStable = stable(p, n);
  const sh = shells(e);

  useEffect(() => {
    const newly = GOALS.filter((g) => !done.includes(g.id) && g.check(p, n, e));
    if (!newly.length) return;
    const next = [...done, ...newly.map((g) => g.id)];
    setDone(next);
    save({ done: next }, true);
    sfx("level");
    confettiBurst(0.35);
    void reward(next.length, GOALS.length);
  }, [p, n, e, done, save, reward]);

  const step = (setter: (f: (v: number) => number) => void, d: number, max: number) => {
    sfx(d > 0 ? "pop" : "click");
    setter((v) => Math.max(0, Math.min(max, v + d)));
  };

  // Nucleus particles packed in a spiral, protons spread evenly among neutrons.
  const total = p + n;
  const nucleus = Array.from({ length: total }, (_, i) => {
    const a = i * 2.4;
    const r = 7 * Math.sqrt(i);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, proton: Math.floor(((i + 1) * p) / total) > Math.floor((i * p) / total) };
  });

  const counters = [
    { label: "Protons", value: p, color: "#EF4444", sign: "+", set: setP, max: 20, note: "Decide which element it is" },
    { label: "Neutrons", value: n, color: "#94A3B8", sign: "0", set: setN, max: 26, note: "Add mass and keep the nucleus stable" },
    { label: "Electrons", value: e, color: "#3B82F6", sign: "−", set: setE, max: 20, note: "Fill shells: 2, 8, 8, 2" },
  ];

  return (
    <PlayFrame item={item}>
      <div className="mx-auto grid w-full max-w-[1400px] flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[300px_minmax(0,1fr)_320px]">
        {/* Controls */}
        <aside className="space-y-3">
          {counters.map((c) => (
            <div key={c.label} className="rounded-3xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full text-lg font-black text-white shadow-lg" style={{ background: `radial-gradient(circle at 35% 35%, #fff8, ${c.color})` }}>
                  {c.sign}
                </span>
                <div className="flex-1">
                  <p className="font-bold">{c.label}</p>
                  <p className="text-xs text-white/50">{c.note}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <button type="button" onClick={() => step(c.set, -1, c.max)} className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20" aria-label={`Remove a ${c.label.slice(0, -1).toLowerCase()}`}>
                  <Minus />
                </button>
                <span className="text-4xl font-black tabular-nums">{c.value}</span>
                <button type="button" onClick={() => step(c.set, 1, c.max)} className="inline-flex size-12 items-center justify-center rounded-2xl text-white hover:brightness-110" style={{ background: c.color }} aria-label={`Add a ${c.label.slice(0, -1).toLowerCase()}`}>
                  <Plus />
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={() => (setP(0), setN(0), setE(0))} className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl bg-white/10 text-sm font-semibold hover:bg-white/20">
            <RotateCcw className="size-4" /> Empty the atom
          </button>
        </aside>

        {/* Atom */}
        <section className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl bg-[radial-gradient(circle,#1E1B4B_0%,#0B1020_70%)] ring-1 ring-white/10">
          <svg viewBox="-260 -260 520 520" className="w-full max-w-[560px]" role="img" aria-label={`${el ? el[1] : "Empty"} atom: ${p} protons, ${n} neutrons, ${e} electrons`}>
            {sh.map((_, i) => (
              <circle key={i} r={70 + i * 52} fill="none" stroke="#fff" strokeOpacity=".15" strokeWidth="2" strokeDasharray="4 6" />
            ))}
            <circle r={Math.max(18, 7 * Math.sqrt(p + n) + 10)} fill={isStable ? "#F59E0B" : "#EF4444"} opacity=".12" />
            {nucleus.map((q, i) => (
              <motion.circle key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} cx={q.x + (isStable ? 0 : Math.sin(t * 30 + i) * 1.5)} cy={q.y} r="9" fill={q.proton ? "url(#proton)" : "url(#neutron)"} />
            ))}
            {sh.map((count, s) =>
              Array.from({ length: count }).map((_, k) => {
                const a = (k / count) * Math.PI * 2 + t * (0.9 - s * 0.18);
                const r = 70 + s * 52;
                return <circle key={`${s}-${k}`} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="8" fill="url(#electron)" />;
              }),
            )}
            <defs>
              <radialGradient id="proton" cx=".35" cy=".35">
                <stop offset="0" stopColor="#FECACA" />
                <stop offset="1" stopColor="#DC2626" />
              </radialGradient>
              <radialGradient id="neutron" cx=".35" cy=".35">
                <stop offset="0" stopColor="#F1F5F9" />
                <stop offset="1" stopColor="#64748B" />
              </radialGradient>
              <radialGradient id="electron" cx=".35" cy=".35">
                <stop offset="0" stopColor="#BFDBFE" />
                <stop offset="1" stopColor="#2563EB" />
              </radialGradient>
            </defs>
          </svg>
          <div className="absolute left-3 top-3 flex gap-2 text-xs font-semibold">
            <span className={cn("rounded-full px-3 py-1", isStable ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300")}>{p === 0 ? "No nucleus" : isStable ? "Stable nucleus" : "Unstable nucleus"}</span>
            <span className="rounded-full bg-white/10 px-3 py-1">Shells: {sh.join(", ") || "–"}</span>
          </div>
        </section>

        {/* Info */}
        <aside className="space-y-3">
          <div className="rounded-3xl p-5 text-center shadow-lg" style={{ background: el ? GROUP_COLOR(p) : "#334155" }}>
            <p className="text-left text-sm font-bold opacity-90">{p || "–"}</p>
            <p className="text-6xl font-black leading-none">{el ? el[0] : "?"}</p>
            <p className="mt-1 text-lg font-bold">{el ? el[1] : "Add protons"}</p>
            <p className="text-sm opacity-90">Mass number {p + n}</p>
            <p className="mt-2 inline-block rounded-full bg-black/20 px-3 py-1 text-sm font-bold">
              {charge === 0 ? "Neutral atom" : `Ion, charge ${charge > 0 ? `${charge}+` : `${-charge}−`}`}
            </p>
          </div>
          <div className="rounded-3xl bg-white/[0.06] p-3 ring-1 ring-white/10">
            <div className="grid gap-[3px]" style={{ gridTemplateColumns: "repeat(18, minmax(0, 1fr))" }}>
              {ELEMENTS.map(([sym], i) => (
                <button key={sym} type="button" onClick={() => (setP(i + 1), setE(i + 1), setN(ELEMENTS[i][2] - (i + 1)))} title={ELEMENTS[i][1]} className={cn("aspect-square rounded-[3px] text-[8px] font-bold leading-none text-white transition sm:text-[9px]", p === i + 1 ? "ring-2 ring-white" : "opacity-70 hover:opacity-100")} style={{ gridColumn: POS[i][0], gridRow: POS[i][1], background: GROUP_COLOR(i + 1) }}>
                  {sym}
                </button>
              ))}
            </div>
            <p className="mt-2 text-center text-[11px] text-white/50">Tap an element to build it instantly</p>
          </div>
          <div className="rounded-3xl bg-white/[0.06] p-4 ring-1 ring-white/10">
            <p className="mb-2 text-sm font-bold">
              Challenges {done.length}/{GOALS.length}
            </p>
            <ul className="space-y-2 text-sm">
              {GOALS.map((g) => (
                <li key={g.id} className={cn("flex gap-2", done.includes(g.id) ? "text-emerald-300" : "text-white/70")}>
                  <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full", done.includes(g.id) ? "bg-emerald-500" : "border border-white/30")}>{done.includes(g.id) && <Check className="size-3 text-white" />}</span>
                  {g.text}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </PlayFrame>
  );
}
