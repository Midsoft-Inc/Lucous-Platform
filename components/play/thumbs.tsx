"use client";

/**
 * Illustrated card thumbnails for the Play Zone (320 × 180 SVG scenes).
 * Each activity gets a themed scene for its type, coloured by subject and
 * varied by a seed so neighbouring cards never look identical.
 */
import { useId, type ReactNode } from "react";
import { CreatureArt, HeroArt, DEFAULT_LOOK, type Species } from "./adventure/realms-art";
import { CharacterArt, type CharacterKey } from "./create/scenes";

export type ThumbSpec = { art: string; seed: string; from: string; to: string; subject?: string; grade?: number };

// ── Seeded randomness ─────────────────────────────────────────────────
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: string) {
  let a = hash(seed) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Short labels drawn on game pieces, matching the subject. */
let tokenGrade = 5;
/** Short labels drawn on game pieces, matching the subject and the class level. */
function tokens(subject: string | undefined, r: () => number, n: number) {
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const d = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const g = tokenGrade;
  return Array.from({ length: n }, () => {
    if (subject === "English") return g <= 2 ? pick(["A", "B", "C", "D", "a", "b", "cat", "sun", "hat"]) : pick(["noun", "verb", "is", "an", "the", "big", "ran", "Aa"]);
    if (subject === "Science") return g <= 7 ? pick(["O₂", "H₂O", "CO₂", "Fe", "Na", "pH"]) : pick(["H₂SO₄", "NaCl", "F=ma", "V=IR", "pH 7", "CO₂"]);
    if (subject === "Maths") {
      if (g <= 2) return pick([String(d(1, 20)), `${d(1, 5)}+${d(1, 4)}`, `${d(5, 9)}−${d(1, 4)}`]);
      if (g <= 5) return pick([String(d(10, 999)), `${d(2, 9)}×${d(2, 9)}`, "½", "¾", `${d(10, 50)}+${d(10, 40)}`]);
      if (g <= 8) return pick(["x+3", "2x", "−5", "x²", "√49", "3:4", "25%", `${d(2, 9)}³`]);
      return pick(["x²", "√2", "π", "sin θ", "a+b", "2x+1", "log", "∑"]);
    }
    return pick(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
  });
}

/** Alternative colourways per subject, chosen by seed, so cards in one subject differ. */
const PALETTES: Record<string, [string, string][]> = {
  Maths: [["#F97316", "#DB2777"], ["#F59E0B", "#EA580C"], ["#EC4899", "#8B5CF6"], ["#FB7185", "#F97316"], ["#6366F1", "#EC4899"]],
  Science: [["#16A34A", "#0EA5E9"], ["#0D9488", "#22C55E"], ["#0EA5E9", "#6366F1"], ["#22C55E", "#84CC16"], ["#06B6D4", "#0F766E"]],
  English: [["#2563EB", "#7C3AED"], ["#3B82F6", "#06B6D4"], ["#7C3AED", "#DB2777"], ["#4F46E5", "#0EA5E9"]],
  "Work education": [["#CA8A04", "#EA580C"], ["#D97706", "#B45309"], ["#EAB308", "#F97316"]],
  "Life skills": [["#DB2777", "#8B5CF6"], ["#F472B6", "#A855F7"], ["#E11D48", "#F59E0B"]],
  Vocational: [["#0F766E", "#2563EB"], ["#0891B2", "#16A34A"], ["#1D4ED8", "#0D9488"]],
};

/** Trig rounded to 4 places: browsers and Node can differ in the last digit, which breaks hydration. */
const sin = (x: number) => Math.round(Math.sin(x) * 1e4) / 1e4;
const cos = (x: number) => Math.round(Math.cos(x) * 1e4) / 1e4;

const W = 320;
const H = 180;
const INK = "#1E293B";

// ── Shared pieces ─────────────────────────────────────────────────────
function Backdrop({ id, from, to, seed, ground }: { id: string; from: string; to: string; seed: string; ground?: string | false }) {
  // Own generator: child components can render twice in development, so never share one.
  const r = rng(seed);
  const blobs = Array.from({ length: 3 }, () => ({ x: r() * W, y: r() * H * 0.8, s: 40 + r() * 70 }));
  const sparks = Array.from({ length: 10 }, () => ({ x: r() * W, y: r() * H * 0.6, s: 0.8 + r() * 1.8 }));
  return (
    <>
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <radialGradient id={`${id}glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".55" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".22" />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}bg)`} />
      {blobs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.s} fill={`url(#${id}glow)`} opacity=".55" />
      ))}
      {sparks.map((s, i) => (
        <path key={i} d={`M${s.x} ${s.y - s.s * 2} L${s.x + s.s * 0.6} ${s.y} L${s.x} ${s.y + s.s * 2} L${s.x - s.s * 0.6} ${s.y}Z`} fill="#FFFFFF" opacity=".7" />
      ))}
      {ground !== false && <path d={`M0 ${H - 34} Q${W * 0.3} ${H - 50} ${W * 0.6} ${H - 38} T${W} ${H - 40} V${H} H0Z`} fill={ground ?? "#FFFFFF"} opacity={ground ? 1 : 0.16} />}
    </>
  );
}

/** Rounded tile with a label, the basic game piece. */
function Tile({ x, y, w = 40, h = 40, fill = "#FFFFFF", text, color = INK, rot = 0, size }: { x: number; y: number; w?: number; h?: number; fill?: string; text?: string; color?: string; rot?: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 2} y={-h / 2 + 4} width={w} height={h} rx={h * 0.22} fill="#000" opacity=".18" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.22} fill={fill} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.45} rx={h * 0.22} fill="#FFFFFF" opacity=".25" />
      {text && (
        <text y={(size ?? Math.min(h * 0.42, (w / Math.max(2, text.length)) * 1.5)) * 0.36} textAnchor="middle" fontSize={size ?? Math.min(h * 0.42, (w / Math.max(2, text.length)) * 1.5)} fontWeight="800" fill={color} fontFamily="Poppins, system-ui, sans-serif">
          {text}
        </text>
      )}
    </g>
  );
}

function Kid({ x, y, s = 0.5, kind = "mira", flip }: { x: number; y: number; s?: number; kind?: CharacterKey; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <CharacterArt kind={kind} mood="happy" />
    </g>
  );
}

const KIDS: CharacterKey[] = ["mira", "arjun", "zoya", "kabir", "robo", "cat", "dino", "owl"];
const BRIGHT = ["#F97316", "#FACC15", "#22C55E", "#38BDF8", "#A855F7", "#F43F5E", "#14B8A6"];

// ── Scenes ────────────────────────────────────────────────────────────
type SceneProps = { id: string; r: () => number; from: string; to: string; subject?: string };
const SCENES: Record<string, (p: SceneProps) => ReactNode> = {
  // Adventures
  realms: ({ id, r }) => (
    <>
      <Backdrop id={id} from="#6D28D9" to="#2563EB" seed={id} ground="#22C55E" />
      <path d={`M0 ${H - 34} Q160 ${H - 60} ${W} ${H - 34} V${H} H0Z`} fill="#16A34A" />
      <path d="M118 96 Q170 70 222 92" stroke="#FDE047" strokeWidth="9" fill="none" strokeLinecap="round" opacity=".9" />
      <path d="M118 96 Q170 70 222 92" stroke="#FFFFFF" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="226" cy="92" r="16" fill={`url(#${id}glow)`} />
      <g transform="translate(86 118) scale(0.42)">
        <HeroArt look={DEFAULT_LOOK} pose="cast" />
      </g>
      <g transform="translate(250 122) scale(0.55)">
        <CreatureArt species={(["emberfox", "voltwing", "gloomcat", "frostbun"] as Species[])[Math.floor(r() * 4)]} mood="angry" />
      </g>
      <g transform="translate(30 150) scale(0.28)">
        <CreatureArt species="sproutling" />
      </g>
    </>
  ),
  island: ({ id }) => (
    <>
      <Backdrop id={id} from="#38BDF8" to="#A7F3D0" seed={id} ground={false} />
      {[40, 250].map((x, i) => (
        <g key={x} opacity=".95">
          <ellipse cx={x} cy={30 + i * 14} rx="30" ry="9" fill="#FFFFFF" />
          <ellipse cx={x + 16} cy={24 + i * 14} rx="18" ry="9" fill="#FFFFFF" />
        </g>
      ))}
      <path d="M70 108 L160 70 L250 108 L160 146Z" fill="#4ADE80" />
      <path d="M70 108 L160 146 L160 160 L70 122Z" fill="#92400E" />
      <path d="M250 108 L160 146 L160 160 L250 122Z" fill="#78350F" />
      <path d="M90 122 L160 160 L230 122 L170 178 Z" fill="#78350F" opacity=".7" />
      <path d="M210 92 L230 102 L230 84 L220 74 L210 84Z" fill="#38BDF8" opacity=".6" />
      <g transform="translate(142 96)">
        <path d="M-16 8 V-10 L0 -2 V16Z" fill="#FDE68A" />
        <path d="M16 8 V-10 L0 -2 V16Z" fill="#FCD34D" />
        <path d="M-19 -9 L0 -26 L19 -9 L0 0Z" fill="#DC2626" />
      </g>
      <g transform="translate(192 86)">
        <path d="M-6 14 L-4 -16 H4 L6 14Z" fill="#F5F5F4" />
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x="-2" y="-34" width="4" height="18" fill="#FEF3C7" transform={`rotate(${a + 20} 0 -16)`} />
        ))}
      </g>
      {[[104, 104], [118, 92], [178, 118], [212, 112]].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 1.5} y={y - 4} width="3" height="8" fill="#92400E" />
          <circle cx={x} cy={y - 9} r="7" fill={i % 2 ? "#15803D" : "#16A34A"} />
        </g>
      ))}
    </>
  ),
  racer: ({ id, r }) => (
    <>
      <Backdrop id={id} from="#1E1B4B" to="#7C3AED" seed={id} ground={false} />
      <circle cx="270" cy="38" r="20" fill="#F97316" />
      <ellipse cx="270" cy="38" rx="32" ry="6" fill="none" stroke="#FDBA74" strokeWidth="2.5" transform="rotate(-15 270 38)" />
      <path d="M150 70 L170 70 L310 180 L10 180Z" fill="#7C3AED" opacity=".55" />
      <path d="M150 70 L10 180 M170 70 L310 180 M157 70 L110 180 M163 70 L210 180" stroke="#E9D5FF" strokeWidth="2" opacity=".6" />
      {[["#38BDF8", 118], ["#E879F9", 160], ["#FACC15", 202]].map(([c, x], i) => (
        <g key={i}>
          <path d={`M${Number(x) - 18} 124 V108 Q${x} 92 ${Number(x) + 18} 108 V124`} stroke={c as string} strokeWidth="4" fill="none" />
          <rect x={Number(x) - 13} y="98" width="26" height="12" rx="4" fill="#0F172A" />
          <text x={x} y="107" textAnchor="middle" fontSize="9" fontWeight="800" fill="#FFFFFF">
            {tokens("Maths", r, 1)[0]}
          </text>
        </g>
      ))}
      <path d="M160 168 Q150 150 158 140" stroke="#FDBA74" strokeWidth="14" strokeLinecap="round" opacity=".5" />
      <circle cx="160" cy="140" r="11" fill="#FFFFFF" />
      <circle cx="160" cy="140" r="8" fill="#F97316" />
    </>
  ),

  // Labs
  "lab-pendulum": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} />
      <rect x="70" y="26" width="180" height="8" rx="4" fill={INK} />
      <path d="M160 34 L208 118" stroke={INK} strokeWidth="2.5" />
      <path d="M112 118 Q160 140 208 118" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 6" fill="none" />
      {[0.25, 0.5].map((o, i) => (
        <circle key={i} cx={124 + i * 16} cy={124 + i * 4} r="13" fill="#FFFFFF" opacity={o * 0.6} />
      ))}
      <circle cx="208" cy="120" r="16" fill="#F97316" stroke="#7C2D12" strokeWidth="2.5" />
      <circle cx="203" cy="114" r="5" fill="#FFFFFF" opacity=".5" />
      <path d="M160 70 A36 36 0 0 0 178 66" stroke="#FACC15" strokeWidth="3" fill="none" />
    </>
  ),
  "lab-projectile": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground="#16A34A" />
      <path d="M44 140 Q150 -10 266 136" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
      <g transform="translate(44 140) rotate(-55)">
        <rect x="-4" y="-8" width="40" height="16" rx="6" fill={INK} />
      </g>
      <circle cx="44" cy="142" r="12" fill="#334155" />
      <circle cx="196" cy="58" r="8" fill={INK} />
      <ellipse cx="266" cy="146" rx="18" ry="6" fill="#DC2626" />
      <ellipse cx="266" cy="146" rx="10" ry="3.5" fill="#FFFFFF" />
      <path d="M266 146 V118 L284 124 L266 130" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
    </>
  ),
  "lab-circuit": ({ id }) => (
    <>
      <Backdrop id={id} from="#0F172A" to="#1E3A8A" seed={id} ground={false} />
      <path d="M60 50 H260 V140 H60Z" stroke="#F59E0B" strokeWidth="5" fill="none" strokeLinejoin="round" />
      {Array.from({ length: 16 }).map((_, i) => {
        const t = i / 16;
        const p = t < 0.36 ? [60 + (t / 0.36) * 200, 50] : t < 0.5 ? [260, 50 + ((t - 0.36) / 0.14) * 90] : t < 0.86 ? [260 - ((t - 0.5) / 0.36) * 200, 140] : [60, 140 - ((t - 0.86) / 0.14) * 90];
        return <circle key={i} cx={p[0]} cy={p[1]} r="2.6" fill="#38BDF8" />;
      })}
      <rect x="44" y="72" width="32" height="48" rx="6" fill={INK} stroke="#F59E0B" strokeWidth="2.5" />
      <rect x="44" y="72" width="32" height="14" rx="6" fill="#EA580C" />
      <circle cx="200" cy="140" r="34" fill="#FDE047" opacity=".25" />
      <circle cx="200" cy="128" r="16" fill="#FEF08A" stroke="#FACC15" strokeWidth="3" />
      <rect x="192" y="142" width="16" height="10" rx="2" fill="#94A3B8" />
      <circle cx="130" cy="140" r="12" fill={INK} stroke="#38BDF8" strokeWidth="2.5" />
      <text x="130" y="144" textAnchor="middle" fontSize="11" fontWeight="900" fill="#38BDF8">
        A
      </text>
    </>
  ),
  "lab-density": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <rect x="80" y="40" width="160" height="124" rx="10" fill="#FFFFFF" opacity=".15" stroke="#FFFFFF" strokeWidth="3" />
      <rect x="83" y="82" width="154" height="79" rx="6" fill="#38BDF8" opacity=".8" />
      <path d="M83 82 Q120 76 160 82 T237 82" stroke="#FFFFFF" strokeWidth="2" fill="none" />
      <rect x="104" y="66" width="38" height="24" rx="4" fill="#B45309" stroke="#78350F" strokeWidth="2" />
      <path d="M180 156 Q178 138 196 136 Q214 138 212 156Z" fill="#78716C" stroke="#44403C" strokeWidth="2" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={150 + i * 9} cy={140 - i * 13} r={2 + (i % 2)} fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
      ))}
      <path d="M126 104 V120 M120 114 L126 122 L132 114" stroke="#4ADE80" strokeWidth="3" fill="none" transform="rotate(180 126 112)" />
    </>
  ),
  "lab-ph": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <rect x="54" y="128" width="212" height="12" rx="4" fill="#78350F" />
      {["#DC2626", "#F97316", "#FACC15", "#22C55E", "#2563EB", "#7E22CE"].map((c, i) => (
        <g key={c} transform={`translate(${78 + i * 33} 52)`}>
          <rect x="-10" y="0" width="20" height="80" rx="10" fill="#FFFFFF" opacity=".35" stroke="#FFFFFF" strokeWidth="2" />
          <rect x="-8" y={28 + (i % 3) * 6} width="16" height={50 - (i % 3) * 6} rx="8" fill={c} />
          <circle cx="-3" cy={34 + (i % 3) * 6} r="2" fill="#FFFFFF" opacity=".6" />
        </g>
      ))}
      <rect x="70" y="150" width="180" height="10" rx="5" fill="#FFFFFF" opacity=".35" />
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={i} x={72 + i * 12.6} y="151.5" width="11" height="7" rx="2" fill={["#B91C1C", "#DC2626", "#EA580C", "#F97316", "#F59E0B", "#FACC15", "#BEF264", "#22C55E", "#14B8A6", "#0EA5E9", "#2563EB", "#4F46E5", "#6D28D9", "#7E22CE"][i]} />
      ))}
    </>
  ),
  "lab-plant": ({ id }) => (
    <>
      <Backdrop id={id} from="#0F172A" to="#14532D" seed={id} ground={false} />
      <path d="M136 26 H184 L244 160 H76Z" fill="#FEF9C3" opacity=".18" />
      <rect x="128" y="14" width="64" height="16" rx="6" fill="#334155" />
      <rect x="136" y="28" width="48" height="4" rx="2" fill="#FEF9C3" />
      <path d="M160 140 V70" stroke="#15803D" strokeWidth="5" />
      {[[-1, 120, 26], [1, 108, 24], [-1, 94, 22], [1, 82, 18]].map(([s, y, z], i) => (
        <path key={i} d={`M160 ${y} q${s * z * 0.6} -${z * 0.5} ${s * z} 0 q-${s * z * 0.5} ${z * 0.3} -${s * z} 0Z`} fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
      ))}
      <path d="M130 140 H190 L184 172 H136Z" fill="#C2410C" />
      <rect x="126" y="134" width="68" height="10" rx="3" fill="#EA580C" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={176 + (i % 2) * 10} cy={66 - i * 10} r={2 + (i % 2)} fill="none" stroke="#7DD3FC" strokeWidth="1.5" />
      ))}
    </>
  ),
  "lab-heat": ({ id }) => (
    <>
      <Backdrop id={id} from="#7C2D12" to="#0EA5E9" seed={id} ground={false} />
      <rect x="40" y="118" width="90" height="8" rx="3" fill="#475569" />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${68 + i * 14} 118 q-6 -12 0 -22 q6 10 0 22`} fill={i % 2 ? "#F97316" : "#FACC15"} />
      ))}
      <path d="M50 46 V108 Q50 114 56 114 H114 Q120 114 120 108 V46" fill="#38BDF8" fillOpacity=".25" stroke="#FFFFFF" strokeWidth="3" />
      <rect x="53" y="74" width="64" height="38" fill="#38BDF8" opacity=".75" />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={70 + i * 14} cy={36 - i * 4} rx={9 + i * 3} ry="6" fill="#FFFFFF" opacity={0.5 - i * 0.12} />
      ))}
      <rect x="150" y="40" width="140" height="96" rx="8" fill="#020617" opacity=".7" />
      <path d="M160 124 L176 108 H206 L240 60 H280" stroke="#FACC15" strokeWidth="3.5" fill="none" strokeLinejoin="round" />
    </>
  ),

  // Memory
  flashcards: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <Tile x={128} y={96} w={84} h={110} fill="#FDE68A" rot={-14} />
      <Tile x={162} y={90} w={84} h={110} fill="#FFFFFF" rot={2} text="Aa" size={34} />
      <Tile x={204} y={96} w={84} h={110} fill="#1E1B4B" rot={14} text="?" color="#FDE68A" size={44} />
    </>
  ),
  "memory-match": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 88 + (i % 3) * 72;
        const y = 56 + Math.floor(i / 3) * 70;
        const open = i === 0 || i === 4;
        return <Tile key={i} x={x} y={y} w={60} h={60} fill={open ? "#FFFFFF" : "#A855F7"} text={open ? "★" : "✦"} color={open ? "#F59E0B" : "#F5D0FE"} size={26} />;
      })}
    </>
  ),
  "word-match": ({ id, r, from, to, subject }) => {
    const t = tokens(subject ?? "English", r, 3);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M118 ${52 + i * 40} C160 ${52 + i * 40} 160 ${52 + ((i + 1) % 3) * 40} 202 ${52 + ((i + 1) % 3) * 40}`} stroke={BRIGHT[i + 2]} strokeWidth="4" fill="none" />
        ))}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <Tile x={80} y={52 + i * 40} w={76} h={28} text={t[i]} size={13} />
            <Tile x={240} y={52 + i * 40} w={76} h={28} fill="#FEF3C7" text={["meaning", "same as", "opposite"][i]} size={11} />
          </g>
        ))}
      </>
    );
  },
  "quick-recall": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <circle cx="160" cy="96" r="56" fill="#FFFFFF" />
      <circle cx="160" cy="96" r="48" fill="none" stroke="#FDE68A" strokeWidth="8" />
      <path d="M160 96 m0 -48 a48 48 0 0 1 41 72" stroke="#F43F5E" strokeWidth="8" fill="none" strokeLinecap="round" />
      <rect x="150" y="28" width="20" height="12" rx="3" fill="#FFFFFF" />
      <path d="M166 66 L144 102 H160 L154 128 L178 88 H162Z" fill="#F97316" />
      <text x="250" y="60" fontSize="22" fontWeight="900" fill="#FFFFFF">
        ×3
      </text>
    </>
  ),
  "memory-path": ({ id }) => (
    <>
      <Backdrop id={id} from="#1E1B4B" to="#0F766E" seed={id} ground={false} />
      <path d="M70 56 L150 120 L230 56 L270 120" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="4 8" fill="none" opacity=".7" />
      {[[70, 56, "#F43F5E"], [150, 120, "#FACC15"], [230, 56, "#22C55E"], [270, 120, "#38BDF8"]].map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="26" fill={c as string} opacity=".25" />
          <path d="M0 -24 L18 -8 L13 20 L-13 20 L-18 -8Z" fill={c as string} stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M0 -24 L0 20 M-18 -8 L18 -8" stroke="#FFFFFF" strokeOpacity=".45" strokeWidth="1.5" />
        </g>
      ))}
    </>
  ),
  "deck-maker": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      {[0, 1, 2].map((i) => (
        <Tile key={i} x={150 + i * 6} y={96 - i * 6} w={96} h={110} fill={["#BBF7D0", "#DCFCE7", "#FFFFFF"][i]} />
      ))}
      <path d="M144 84 h36 M144 98 h26 M144 112 h32" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
      <circle cx="226" cy="54" r="18" fill="#16A34A" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M226 45 v18 M217 54 h18" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
    </>
  ),

  // Create
  "art-studio": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M110 160 L130 40 M210 160 L190 40 M160 30 V160" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
      <rect x="104" y="36" width="112" height="86" rx="4" fill="#FFFFFF" stroke="#92400E" strokeWidth="3" />
      <path d="M116 104 Q140 60 162 92 T206 70" stroke="#F43F5E" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="184" cy="56" r="10" fill="#FACC15" />
      <path d="M118 112 Q150 98 204 110" stroke="#22C55E" strokeWidth="6" fill="none" strokeLinecap="round" />
      <ellipse cx="258" cy="130" rx="34" ry="24" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
      {BRIGHT.slice(0, 5).map((c, i) => (
        <circle key={c} cx={240 + (i % 3) * 14} cy={122 + Math.floor(i / 3) * 14} r="5.5" fill={c} />
      ))}
      <path d="M58 150 L94 98" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
      <path d="M94 98 L102 86 Q106 82 100 94Z" fill="#F43F5E" stroke="#F43F5E" strokeWidth="6" strokeLinejoin="round" />
    </>
  ),
  "comic-creator": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <rect x="30" y="26" width="124" height="130" rx="6" fill="#BAE6FD" stroke={INK} strokeWidth="4" />
      <rect x="166" y="26" width="124" height="130" rx="6" fill="#FDE68A" stroke={INK} strokeWidth="4" />
      <Kid x={92} y={130} s={0.6} kind="mira" />
      <Kid x={228} y={130} s={0.6} kind="owl" flip />
      <path d="M44 36 H130 Q140 36 140 46 V62 Q140 70 130 70 H84 L74 80 L76 70 H54 Q44 70 44 60Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
      <path d="M58 50 h58 M58 59 h40" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="218" cy="50" rx="40" ry="16" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" strokeDasharray="7 3" />
      <text x="218" y="55" textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
        WOW!
      </text>
    </>
  ),
  "story-writer": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M160 46 Q110 30 46 38 V150 Q110 142 160 158 Q210 142 274 150 V38 Q210 30 160 46Z" fill="#FFFFFF" />
      <path d="M160 46 V158" stroke="#E2E8F0" strokeWidth="3" />
      <rect x="58" y="50" width="92" height="66" rx="6" fill="#BBF7D0" />
      <circle cx="132" cy="64" r="8" fill="#FACC15" />
      <path d="M58 116 L84 84 L104 104 L120 90 L150 116Z" fill="#16A34A" />
      <path d="M62 128 h80 M62 138 h62" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
      {[60, 74, 88, 102, 116, 130].map((y, i) => (
        <path key={y} d={`M172 ${y} h${i % 3 === 2 ? 60 : 88}`} stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
      ))}
      <path d="M258 32 L274 20 L282 30 L266 42Z" fill="#F97316" />
    </>
  ),
  "mind-map": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      {[[60, 44], [262, 44], [52, 140], [268, 140], [160, 160]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M160 92 C${(160 + x) / 2} 92 ${(160 + x) / 2} ${y} ${x} ${y}`} stroke={BRIGHT[i]} strokeWidth="4" fill="none" />
          <rect x={x - 30} y={y - 12} width="60" height="24" rx="12" fill="#FFFFFF" stroke={BRIGHT[i]} strokeWidth="3" />
          <path d={`M${x - 16} ${y} h32`} stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <rect x="114" y="74" width="92" height="36" rx="18" fill={INK} />
      <path d="M134 92 h52" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  "slide-maker": ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M160 132 V164 M140 164 H180 M160 140 L132 172 M160 140 L188 172" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
      <rect x="62" y="24" width="196" height="112" rx="8" fill="#FFFFFF" />
      <rect x="62" y="24" width="196" height="16" rx="8" fill={INK} />
      <path d="M78 58 h64" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M78 74 h44 M78 86 h52 M78 98 h38" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={170 + i * 18} y={120 - (20 + i * 14)} width="12" height={20 + i * 14} rx="3" fill={BRIGHT[i + 2]} />
      ))}
    </>
  ),
  "code-lab": ({ id }) => (
    <>
      <Backdrop id={id} from="#0F172A" to="#1D4ED8" seed={id} ground={false} />
      {[["#16A34A", "When run", 30], ["#2563EB", "Move 3", 56], ["#7C3AED", "Turn right", 82], ["#EA580C", "Repeat 4", 108]].map(([c, t, y]) => (
        <g key={t as string}>
          <rect x="30" y={y as number} width="110" height="22" rx="6" fill={c as string} />
          <text x="40" y={(y as number) + 15} fontSize="11" fontWeight="800" fill="#FFFFFF">
            {t}
          </text>
        </g>
      ))}
      <rect x="40" y="134" width="90" height="20" rx="6" fill="#2563EB" opacity=".8" />
      <path d="M182 136 V64 H262 V136Z" stroke="#F97316" strokeWidth="5" fill="none" strokeLinejoin="round" />
      {Array.from({ length: 12 }).map((_, i) => (
        <circle key={i} cx={176 + (i % 4) * 30} cy={58 + Math.floor(i / 4) * 40} r="2" fill="#475569" />
      ))}
      <g transform="translate(262 136)">
        <circle r="14" fill="#E2E8F0" stroke="#475569" strokeWidth="2.5" />
        <rect x="-8" y="-5" width="16" height="9" rx="3" fill={INK} />
        <circle cx="-3" cy="-1" r="2" fill="#22D3EE" />
        <circle cx="3" cy="-1" r="2" fill="#22D3EE" />
      </g>
    </>
  ),
  "atom-builder": ({ id }) => (
    <>
      <Backdrop id={id} from="#312E81" to="#0E7490" seed={id} ground={false} />
      {[0, 60, -60].map((a) => (
        <ellipse key={a} cx="160" cy="92" rx="84" ry="26" fill="none" stroke="#FFFFFF" strokeOpacity=".6" strokeWidth="2.5" transform={`rotate(${a} 160 92)`} />
      ))}
      {[[-6, -4, 1], [6, -2, 0], [0, 7, 1], [-8, 7, 0], [8, 8, 1], [2, -10, 0]].map(([x, y, p], i) => (
        <circle key={i} cx={160 + x} cy={92 + y} r="8" fill={p ? "#EF4444" : "#94A3B8"} stroke="#FFFFFF" strokeWidth="1" />
      ))}
      {[[244, 92], [118, 20], [202, 164]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="7" fill="#60A5FA" stroke="#FFFFFF" strokeWidth="2" />
      ))}
    </>
  ),

  // Course activity families
  runner: ({ id, r, from, to, subject }) => {
    const t = tokens(subject, r, 3);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
        <path d="M140 60 H180 L300 180 H20Z" fill="#334155" />
        <path d="M160 60 V180 M150 60 L90 180 M170 60 L230 180" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="10 8" opacity=".6" />
        <path d="M0 64 H140 L20 180 H0Z" fill="#22C55E" opacity=".75" />
        <path d="M180 64 H320 V180 H300Z" fill="#22C55E" opacity=".75" />
        {t.map((x, i) => (
          <g key={i} transform={`translate(${118 + i * 42} 88)`}>
            <path d="M-17 18 V2 Q0 -14 17 2 V18" stroke={BRIGHT[i + 2]} strokeWidth="4" fill="none" />
            <rect x="-15" y="-10" width="30" height="14" rx="5" fill="#FFFFFF" />
            <text y="1" textAnchor="middle" fontSize="9" fontWeight="800" fill={INK}>
              {x}
            </text>
          </g>
        ))}
        <Kid x={160} y={150} s={0.42} kind={KIDS[Math.floor(r() * 4)]} />
      </>
    );
  },
  shooter: ({ id, r, from, to, subject }) => {
    const t = tokens(subject, r, 4);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
        {t.map((x, i) => {
          const cx = 56 + i * 70;
          const cy = 64 + (i % 2) * 26;
          const c = BRIGHT[(i + Math.floor(r() * 3)) % BRIGHT.length];
          return (
            <g key={i}>
              <path d={`M${cx} ${cy + 30} q-6 14 4 30`} stroke="#FFFFFF" strokeWidth="1.5" fill="none" opacity=".8" />
              <ellipse cx={cx} cy={cy} rx="26" ry="30" fill={c} />
              <ellipse cx={cx - 9} cy={cy - 11} rx="7" ry="10" fill="#FFFFFF" opacity=".45" />
              <path d={`M${cx - 4} ${cy + 29} h8 l-4 6z`} fill={c} />
              <text x={cx} y={cy + 6} textAnchor="middle" fontSize={x.length > 3 ? 13 : 17} fontWeight="900" fill="#FFFFFF">
                {x}
              </text>
            </g>
          );
        })}
        <circle cx="200" cy="140" r="16" fill="none" stroke="#FFFFFF" strokeWidth="3" />
        <path d="M200 118 v12 M200 150 v12 M178 140 h12 M210 140 h12" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      </>
    );
  },
  catch: ({ id, r, from, to, subject }) => {
    const t = tokens(subject, r, 3);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} />
        {t.map((x, i) => (
          <g key={i}>
            <path d={`M${84 + i * 76} ${26 + i * 16} v-18`} stroke="#FFFFFF" strokeWidth="2" strokeDasharray="3 4" opacity=".7" />
            <Tile x={84 + i * 76} y={48 + i * 16} w={42} h={42} fill={BRIGHT[i * 2]} text={x} color="#FFFFFF" rot={(i - 1) * 12} />
          </g>
        ))}
        <path d="M110 128 H210 L198 166 H122Z" fill="#B45309" stroke="#78350F" strokeWidth="3" />
        <path d="M116 140 H204 M120 152 H200" stroke="#78350F" strokeWidth="2.5" />
        <path d="M110 128 Q160 106 210 128" stroke="#92400E" strokeWidth="4" fill="none" />
      </>
    );
  },
  sorter: ({ id, r, from, to, subject }) => {
    const t = tokens(subject, r, 3);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${70 + i * 90} 140)`}>
            <path d="M-34 -26 H34 L28 26 H-28Z" fill={BRIGHT[i * 2 + 1]} stroke="#FFFFFF" strokeWidth="3" />
            <rect x="-38" y="-32" width="76" height="10" rx="4" fill="#FFFFFF" opacity=".9" />
          </g>
        ))}
        {t.map((x, i) => (
          <Tile key={i} x={96 + i * 64} y={52 + (i % 2) * 18} w={44} h={36} text={x} rot={(i - 1) * -10} />
        ))}
        <path d="M118 74 Q140 100 160 104" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
      </>
    );
  },
  stacker: ({ id, r, from, to, subject }) => {
    const t = tokens(subject, r, 4);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} />
        <path d="M232 20 V36 H160 V54" stroke="#FFFFFF" strokeWidth="4" fill="none" />
        <path d="M150 54 h20 l-4 8 h-12z" fill="#FACC15" />
        {t.map((x, i) => (
          <Tile key={i} x={160 + (i === 3 ? 0 : (i - 1) * 4)} y={i === 3 ? 80 : 150 - i * 30} w={i === 3 ? 66 : 78 - i * 6} h={28} fill={BRIGHT[i + 1]} text={x} color="#FFFFFF" />
        ))}
      </>
    );
  },
  quest: ({ id, r, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground="#4ADE80" />
      <path d="M20 164 C80 150 60 110 130 112 S220 140 240 96 S280 56 300 50" stroke="#FDE68A" strokeWidth="14" fill="none" strokeLinecap="round" />
      <path d="M20 164 C80 150 60 110 130 112 S220 140 240 96 S280 56 300 50" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 8" fill="none" />
      {[[70, 140], [130, 112], [196, 126], [244, 92]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="9" fill={i < 2 ? "#FACC15" : "#FFFFFF"} stroke="#92400E" strokeWidth="2" />
      ))}
      <path d="M296 50 V18 L314 26 L296 34" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M296 18 V52" stroke="#78350F" strokeWidth="3" />
      <Kid x={118} y={104} s={0.32} kind={KIDS[Math.floor(r() * 4)]} />
    </>
  ),
  safari: ({ id, r, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground="#16A34A" />
      {[40, 90, 250, 296].map((x, i) => (
        <g key={x}>
          <rect x={x - 3} y="100" width="6" height="46" fill="#78350F" />
          <circle cx={x} cy="92" r={22 - (i % 2) * 5} fill={i % 2 ? "#15803D" : "#166534"} />
        </g>
      ))}
      <g transform={`translate(${150 + r() * 30} 92)`}>
        <path d="M0 0 Q-26 -26 -30 0 Q-26 18 0 4Z M0 0 Q26 -26 30 0 Q26 18 0 4Z" fill="#F97316" stroke={INK} strokeWidth="2" />
        <ellipse cx="0" cy="2" rx="3" ry="12" fill={INK} />
      </g>
      <path d="M110 48 h-16 v16 M210 48 h16 v16 M110 140 h-16 v-16 M210 140 h16 v-16" stroke="#FFFFFF" strokeWidth="4" fill="none" />
      <circle cx="160" cy="94" r="4" fill="#F43F5E" />
    </>
  ),
  laser: ({ id }) => (
    <>
      <Backdrop id={id} from="#0F172A" to="#312E81" seed={id} ground={false} />
      <path d="M30 140 L120 50 L210 140 L290 60" stroke="#F43F5E" strokeWidth="4" fill="none" />
      <path d="M30 140 L120 50 L210 140 L290 60" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
      {[[120, 50, 45], [210, 140, -45]].map(([x, y, a], i) => (
        <rect key={i} x={x - 22} y={y - 4} width="44" height="8" rx="2" fill="#CBD5E1" transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <rect x="16" y="132" width="26" height="18" rx="4" fill="#475569" />
      <circle cx="290" cy="60" r="16" fill="none" stroke="#FACC15" strokeWidth="4" />
      <circle cx="290" cy="60" r="7" fill="#FACC15" />
    </>
  ),
  geometry: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M60 150 L160 30 L260 150Z" fill="#FFFFFF" opacity=".9" />
      <path d="M60 150 L160 30 L260 150Z" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M90 150 A30 30 0 0 0 79 127" stroke="#F43F5E" strokeWidth="3" fill="none" />
      <path d="M160 30 V150" stroke="#2563EB" strokeWidth="2.5" strokeDasharray="5 5" />
      <rect x="160" y="138" width="12" height="12" fill="none" stroke="#2563EB" strokeWidth="2.5" />
      <path d="M230 40 A44 44 0 0 1 306 40Z" fill="#FDE68A" opacity=".9" stroke="#CA8A04" strokeWidth="2" />
      {[0, 30, 60, 90, 120, 150, 180].map((a) => (
        <path key={a} d={`M${268 + 38 * cos(Math.PI + (a * Math.PI) / 180)} ${40 + 38 * sin(Math.PI + (a * Math.PI) / 180)} l${-6 * cos(Math.PI + (a * Math.PI) / 180)} ${-6 * sin(Math.PI + (a * Math.PI) / 180)}`} stroke="#92400E" strokeWidth="1.5" />
      ))}
      <circle cx="60" cy="56" r="22" fill="none" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M60 56 L82 56" stroke="#FFFFFF" strokeWidth="2.5" />
    </>
  ),
  chem: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M60 30 h30 M66 30 v30 L42 126 Q38 140 52 140 H98 Q112 140 108 126 L84 60 V30" fill="#FFFFFF" fillOpacity=".25" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M50 110 H100 L106 126 Q108 136 98 136 H52 Q42 136 44 126Z" fill="#22C55E" />
      {[[200, 90, 22, "#EF4444", "O"], [158, 120, 15, "#F8FAFC", "H"], [244, 122, 15, "#F8FAFC", "H"], [236, 50, 13, "#38BDF8", "N"]].map(([x, y, s, c, l], i) => (
        <g key={i}>
          {i > 0 && <path d={`M200 90 L${x} ${y}`} stroke="#FFFFFF" strokeWidth="6" />}
          <circle cx={x as number} cy={y as number} r={s as number} fill={c as string} stroke={INK} strokeWidth="2" />
          <text x={x as number} y={(y as number) + 5} textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
            {l}
          </text>
        </g>
      ))}
    </>
  ),
  money: ({ id, r, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <rect x="46" y="62" width="112" height="62" rx="8" fill="#86EFAC" stroke="#15803D" strokeWidth="3" transform="rotate(-8 102 93)" />
      <circle cx="102" cy="93" r="16" fill="none" stroke="#15803D" strokeWidth="3" />
      <text x="102" y="99" textAnchor="middle" fontSize="18" fontWeight="900" fill="#15803D">
        ₹
      </text>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <ellipse cx="214" cy={146 - i * 12} rx="34" ry="11" fill="#CA8A04" />
          <ellipse cx="214" cy={142 - i * 12} rx="34" ry="11" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
        </g>
      ))}
      <text x="214" y="112" textAnchor="middle" fontSize="13" fontWeight="900" fill="#92400E">
        ₹10
      </text>
      <path d="M248 40 L290 40 L300 56 L290 72 L248 72Z" fill="#FFFFFF" />
      <text x="270" y="61" textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
        ₹{Math.floor(r() * 90) + 10}
      </text>
    </>
  ),
  algebra: ({ id, r, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M160 46 V150 M126 160 H194" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      <path d="M60 70 L260 58" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
      <path d="M150 46 L170 46 L160 34Z" fill="#FACC15" />
      {[[80, 70], [240, 58]].map(([x, y], i) => (
        <path key={i} d={`M${x - 34} ${y + 30} H${x + 34} L${x + 28} ${y + 40} H${x - 28}Z M${x} ${y} L${x - 30} ${y + 30} M${x} ${y} L${x + 30} ${y + 30}`} stroke="#FFFFFF" strokeWidth="2.5" fill="#FFFFFF" fillOpacity=".3" />
      ))}
      <Tile x={68} y={88} w={26} h={26} fill="#F97316" text="x" color="#FFFFFF" />
      <Tile x={94} y={88} w={26} h={26} fill="#F97316" text="x" color="#FFFFFF" />
      <Tile x={240} y={76} w={34} h={26} fill="#2563EB" text={String(Math.floor(r() * 9) + 2)} color="#FFFFFF" />
    </>
  ),
  graph: ({ id, r, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <rect x="40" y="22" width="240" height="140" rx="10" fill="#FFFFFF" />
      <path d="M64 140 H262 M64 140 V36" stroke={INK} strokeWidth="2.5" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M64 ${140 - i * 24} H262`} stroke="#E2E8F0" strokeWidth="1" />
      ))}
      {[0, 1, 2, 3].map((i) => {
        const h = 24 + r() * 60;
        return <rect key={i} x={84 + i * 42} y={140 - h} width="22" height={h} rx="3" fill={BRIGHT[i + 2]} opacity=".85" />;
      })}
      <path d="M64 128 Q130 120 170 80 T262 44" stroke="#F43F5E" strokeWidth="3.5" fill="none" />
      {[[110, 116], [170, 80], [230, 54]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2" />
      ))}
    </>
  ),
  circuit: (p) => SCENES["lab-circuit"](p),
  explore: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground="#4ADE80" />
      {[[60, 120, "#FDE68A", "#DC2626"], [140, 112, "#E0F2FE", "#2563EB"], [230, 122, "#FCE7F3", "#DB2777"]].map(([x, y, w, roof], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect x="-24" y="-26" width="48" height="34" fill={w as string} stroke={INK} strokeWidth="2" />
          <path d="M-30 -24 L0 -48 L30 -24Z" fill={roof as string} stroke={INK} strokeWidth="2" />
          <rect x="-6" y="-10" width="12" height="18" fill="#92400E" />
        </g>
      ))}
      {[[100, 60], [190, 58], [276, 78]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M0 18 C-12 4 -12 -12 0 -12 C12 -12 12 4 0 18Z" fill={BRIGHT[i + 4] ?? "#F43F5E"} stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cy="-2" r="4" fill="#FFFFFF" />
        </g>
      ))}
      <circle cx="290" cy="146" r="12" fill="#16A34A" />
      <rect x="288" y="146" width="4" height="14" fill="#78350F" />
    </>
  ),
  numbers: ({ id, r, from, to, subject }) => {
    const n = Math.floor(r() * 7) + 3;
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
        <rect x="40" y="30" width="150" height="64" rx="8" fill="#FFFFFF" />
        {Array.from({ length: 10 }).map((_, i) => (
          <g key={i}>
            <rect x={48 + (i % 5) * 28} y={38 + Math.floor(i / 5) * 28} width="22" height="22" rx="4" fill="none" stroke="#CBD5E1" strokeWidth="2" />
            {i < n && <circle cx={59 + (i % 5) * 28} cy={49 + Math.floor(i / 5) * 28} r="8" fill={i < 5 ? "#F43F5E" : "#2563EB"} />}
          </g>
        ))}
        <path d="M30 146 H290" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        {Array.from({ length: 9 }).map((_, i) => (
          <g key={i}>
            <path d={`M${40 + i * 30} 140 v12`} stroke="#FFFFFF" strokeWidth="3" />
            <text x={40 + i * 30} y="170" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">
              {i}
            </text>
          </g>
        ))}
        <path d="M100 140 Q115 112 130 140 M130 140 Q145 112 160 140" stroke="#FACC15" strokeWidth="3" fill="none" />
        <Tile x={252} y={70} w={70} h={64} fill="#FFFFFF" text={subject === "Maths" ? String(n) : tokens(subject, r, 1)[0]} size={34} />
      </>
    );
  },
  clock: ({ id, r, from, to }) => {
    const h = Math.floor(r() * 12);
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
        <circle cx="160" cy="92" r="66" fill="#FFFFFF" stroke={INK} strokeWidth="6" />
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d={`M${160 + 54 * sin((i * Math.PI) / 6)} ${92 - 54 * cos((i * Math.PI) / 6)} L${160 + 60 * sin((i * Math.PI) / 6)} ${92 - 60 * cos((i * Math.PI) / 6)}`} stroke={INK} strokeWidth={i % 3 === 0 ? 4 : 2} />
        ))}
        <path d={`M160 92 L${160 + 32 * sin((h * Math.PI) / 6)} ${92 - 32 * cos((h * Math.PI) / 6)}`} stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M160 92 L160 42" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
        <circle cx="160" cy="92" r="6" fill={INK} />
        <circle cx="114" cy="30" r="10" fill="#FACC15" stroke={INK} strokeWidth="3" />
        <circle cx="206" cy="30" r="10" fill="#FACC15" stroke={INK} strokeWidth="3" />
      </>
    );
  },
  measure: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <rect x="30" y="136" width="200" height="26" rx="3" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />
      {Array.from({ length: 21 }).map((_, i) => (
        <path key={i} d={`M${36 + i * 9.4} 136 v${i % 5 === 0 ? 12 : 6}`} stroke="#92400E" strokeWidth="1.5" />
      ))}
      <path d="M90 104 L150 92 L210 104" stroke="#FFFFFF" strokeWidth="4" fill="none" />
      <path d="M150 92 V60 M138 120 H162 M150 120 V96" stroke="#FFFFFF" strokeWidth="4" />
      <ellipse cx="90" cy="108" rx="24" ry="5" fill="#FFFFFF" />
      <ellipse cx="210" cy="108" rx="24" ry="5" fill="#FFFFFF" />
      <rect x="196" y="88" width="22" height="16" rx="3" fill="#F43F5E" />
      <path d="M252 60 H294 L290 160 H256Z" fill="#FFFFFF" fillOpacity=".3" stroke="#FFFFFF" strokeWidth="3" />
      <rect x="258" y="104" width="30" height="54" fill="#38BDF8" />
    </>
  ),
  fractions: ({ id, r, from, to }) => {
    const parts = [3, 4, 6, 8][Math.floor(r() * 4)];
    const filled = Math.max(1, Math.floor(r() * parts));
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
        <circle cx="110" cy="92" r="58" fill="#FFFFFF" />
        {Array.from({ length: parts }).map((_, i) => {
          const a0 = (i / parts) * Math.PI * 2 - Math.PI / 2;
          const a1 = ((i + 1) / parts) * Math.PI * 2 - Math.PI / 2;
          return <path key={i} d={`M110 92 L${110 + 58 * cos(a0)} ${92 + 58 * sin(a0)} A58 58 0 0 1 ${110 + 58 * cos(a1)} ${92 + 58 * sin(a1)}Z`} fill={i < filled ? "#F97316" : "#FFFFFF"} stroke={INK} strokeWidth="2.5" />;
        })}
        <text x="240" y="84" textAnchor="middle" fontSize="34" fontWeight="900" fill="#FFFFFF">
          {filled}
        </text>
        <path d="M218 94 H262" stroke="#FFFFFF" strokeWidth="4" />
        <text x="240" y="130" textAnchor="middle" fontSize="34" fontWeight="900" fill="#FFFFFF">
          {parts}
        </text>
      </>
    );
  },
  letters: ({ id, r, from, to }) => {
    const w = ["CAT", "SUN", "ABC", "BAT", "PEN", "DOG"][Math.floor(r() * 6)];
    return (
      <>
        <Backdrop id={id} from={from} to={to} seed={id} />
        {w.split("").map((c, i) => (
          <Tile key={i} x={102 + i * 58} y={102 - (i % 2) * 14} w={54} h={54} fill={BRIGHT[(i * 2 + 1) % BRIGHT.length]} text={c} color="#FFFFFF" rot={(i - 1) * 6} size={30} />
        ))}
        <path d="M60 46 l6 -12 6 12 m-10 -4 h8" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
        <text x="262" y="52" fontSize="22" fontWeight="900" fill="#FFFFFF" opacity=".8">
          Aa
        </text>
      </>
    );
  },
  physics: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <path d="M30 150 L230 150 L30 70Z" fill="#FFFFFF" opacity=".9" />
      <path d="M30 70 L230 150" stroke={INK} strokeWidth="3" />
      <circle cx="104" cy="88" r="16" fill="#F97316" stroke={INK} strokeWidth="2.5" />
      <path d="M104 88 L150 106" stroke="#F43F5E" strokeWidth="4" />
      <path d="M144 98 L156 108 L142 112" fill="#F43F5E" />
      <path d="M104 88 V128" stroke="#2563EB" strokeWidth="4" />
      <path d="M98 122 L104 134 L110 122" fill="#2563EB" />
      <path d="M244 40 h40 v24 a20 20 0 0 1 -40 0Z" fill="#DC2626" />
      <rect x="244" y="40" width="10" height="12" fill="#CBD5E1" />
      <rect x="274" y="40" width="10" height="12" fill="#CBD5E1" />
      <path d="M244 90 q20 14 40 0 M250 104 q14 10 28 0" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
    </>
  ),
  space: ({ id }) => (
    <>
      <Backdrop id={id} from="#020617" to="#312E81" seed={id} ground={false} />
      <circle cx="160" cy="92" r="24" fill="#FACC15" />
      <circle cx="160" cy="92" r="40" fill="#FACC15" opacity=".15" />
      {[56, 86, 116].map((rad, i) => (
        <ellipse key={i} cx="160" cy="92" rx={rad} ry={rad * 0.42} fill="none" stroke="#FFFFFF" strokeOpacity=".3" strokeWidth="1.5" />
      ))}
      {[[160 + 56, 92, 6, "#38BDF8"], [160 - 70, 92 + 22, 9, "#F97316"], [160 + 92, 92 - 28, 11, "#A78BFA"]].map(([x, y, s, c], i) => (
        <circle key={i} cx={x} cy={y} r={s as number} fill={c as string} />
      ))}
      <ellipse cx="252" cy="64" rx="18" ry="4" fill="none" stroke="#DDD6FE" strokeWidth="2" />
    </>
  ),
  bio: ({ id, from, to }) => (
    <>
      <Backdrop id={id} from={from} to={to} seed={id} ground={false} />
      <ellipse cx="128" cy="92" rx="88" ry="60" fill="#DCFCE7" stroke="#16A34A" strokeWidth="5" />
      <circle cx="128" cy="92" r="22" fill="#A78BFA" stroke="#6D28D9" strokeWidth="3" />
      <circle cx="122" cy="88" r="7" fill="#6D28D9" />
      {[[74, 70], [182, 72], [92, 124], [176, 118]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="14" ry="7" fill={i % 2 ? "#F97316" : "#22C55E"} stroke={INK} strokeWidth="1.5" transform={`rotate(${i * 40} ${x} ${y})`} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <circle cx={262 + 16 * sin(i * 1.1)} cy={36 + i * 20} r="4.5" fill="#F43F5E" />
          <circle cx={262 - 16 * sin(i * 1.1)} cy={36 + i * 20} r="4.5" fill="#38BDF8" />
          <path d={`M${262 + 16 * sin(i * 1.1)} ${36 + i * 20} L${262 - 16 * sin(i * 1.1)} ${36 + i * 20}`} stroke="#FFFFFF" strokeWidth="2" />
        </g>
      ))}
    </>
  ),
};

/** The illustrated thumbnail. Scales to fill its box (16:9 scene). */
export function Thumb({ spec, className }: { spec: ThumbSpec; className?: string }) {
  const id = useId().replace(/:/g, "");
  const r = rng(spec.seed);
  const scene = SCENES[spec.art] ?? SCENES.shooter;
  const palettes = spec.subject ? PALETTES[spec.subject] : undefined;
  const [from, to] = palettes ? palettes[hash(spec.seed) % palettes.length] : [spec.from, spec.to];
  tokenGrade = spec.grade ?? 5;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      {scene({ id, r, from, to, subject: spec.subject })}
      <rect width={W} height={H * 0.5} fill={`url(#${id}shine)`} />
    </svg>
  );
}
