/** Original illustrations for Lucous Realms: the hero, creatures and battle arenas (SVG). */
import type { ReactNode } from "react";

// ── Hero ──────────────────────────────────────────────────────────────
export type HeroLook = { skin: string; hair: string; robe: string; hat: HatKey; wand: WandKey; cape: string };
export const SKINS = ["#F5D0B5", "#E8B48F", "#C68B59", "#8D5524", "#5C3A1E"];
export const HAIRS = ["#1C1917", "#7C2D12", "#F59E0B", "#E11D48", "#7C3AED", "#F8FAFC", "#0EA5E9"];
export const ROBES = ["#2563EB", "#7C3AED", "#16A34A", "#DC2626", "#F97316", "#0F766E", "#DB2777", "#334155"];
export type HatKey = "wizard" | "hood" | "crown" | "beanie" | "none" | "horns" | "star";
export type WandKey = "oak" | "crystal" | "flame" | "star" | "moon";

export const DEFAULT_LOOK: HeroLook = { skin: SKINS[1], hair: HAIRS[1], robe: ROBES[0], hat: "wizard", wand: "oak", cape: "#F59E0B" };

function Wand({ kind }: { kind: WandKey }) {
  const gem = { oak: "#22C55E", crystal: "#67E8F9", flame: "#F97316", star: "#FACC15", moon: "#C4B5FD" }[kind];
  return (
    <g>
      <rect x="-2.5" y="-34" width="5" height="40" rx="2.5" fill={kind === "oak" ? "#92400E" : kind === "crystal" ? "#E0F2FE" : "#334155"} stroke="#1E293B" strokeWidth="1.5" />
      {kind === "star" ? (
        <path d="M0 -50 L4 -41 L13 -41 L6 -35 L9 -26 L0 -31 L-9 -26 L-6 -35 L-13 -41 L-4 -41Z" fill={gem} stroke="#92400E" strokeWidth="1.5" />
      ) : kind === "moon" ? (
        <path d="M6 -48 A11 11 0 1 0 6 -28 A8 8 0 1 1 6 -48Z" fill={gem} stroke="#4C1D95" strokeWidth="1.5" />
      ) : (
        <path d="M0 -50 L7 -40 L0 -30 L-7 -40Z" fill={gem} stroke="#1E293B" strokeWidth="1.5" />
      )}
      <circle cx="0" cy="-40" r="12" fill={gem} opacity=".25" />
    </g>
  );
}

function Hat({ kind, robe }: { kind: HatKey; robe: string }) {
  switch (kind) {
    case "wizard":
      return (
        <g>
          <path d="M-40 -28 Q0 -40 40 -28 Q44 -22 36 -20 H-36 Q-44 -22 -40 -28Z" fill={robe} stroke="#1E293B" strokeWidth="2.5" />
          <path d="M-26 -26 Q-6 -96 34 -92 Q14 -80 22 -26Z" fill={robe} stroke="#1E293B" strokeWidth="2.5" />
          <path d="M-22 -34 Q0 -40 22 -34" stroke="#FACC15" strokeWidth="5" fill="none" />
          <path d="M6 -62 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#FACC15" />
        </g>
      );
    case "hood":
      return <path d="M-38 6 Q-44 -50 0 -54 Q44 -50 38 6 Q30 -26 0 -28 Q-30 -26 -38 6Z" fill={robe} stroke="#1E293B" strokeWidth="2.5" />;
    case "crown":
      return (
        <g>
          <path d="M-24 -24 L-26 -52 L-12 -38 L0 -58 L12 -38 L26 -52 L24 -24Z" fill="#FACC15" stroke="#92400E" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="0" cy="-34" r="4" fill="#E11D48" />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d="M-32 -18 Q-30 -54 0 -54 Q30 -54 32 -18Z" fill={robe} stroke="#1E293B" strokeWidth="2.5" />
          <rect x="-34" y="-24" width="68" height="12" rx="6" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
          <circle cx="0" cy="-58" r="8" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" />
        </g>
      );
    case "horns":
      return (
        <g fill="#F1F5F9" stroke="#1E293B" strokeWidth="2.5">
          <path d="M-22 -24 Q-44 -40 -34 -66 Q-30 -44 -12 -34Z" />
          <path d="M22 -24 Q44 -40 34 -66 Q30 -44 12 -34Z" />
        </g>
      );
    case "star":
      return <path d="M0 -70 L8 -50 L30 -50 L13 -37 L20 -16 L0 -29 L-20 -16 L-13 -37 L-30 -50 L-8 -50Z" fill="#FACC15" stroke="#92400E" strokeWidth="2.5" strokeLinejoin="round" />;
    default:
      return null;
  }
}

/** The player's hero, about 160 units tall with feet at y = 70, facing right. */
export function HeroArt({ look, pose = "idle" }: { look: HeroLook; pose?: "idle" | "cast" | "hurt" | "win" }) {
  const armUp = pose === "cast" || pose === "win";
  return (
    <g>
      <ellipse cx="0" cy="72" rx="34" ry="7" fill="#000" opacity=".2" />
      {/* cape */}
      <path d="M-24 4 Q-48 40 -36 66 H20 Q10 30 18 4Z" fill={look.cape} stroke="#1E293B" strokeWidth="2.5" />
      {/* legs + boots */}
      <rect x="-15" y="44" width="12" height="20" rx="5" fill="#334155" />
      <rect x="4" y="44" width="12" height="20" rx="5" fill="#334155" />
      <path d="M-18 62 h16 q4 0 4 6 h-22z M2 62 h16 q6 0 6 6 h-22z" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
      {/* robe */}
      <path d="M-24 2 Q-30 36 -26 50 H28 Q32 36 24 2 Q0 -6 -24 2Z" fill={look.robe} stroke="#1E293B" strokeWidth="2.5" />
      <path d="M-26 40 H28" stroke="#FACC15" strokeWidth="4" />
      <path d="M0 4 V40" stroke="#1E293B" strokeOpacity=".25" strokeWidth="2" />
      <circle cx="0" cy="22" r="5" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
      {/* back arm */}
      <path d="M-22 10 Q-34 24 -26 36" stroke={look.robe} strokeWidth="11" strokeLinecap="round" fill="none" />
      <circle cx="-26" cy="37" r="6" fill={look.skin} stroke="#1E293B" strokeWidth="1.5" />
      {/* head */}
      <g transform="translate(0 -26)">
        <path d="M-34 -6 Q-38 28 -24 30 Q0 34 24 30 Q38 28 34 -6Z" fill={look.hair} />
        <circle r="34" fill={look.skin} stroke="#1E293B" strokeWidth="2.5" />
        <path d="M-34 -4 Q-32 -36 2 -36 Q34 -34 34 -6 Q22 -22 6 -20 Q10 -12 -2 -10 Q-10 -24 -34 -4Z" fill={look.hair} stroke="#1E293B" strokeWidth="2" />
        <ellipse cx="-2" cy="2" rx="5.5" ry={pose === "hurt" ? 2 : 7} fill="#1E293B" />
        <ellipse cx="18" cy="2" rx="5.5" ry={pose === "hurt" ? 2 : 7} fill="#1E293B" />
        <circle cx="0" cy="-1" r="2" fill="#fff" />
        <circle cx="20" cy="-1" r="2" fill="#fff" />
        <ellipse cx="-10" cy="14" rx="6" ry="3.5" fill="#FB7185" opacity=".5" />
        <ellipse cx="26" cy="14" rx="5" ry="3.5" fill="#FB7185" opacity=".5" />
        {pose === "hurt" ? <path d="M2 18 Q8 14 14 18" stroke="#7C2D12" strokeWidth="2.5" fill="none" /> : <path d="M2 15 Q9 22 16 15" stroke="#7C2D12" strokeWidth="2.5" fill={pose === "win" || pose === "cast" ? "#fff" : "none"} strokeLinecap="round" />}
        <Hat kind={look.hat} robe={look.robe} />
      </g>
      {/* front arm + wand */}
      <g transform={armUp ? "translate(22 6) rotate(-55)" : "translate(22 10) rotate(-10)"}>
        <path d="M0 0 Q10 14 6 26" stroke={look.robe} strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="6" cy="28" r="6" fill={look.skin} stroke="#1E293B" strokeWidth="1.5" />
        <g transform="translate(6 32) rotate(150)">
          <Wand kind={look.wand} />
        </g>
      </g>
    </g>
  );
}

// ── Creatures ─────────────────────────────────────────────────────────
export type Element = "nature" | "fire" | "water" | "ice" | "storm" | "shadow" | "earth" | "light";
export const ELEMENT_COLOR: Record<Element, string> = { nature: "#22C55E", fire: "#F97316", water: "#0EA5E9", ice: "#67E8F9", storm: "#FACC15", shadow: "#A855F7", earth: "#A16207", light: "#F472B6" };

export type Species = "sproutling" | "emberfox" | "bubblepup" | "frostbun" | "voltwing" | "gloomcat" | "rockling" | "glimmoth";

function Eyes({ y = -6, gap = 14, size = 7, mood }: { y?: number; gap?: number; size?: number; mood: "idle" | "hurt" | "angry" }) {
  if (mood === "hurt")
    return (
      <g stroke="#1E293B" strokeWidth="3" strokeLinecap="round">
        <path d={`M${-gap - 5} ${y - 4} l8 6 m0 -6 l-8 6`} />
        <path d={`M${gap - 3} ${y - 4} l8 6 m0 -6 l-8 6`} />
      </g>
    );
  return (
    <g>
      <ellipse cx={-gap} cy={y} rx={size * 0.8} ry={size} fill="#1E293B" />
      <ellipse cx={gap} cy={y} rx={size * 0.8} ry={size} fill="#1E293B" />
      <circle cx={-gap + 2} cy={y - 3} r={size * 0.32} fill="#fff" />
      <circle cx={gap + 2} cy={y - 3} r={size * 0.32} fill="#fff" />
      {mood === "angry" && <path d={`M${-gap - 8} ${y - 12} L${-gap + 6} ${y - 7} M${gap + 8} ${y - 12} L${gap - 6} ${y - 7}`} stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />}
    </g>
  );
}

const Shadow = () => <ellipse cx="0" cy="44" rx="40" ry="7" fill="#000" opacity=".2" />;

/** A creature centred on (0, 0), roughly 100 units across, facing left. */
export function CreatureArt({ species, mood = "idle", boss = false }: { species: Species; mood?: "idle" | "hurt" | "angry"; boss?: boolean }) {
  const crown = boss ? (
    <g transform="translate(0 -52)">
      <path d="M-18 6 L-20 -14 L-9 -4 L0 -20 L9 -4 L20 -14 L18 6Z" fill="#FACC15" stroke="#92400E" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="0" cy="-2" r="3.5" fill="#E11D48" />
    </g>
  ) : null;
  const stroke = { stroke: "#1E293B", strokeWidth: 2.5, strokeLinejoin: "round" as const };
  let body: ReactNode;
  switch (species) {
    case "sproutling":
      body = (
        <g>
          <path d="M-36 30 Q-44 -20 0 -34 Q44 -20 36 30 Q0 44 -36 30Z" fill="#4ADE80" {...stroke} />
          <ellipse cx="0" cy="18" rx="20" ry="16" fill="#BBF7D0" />
          <path d="M0 -34 Q-4 -52 -24 -58 Q-14 -40 0 -34" fill="#16A34A" {...stroke} />
          <path d="M0 -34 Q8 -56 30 -54 Q18 -38 0 -34" fill="#22C55E" {...stroke} />
          <Eyes mood={mood} y={-6} />
          <path d="M-6 8 Q0 13 6 8" stroke="#14532D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <ellipse cx="-24" cy="38" rx="9" ry="5" fill="#16A34A" {...stroke} />
          <ellipse cx="24" cy="38" rx="9" ry="5" fill="#16A34A" {...stroke} />
        </g>
      );
      break;
    case "emberfox":
      body = (
        <g>
          <path d="M30 20 Q70 10 62 -34 Q54 -10 44 -16 Q52 -30 42 -44 Q38 -20 26 0Z" fill="#FB923C" {...stroke} />
          <path d="M50 -24 Q56 -10 46 0" stroke="#FDE047" strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="0" cy="12" rx="34" ry="30" fill="#F97316" {...stroke} />
          <path d="M-30 -16 L-34 -54 L-8 -30Z M30 -16 L34 -54 L8 -30Z" fill="#F97316" {...stroke} />
          <path d="M-28 -22 L-30 -44 L-14 -30Z M28 -22 L30 -44 L14 -30Z" fill="#7C2D12" />
          <ellipse cx="0" cy="-4" rx="32" ry="26" fill="#F97316" {...stroke} />
          <path d="M-18 6 Q0 26 18 6 Q0 14 -18 6Z" fill="#FFF7ED" />
          <Eyes mood={mood} y={-8} />
          <ellipse cx="0" cy="6" rx="4" ry="3" fill="#1E293B" />
          <rect x="-24" y="34" width="12" height="10" rx="4" fill="#7C2D12" />
          <rect x="12" y="34" width="12" height="10" rx="4" fill="#7C2D12" />
        </g>
      );
      break;
    case "bubblepup":
      body = (
        <g>
          <circle cx="40" cy="-40" r="8" fill="#BAE6FD" opacity=".8" stroke="#0EA5E9" strokeWidth="2" />
          <circle cx="50" cy="-56" r="5" fill="#BAE6FD" opacity=".8" stroke="#0EA5E9" strokeWidth="2" />
          <ellipse cx="0" cy="14" rx="36" ry="28" fill="#38BDF8" {...stroke} />
          <ellipse cx="0" cy="-8" rx="34" ry="28" fill="#38BDF8" {...stroke} />
          <path d="M-30 -20 Q-50 0 -38 22 Q-28 4 -22 -10Z M30 -20 Q50 0 38 22 Q28 4 22 -10Z" fill="#0369A1" {...stroke} />
          <ellipse cx="0" cy="6" rx="16" ry="10" fill="#E0F2FE" />
          <Eyes mood={mood} y={-12} />
          <ellipse cx="0" cy="2" rx="5" ry="3.5" fill="#1E293B" />
          <path d="M-4 10 Q0 16 4 10" fill="#F472B6" />
          <path d="M-40 6 Q-58 4 -54 -10" stroke="#38BDF8" strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
      );
      break;
    case "frostbun":
      body = (
        <g>
          <path d="M-18 -26 Q-30 -78 -12 -80 Q2 -60 -6 -28Z M18 -26 Q30 -78 12 -80 Q-2 -60 6 -28Z" fill="#F0F9FF" {...stroke} />
          <path d="M-14 -34 Q-20 -66 -12 -70 M14 -34 Q20 -66 12 -70" stroke="#A5F3FC" strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="0" cy="8" rx="36" ry="34" fill="#F0F9FF" {...stroke} />
          <ellipse cx="0" cy="20" rx="20" ry="16" fill="#CFFAFE" />
          <Eyes mood={mood} y={-6} />
          <path d="M-4 6 L0 10 L4 6" stroke="#1E293B" strokeWidth="2.5" fill="none" />
          <path d="M-34 -6 l-10 -6 m10 6 l-12 2 m12 -2 l-8 8" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
          <path d="M0 -40 l0 -8 m0 8 l6 -5 m-6 5 l-6 -5" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
      break;
    case "voltwing":
      body = (
        <g>
          <path d="M-20 -6 Q-60 -40 -66 -6 Q-50 4 -24 10Z M20 -6 Q60 -40 66 -6 Q50 4 24 10Z" fill="#FDE047" {...stroke} />
          <path d="M-40 -14 L-52 -4 M40 -14 L52 -4" stroke="#CA8A04" strokeWidth="3" />
          <ellipse cx="0" cy="8" rx="30" ry="32" fill="#FACC15" {...stroke} />
          <path d="M-8 -22 L4 -50 L0 -34 L14 -40 L-2 -14Z" fill="#FDE047" {...stroke} />
          <ellipse cx="0" cy="18" rx="16" ry="14" fill="#FEF9C3" />
          <Eyes mood={mood} y={-2} gap={12} />
          <path d="M-6 8 L0 16 L6 8Z" fill="#F97316" {...stroke} />
          <path d="M-12 40 v6 M12 40 v6" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
      break;
    case "gloomcat":
      body = (
        <g>
          <path d="M28 24 Q64 30 56 -10 Q50 6 38 6" stroke="#7E22CE" strokeWidth="10" fill="none" strokeLinecap="round" />
          <ellipse cx="0" cy="18" rx="32" ry="26" fill="#7E22CE" {...stroke} />
          <path d="M-30 -10 L-30 -50 L-6 -26Z M30 -10 L30 -50 L6 -26Z" fill="#7E22CE" {...stroke} />
          <ellipse cx="0" cy="-6" rx="32" ry="26" fill="#7E22CE" {...stroke} />
          {mood === "hurt" ? (
            <Eyes mood="hurt" y={-8} />
          ) : (
            <g fill="#FDE047">
              <path d="M-14 -18 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" />
              <path d="M14 -18 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" />
            </g>
          )}
          <path d="M-6 6 Q0 10 6 6" stroke="#F0ABFC" strokeWidth="2.5" fill="none" />
          <path d="M-28 4 H-44 M-28 10 L-42 14 M28 4 H44 M28 10 L42 14" stroke="#E9D5FF" strokeWidth="1.5" />
        </g>
      );
      break;
    case "rockling":
      body = (
        <g>
          <path d="M-40 30 L-44 -6 L-24 -36 L10 -40 L38 -20 L44 20 L30 38 L-24 40Z" fill="#A8A29E" {...stroke} />
          <path d="M-24 -36 L-10 -14 L10 -40 M-10 -14 L38 -20 M-44 -6 L-10 -14" stroke="#78716C" strokeWidth="2" fill="none" />
          <path d="M-24 -36 Q-10 -48 10 -40 Q-2 -34 -24 -36Z" fill="#65A30D" />
          <Eyes mood={mood} y={4} gap={15} />
          <path d="M-10 24 H10" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 -30 l6 -12 6 12z" fill="#67E8F9" stroke="#0E7490" strokeWidth="1.5" />
        </g>
      );
      break;
    case "glimmoth":
      body = (
        <g>
          <path d="M-8 -6 Q-56 -60 -60 -10 Q-56 20 -10 8Z M8 -6 Q56 -60 60 -10 Q56 20 10 8Z" fill="#F9A8D4" {...stroke} />
          <circle cx="-38" cy="-18" r="8" fill="#FDF2F8" />
          <circle cx="38" cy="-18" r="8" fill="#FDF2F8" />
          <path d="M-8 10 Q-40 40 -30 50 Q-10 40 -6 16Z M8 10 Q40 40 30 50 Q10 40 6 16Z" fill="#F472B6" {...stroke} />
          <ellipse cx="0" cy="8" rx="16" ry="30" fill="#FCE7F3" {...stroke} />
          <path d="M-6 -20 Q-14 -46 -24 -46 M6 -20 Q14 -46 24 -46" stroke="#1E293B" strokeWidth="2.5" fill="none" />
          <circle cx="-24" cy="-46" r="4" fill="#FACC15" />
          <circle cx="24" cy="-46" r="4" fill="#FACC15" />
          <Eyes mood={mood} y={-4} gap={7} size={5} />
        </g>
      );
      break;
  }
  return (
    <g>
      <Shadow />
      {boss && <circle r="62" fill="#E11D48" opacity=".12" />}
      {body}
      {crown}
    </g>
  );
}

// ── Arenas ────────────────────────────────────────────────────────────
export type ArenaKey = "meadow" | "caves" | "coast" | "volcano" | "peaks" | "tower";

/** Battle background, 1000 × 560 units. */
export function ArenaBg({ arena }: { arena: ArenaKey }) {
  const ground = (fill: string, edge: string) => (
    <>
      <path d="M0 390 Q250 350 500 380 T1000 370 V560 H0Z" fill={edge} />
      <path d="M0 410 Q250 380 500 400 T1000 395 V560 H0Z" fill={fill} />
      <ellipse cx="250" cy="470" rx="170" ry="34" fill="#000" opacity=".08" />
      <ellipse cx="760" cy="440" rx="170" ry="34" fill="#000" opacity=".08" />
    </>
  );
  switch (arena) {
    case "meadow":
      return (
        <g>
          <defs>
            <linearGradient id="ar-meadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7DD3FC" />
              <stop offset="1" stopColor="#E0F2FE" />
            </linearGradient>
          </defs>
          <rect width="1000" height="560" fill="url(#ar-meadow)" />
          <circle cx="840" cy="90" r="50" fill="#FEF08A" />
          <g fill="#fff" opacity=".9">
            <ellipse cx="200" cy="90" rx="70" ry="20" />
            <ellipse cx="240" cy="78" rx="44" ry="22" />
            <ellipse cx="620" cy="130" rx="60" ry="16" />
          </g>
          <path d="M0 330 Q200 250 420 320 T1000 300 V420 H0Z" fill="#86EFAC" />
          {[80, 160, 900, 960].map((x, i) => (
            <g key={x} transform={`translate(${x} ${300 + (i % 2) * 20})`}>
              <rect x="-7" y="0" width="14" height="60" fill="#92400E" />
              <circle cx="0" cy="-10" r={36 - (i % 2) * 8} fill={i % 2 ? "#16A34A" : "#15803D"} />
            </g>
          ))}
          {ground("#4ADE80", "#22C55E")}
          {[[120, 500], [400, 520], [620, 480], [860, 510], [300, 455]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect x="-2" y="-14" width="4" height="14" fill="#15803D" />
              <circle cx="0" cy="-16" r="7" fill={["#F472B6", "#FACC15", "#fff", "#F97316", "#A78BFA"][i]} />
              <circle cx="0" cy="-16" r="3" fill="#FDE047" />
            </g>
          ))}
          <g transform="translate(520 400)">
            <rect x="-6" y="-20" width="12" height="20" fill="#FEF3C7" />
            <path d="M-26 -20 Q0 -50 26 -20Z" fill="#DC2626" />
            <circle cx="-8" cy="-30" r="4" fill="#fff" />
            <circle cx="9" cy="-27" r="3" fill="#fff" />
          </g>
        </g>
      );
    case "caves":
      return (
        <g>
          <rect width="1000" height="560" fill="#1E1B4B" />
          <path d="M0 0 H1000 V120 Q900 170 820 110 Q760 180 660 120 Q560 190 460 110 Q360 170 260 120 Q160 180 60 110 L0 140Z" fill="#312E81" />
          {[[90, 120, 40], [300, 130, 26], [560, 120, 34], [800, 120, 30]].map(([x, y, h], i) => (
            <path key={i} d={`M${x - 14} ${y} L${x} ${y + h} L${x + 14} ${y}Z`} fill="#4338CA" />
          ))}
          {[[60, 380, 90], [150, 390, 60], [880, 370, 110], [950, 390, 70], [440, 360, 50]].map(([x, y, h], i) => (
            <g key={i}>
              <path d={`M${x - h / 3} ${y} L${x} ${y - h} L${x + h / 3} ${y}Z`} fill={i % 2 ? "#A78BFA" : "#67E8F9"} opacity=".85" />
              <path d={`M${x} ${y - h} L${x + h / 3} ${y} L${x + 4} ${y}Z`} fill="#fff" opacity=".35" />
              <circle cx={x} cy={y - h / 2} r={h * 0.7} fill={i % 2 ? "#A78BFA" : "#67E8F9"} opacity=".12" />
            </g>
          ))}
          {ground("#4C1D95", "#6D28D9")}
        </g>
      );
    case "coast":
      return (
        <g>
          <defs>
            <linearGradient id="ar-coast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#38BDF8" />
              <stop offset="1" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect width="1000" height="560" fill="url(#ar-coast)" />
          <circle cx="160" cy="100" r="46" fill="#FEF08A" />
          <rect y="240" width="1000" height="160" fill="#0284C7" />
          {[260, 300, 340].map((y) => (
            <path key={y} d={`M0 ${y} Q60 ${y - 8} 120 ${y} T240 ${y} T360 ${y} T480 ${y} T600 ${y} T720 ${y} T840 ${y} T960 ${y} T1080 ${y}`} stroke="#fff" strokeOpacity=".4" strokeWidth="3" fill="none" />
          ))}
          <path d="M860 400 Q850 300 880 220" stroke="#92400E" strokeWidth="16" fill="none" />
          <path d="M880 220 q-70 -10 -100 30 M880 220 q60 -40 100 0 M880 220 q-30 -60 -90 -60 M880 220 q40 -70 90 -56" stroke="#16A34A" strokeWidth="14" fill="none" strokeLinecap="round" />
          {ground("#FDE68A", "#FCD34D")}
          <path d="M120 500 l14 -10 14 10 -6 14 h-16z" fill="#F97316" />
          <circle cx="680" cy="500" r="10" fill="#F472B6" />
        </g>
      );
    case "volcano":
      return (
        <g>
          <defs>
            <linearGradient id="ar-volc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#450A0A" />
              <stop offset="1" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <rect width="1000" height="560" fill="url(#ar-volc)" />
          <path d="M300 340 L460 110 H540 L700 340Z" fill="#292524" />
          <path d="M460 110 H540 L520 150 Q500 140 480 150Z" fill="#F97316" />
          <path d="M490 120 Q470 40 520 0 Q540 60 510 120" fill="#FACC15" opacity=".5" />
          <path d="M500 150 Q480 240 520 340" stroke="#F97316" strokeWidth="10" fill="none" />
          {Array.from({ length: 14 }).map((_, i) => (
            <circle key={i} cx={(i * 73) % 1000} cy={60 + ((i * 37) % 260)} r="2.5" fill="#FDBA74" opacity=".7" />
          ))}
          {ground("#57534E", "#292524")}
          <path d="M0 470 Q160 450 300 480 Q260 500 0 510Z" fill="#F97316" opacity=".85" />
          <path d="M700 520 Q840 500 1000 520 V540 Q840 540 700 520Z" fill="#F97316" opacity=".85" />
        </g>
      );
    case "peaks":
      return (
        <g>
          <rect width="1000" height="560" fill="#334155" />
          <g fill="#475569">
            <ellipse cx="200" cy="80" rx="160" ry="44" />
            <ellipse cx="560" cy="60" rx="200" ry="50" />
            <ellipse cx="880" cy="90" rx="150" ry="40" />
          </g>
          <path d="M600 90 L570 170 L600 165 L560 260" stroke="#FDE047" strokeWidth="6" fill="none" strokeLinejoin="round" />
          <path d="M0 350 L140 170 L240 290 L380 130 L520 300 L640 180 L800 320 L900 200 L1000 300 V420 H0Z" fill="#64748B" />
          <path d="M140 170 L170 210 L120 200Z M380 130 L410 175 L350 170Z M640 180 L668 220 L615 215Z M900 200 L925 236 L880 232Z" fill="#F8FAFC" />
          {ground("#94A3B8", "#64748B")}
        </g>
      );
    case "tower":
      return (
        <g>
          <rect width="1000" height="560" fill="#0F0A1F" />
          <circle cx="800" cy="110" r="60" fill="#E9D5FF" />
          <circle cx="780" cy="100" r="60" fill="#0F0A1F" opacity=".25" />
          {Array.from({ length: 30 }).map((_, i) => (
            <circle key={i} cx={(i * 97) % 1000} cy={(i * 41) % 260} r="1.6" fill="#fff" opacity=".7" />
          ))}
          <rect x="420" y="40" width="160" height="360" fill="#1E1B4B" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={430 + i * 40} y="26" width="24" height="20" fill="#1E1B4B" />
          ))}
          <rect x="482" y="120" width="36" height="56" rx="18" fill="#A855F7" opacity=".7" />
          <rect x="482" y="240" width="36" height="56" rx="18" fill="#A855F7" opacity=".5" />
          {ground("#312E81", "#1E1B4B")}
          <g opacity=".5">
            <ellipse cx="200" cy="480" rx="120" ry="18" fill="#A855F7" />
            <ellipse cx="800" cy="460" rx="100" ry="14" fill="#A855F7" />
          </g>
        </g>
      );
  }
}
