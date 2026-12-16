"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Droplet, Gauge, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { sfx } from "../kit";
import type { PlayProps } from "../router";
import { LabShell, useLab, type Challenge } from "./lab-kit";

const SUBSTANCES = [
  { key: "hcl", label: "Dilute HCl", ph: 1, tint: "#F1F5F9" },
  { key: "lemon", label: "Lemon juice", ph: 2.2, tint: "#FEF9C3" },
  { key: "vinegar", label: "Vinegar", ph: 2.9, tint: "#F8FAFC" },
  { key: "orange", label: "Orange juice", ph: 3.6, tint: "#FED7AA" },
  { key: "milk", label: "Milk", ph: 6.6, tint: "#FFFFFF" },
  { key: "water", label: "Pure water", ph: 7, tint: "#E0F2FE" },
  { key: "soda", label: "Baking soda", ph: 8.4, tint: "#F8FAFC" },
  { key: "soap", label: "Soap water", ph: 10, tint: "#F5F3FF" },
  { key: "ammonia", label: "Ammonia", ph: 11.5, tint: "#F8FAFC" },
  { key: "naoh", label: "Dilute NaOH", ph: 13, tint: "#F1F5F9" },
] as const;
type SubKey = (typeof SUBSTANCES)[number]["key"];

type Indicator = "none" | "universal" | "phenol" | "turmeric";
const INDICATORS: { key: Indicator; label: string }[] = [
  { key: "none", label: "None" },
  { key: "universal", label: "Universal indicator" },
  { key: "phenol", label: "Phenolphthalein" },
  { key: "turmeric", label: "Turmeric" },
];

const UNIVERSAL = ["#B91C1C", "#DC2626", "#EA580C", "#F97316", "#F59E0B", "#FACC15", "#BEF264", "#22C55E", "#14B8A6", "#0EA5E9", "#2563EB", "#4F46E5", "#6D28D9", "#7E22CE", "#86198F"];
const universalColor = (ph: number) => UNIVERSAL[Math.max(0, Math.min(14, Math.round(ph)))];
const universalName = (ph: number) => (ph < 3 ? "red" : ph < 5 ? "orange" : ph < 6.5 ? "yellow" : ph < 7.5 ? "green" : ph < 10 ? "blue" : "violet");

function indicatorColor(ind: Indicator, ph: number, tint: string): { color: string; name: string } {
  switch (ind) {
    case "universal":
      return { color: universalColor(ph), name: universalName(ph) };
    case "phenol":
      return ph < 8.2 ? { color: tint, name: "colourless" } : ph < 10 ? { color: "#F9A8D4", name: "pink" } : { color: "#DB2777", name: "magenta" };
    case "turmeric":
      return ph < 7.6 ? { color: "#FACC15", name: "yellow" } : { color: "#9A3412", name: "reddish-brown" };
    default:
      return { color: tint, name: "no indicator" };
  }
}

/** Litmus paper colour: blue paper reddens below ~4.5, red paper turns blue above ~8.3. */
function litmus(paper: "red" | "blue", ph: number) {
  if (paper === "blue") return ph < 4.5 ? "#DC2626" : ph < 8.3 ? "#7C3AED" : "#2563EB";
  return ph > 8.3 ? "#2563EB" : ph > 4.5 ? "#9333EA" : "#DC2626";
}

const VOLUME_ML = 50;
const DROP_MMOL = 0.1; // 1 mL of 0.1 M acid or base

/** pH after mixing, using net H⁺ (mmol) in the beaker and water's self-ionisation. */
function phAfter(startPh: number, netDrops: number) {
  const V = (VOLUME_ML + Math.abs(netDrops)) / 1000; // litres
  const startNet = (10 ** -startPh - 10 ** -(14 - startPh)) * (VOLUME_ML / 1000) * 1000; // mmol H⁺ excess
  const net = startNet - netDrops * DROP_MMOL; // base drops are positive
  const x = net / 1000 / V; // mol/L excess H⁺
  const h = (x + Math.sqrt(x * x + 4e-14)) / 2;
  return Math.max(0, Math.min(14, -Math.log10(h)));
}

const CHALLENGES: Challenge[] = [
  { id: "three", text: "Test 3 different liquids with universal indicator." },
  { id: "acid", text: "Use blue litmus paper to find an acid." },
  { id: "pink", text: "Turn phenolphthalein pink." },
  { id: "neutral", text: "Neutralise lemon juice: add base drops until the pH is between 6.5 and 7.5." },
  { id: "six", text: "Record 6 trials." },
];

export function PhLab({ item }: PlayProps) {
  const lab = useLab(item, CHALLENGES);
  const [sub, setSub] = useState<SubKey>("lemon");
  const [indicator, setIndicator] = useState<Indicator>("universal");
  const [drops, setDrops] = useState(0); // + base, − acid
  const [meter, setMeter] = useState(true);
  const [strips, setStrips] = useState<{ paper: "red" | "blue"; color: string; id: number }[]>([]);
  const [dropAnim, setDropAnim] = useState<{ id: number; kind: "acid" | "base" } | null>(null);
  const [tested, setTested] = useState<Set<SubKey>>(new Set());

  const s = SUBSTANCES.find((x) => x.key === sub)!;
  const ph = useMemo(() => phAfter(s.ph, drops), [s.ph, drops]);
  const { color, name } = indicatorColor(indicator, ph, s.tint);
  const kind = ph < 6.5 ? "Acidic" : ph > 7.5 ? "Basic (alkaline)" : "Neutral";

  const choose = (k: SubKey) => {
    sfx("pop");
    setSub(k);
    setDrops(0);
    setStrips([]);
  };

  const addDrop = (k: "acid" | "base") => {
    sfx("pop");
    setDropAnim({ id: Date.now(), kind: k });
    const next = drops + (k === "base" ? 1 : -1);
    setDrops(next);
    const newPh = phAfter(s.ph, next);
    if (sub === "lemon" && k === "base" && newPh >= 6.5 && newPh <= 7.5) lab.complete("neutral");
    if (indicator === "phenol" && newPh >= 8.2) lab.complete("pink");
  };

  const dip = (paper: "red" | "blue") => {
    sfx("flip");
    const c = litmus(paper, ph);
    setStrips((prev) => [...prev.slice(-3), { paper, color: c, id: Date.now() }]);
    if (paper === "blue" && ph < 4.5) lab.complete("acid");
  };

  const record = () => {
    lab.addTrial({ substance: s.label, indicator: INDICATORS.find((i) => i.key === indicator)!.label, colour: name, drops, ph: Math.round(ph * 10) / 10 });
    if (indicator === "universal") {
      const next = new Set(tested).add(sub);
      setTested(next);
      if (next.size >= 3) lab.complete("three");
    }
    if (indicator === "phenol" && ph >= 8.2) lab.complete("pink");
    if (lab.trials.length + 1 >= 6) lab.complete("six");
  };

  const W = 760;
  const H = 480;
  const fill = 0.55 + Math.min(0.2, Math.abs(drops) * 0.01);

  return (
    <LabShell
      item={item}
      lab={lab}
      challenges={CHALLENGES}
      columns={[
        { key: "substance", label: "Substance" },
        { key: "indicator", label: "Indicator" },
        { key: "colour", label: "Colour" },
        { key: "drops", label: "Drops added" },
        { key: "ph", label: "pH", digits: 1 },
      ]}
      chart={{ x: "drops", y: "ph", line: true }}
      onRecord={record}
      recordLabel="Record observation"
      question={{ prompt: "Which of these is a base (alkaline)?", options: ["Lemon juice", "Vinegar", "Soap water", "Orange juice"], answer: "Soap water", why: "Soaps are basic (pH about 10). Citrus juices and vinegar are acidic." }}
      readings={[
        { label: "pH", value: meter ? ph.toFixed(1) : "use the meter", tone: universalColor(ph) },
        { label: "Type", value: meter ? kind : "?" },
        { label: "Indicator colour", value: name },
        { label: "Drops added", value: drops === 0 ? "0" : drops > 0 ? `${drops} base` : `${-drops} acid` },
      ]}
      controls={
        <>
          <div>
            <p className="mb-2 text-sm font-semibold">Pour into the beaker</p>
            <div className="grid grid-cols-2 gap-1.5">
              {SUBSTANCES.map((x) => (
                <button key={x.key} type="button" aria-pressed={sub === x.key} onClick={() => choose(x.key)} className={cn("rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition", sub === x.key ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:border-primary/40")}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Indicator</p>
            <div className="grid grid-cols-2 gap-1.5">
              {INDICATORS.map((x) => (
                <button key={x.key} type="button" aria-pressed={indicator === x.key} onClick={() => setIndicator(x.key)} className={cn("rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition", indicator === x.key ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:border-primary/40")}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Litmus paper</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => dip("red")} className="h-10 rounded-xl bg-rose-500 text-xs font-bold text-white hover:brightness-110">
                Dip red litmus
              </button>
              <button type="button" onClick={() => dip("blue")} className="h-10 rounded-xl bg-blue-600 text-xs font-bold text-white hover:brightness-110">
                Dip blue litmus
              </button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Neutralise (1 mL of 0.1 M)</p>
            <div className="grid grid-cols-3 gap-1.5">
              <button type="button" onClick={() => addDrop("acid")} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-border bg-surface text-xs font-bold hover:bg-surface-2">
                <Droplet className="size-3.5 text-rose-500" /> Acid
              </button>
              <button type="button" onClick={() => addDrop("base")} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-border bg-surface text-xs font-bold hover:bg-surface-2">
                <Droplet className="size-3.5 text-blue-600" /> Base
              </button>
              <button type="button" onClick={() => choose(sub)} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-border bg-surface text-xs font-bold hover:bg-surface-2">
                <RotateCcw className="size-3.5" /> Fresh
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={meter} onChange={(e) => setMeter(e.target.checked)} className="size-4 accent-[rgb(var(--primary))]" />
            <Gauge className="size-4" /> Show the digital pH meter
          </label>
        </>
      }
      theory={
        <>
          <p>
            The <b>pH scale</b> runs from 0 to 14. Below 7 is <b>acidic</b>, 7 is <b>neutral</b>, above 7 is <b>basic</b> (alkaline). Each step is 10 times stronger than the last.
          </p>
          <div className="flex h-6 overflow-hidden rounded-lg">
            {UNIVERSAL.map((c, i) => (
              <span key={i} className="flex-1" style={{ background: c }} title={`pH ${i}`} />
            ))}
          </div>
          <p>
            <b>Indicators</b> change colour with pH. Blue litmus turns red in acids; red litmus turns blue in bases. Phenolphthalein stays colourless in acids and turns pink in bases. Turmeric turns reddish-brown in bases.
          </p>
          <p>
            <b>Neutralisation</b>: acid + base → salt + water. That&apos;s why an antacid eases acidity, and why baking soda helps with an ant bite.
          </p>
        </>
      }
      stage={
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${s.label}, pH ${ph.toFixed(1)}, indicator ${name}`}>
          <defs>
            <linearGradient id="ph-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1E1B4B" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
            <clipPath id="beaker-clip">
              <path d="M290 160 L290 400 Q290 420 310 420 L450 420 Q470 420 470 400 L470 160 Z" />
            </clipPath>
          </defs>
          <rect width={W} height={H} fill="url(#ph-bg)" />
          <rect y="430" width={W} height="50" fill="#334155" />
          <rect y="424" width={W} height="8" fill="#475569" />
          {/* shelf of bottles */}
          {SUBSTANCES.slice(0, 5).map((x, i) => (
            <g key={x.key} transform={`translate(${30 + i * 50}, 40)`} opacity={sub === x.key ? 1 : 0.55}>
              <rect x="0" y="12" width="32" height="54" rx="6" fill={x.tint} stroke="#94A3B8" strokeWidth="2" />
              <rect x="9" y="0" width="14" height="14" rx="2" fill="#64748B" />
            </g>
          ))}
          {SUBSTANCES.slice(5).map((x, i) => (
            <g key={x.key} transform={`translate(${510 + i * 50}, 40)`} opacity={sub === x.key ? 1 : 0.55}>
              <rect x="0" y="12" width="32" height="54" rx="6" fill={x.tint} stroke="#94A3B8" strokeWidth="2" />
              <rect x="9" y="0" width="14" height="14" rx="2" fill="#64748B" />
            </g>
          ))}
          {/* liquid */}
          <g clipPath="url(#beaker-clip)">
            <motion.rect x="290" width="180" height="300" initial={false} animate={{ y: 420 - 260 * fill, fill: color }} transition={{ duration: 0.6 }} />
            <motion.ellipse cx="380" rx="90" ry="8" initial={false} animate={{ cy: 420 - 260 * fill, fill: color }} transition={{ duration: 0.6 }} opacity=".6" />
          </g>
          {/* beaker glass */}
          <path d="M280 150 L290 160 L290 400 Q290 420 310 420 L450 420 Q470 420 470 400 L470 160 L480 150" fill="none" stroke="#E2E8F0" strokeWidth="5" strokeLinejoin="round" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1="296" x2="316" y1={380 - i * 55} y2={380 - i * 55} stroke="#E2E8F0" strokeOpacity=".6" strokeWidth="2" />
          ))}
          <rect x="300" y="175" width="8" height="200" rx="4" fill="#fff" opacity=".15" />
          <text x="380" y="455" textAnchor="middle" fill="#E2E8F0" fontSize="16" fontWeight="700">
            {s.label}
          </text>
          {/* dropper */}
          <g transform="translate(400, 60)">
            <rect x="-8" y="0" width="16" height="36" rx="8" fill={dropAnim?.kind === "acid" ? "#F43F5E" : "#3B82F6"} />
            <path d="M-6 36 L-3 70 L3 70 L6 36 Z" fill="#E2E8F0" opacity=".85" />
          </g>
          {dropAnim && (
            <motion.circle key={dropAnim.id} cx="400" r="6" fill={dropAnim.kind === "acid" ? "#F43F5E" : "#3B82F6"} initial={{ cy: 134, opacity: 1 }} animate={{ cy: 420 - 260 * fill, opacity: 0 }} transition={{ duration: 0.5, ease: "easeIn" }} />
          )}
          {/* pH meter */}
          {meter && (
            <g transform="translate(540, 170)">
              <rect width="170" height="110" rx="16" fill="#0F172A" stroke="#334155" strokeWidth="3" />
              <rect x="14" y="14" width="142" height="54" rx="8" fill="#052E16" />
              <text x="85" y="54" textAnchor="middle" fill="#4ADE80" fontSize="34" fontWeight="800" fontFamily="monospace">
                {ph.toFixed(1)}
              </text>
              <text x="85" y="92" textAnchor="middle" fill="#94A3B8" fontSize="13" fontWeight="700">
                pH METER · {kind.split(" ")[0]}
              </text>
              <path d="M10 100 Q-40 140 -80 150 L-90 240" fill="none" stroke="#64748B" strokeWidth="4" />
              <rect x="-96" y="230" width="12" height="70" rx="5" fill="#94A3B8" />
            </g>
          )}
          {/* litmus strips */}
          <g transform="translate(60, 200)">
            <text x="0" y="-14" fill="#94A3B8" fontSize="13" fontWeight="700">
              Litmus tests
            </text>
            {strips.length === 0 && (
              <text x="0" y="20" fill="#64748B" fontSize="12">
                Dip a strip to test
              </text>
            )}
            {strips.map((st, i) => (
              <motion.g key={st.id} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transform={`translate(${i * 50}, 0)`}>
                <rect width="28" height="150" rx="4" fill={st.paper === "red" ? "#F87171" : "#60A5FA"} />
                <motion.rect y="80" width="28" height="70" rx="4" initial={{ fill: st.paper === "red" ? "#F87171" : "#60A5FA" }} animate={{ fill: st.color }} transition={{ delay: 0.3, duration: 0.8 }} />
                <text x="14" y="170" textAnchor="middle" fill="#CBD5E1" fontSize="11">
                  {st.paper}
                </text>
              </motion.g>
            ))}
          </g>
        </svg>
      }
    />
  );
}
