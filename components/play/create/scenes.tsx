/**
 * Original illustrations shared by Comic Creator and Story Writer: scene
 * backgrounds (400 × 300 units) and characters/props drawn around (0, 0).
 */

export const SCENES = ["park", "classroom", "space", "beach", "city", "forest", "castle", "lab"] as const;
export type SceneKey = (typeof SCENES)[number];
export const SCENE_LABEL: Record<SceneKey, string> = { park: "Park", classroom: "Classroom", space: "Space", beach: "Beach", city: "City", forest: "Forest", castle: "Castle", lab: "Science lab" };

export function SceneBg({ scene, id }: { scene: SceneKey; id: string }) {
  const g = (name: string) => `${id}-${name}`;
  switch (scene) {
    case "park":
      return (
        <g>
          <defs>
            <linearGradient id={g("sky")} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7DD3FC" />
              <stop offset="1" stopColor="#E0F2FE" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill={`url(#${g("sky")})`} />
          <circle cx="340" cy="50" r="26" fill="#FDE047" />
          <ellipse cx="90" cy="60" rx="38" ry="12" fill="#fff" />
          <ellipse cx="110" cy="52" rx="24" ry="12" fill="#fff" />
          <path d="M0 200 Q100 160 200 190 T400 180 V300 H0Z" fill="#86EFAC" />
          <path d="M0 230 Q120 210 240 230 T400 220 V300 H0Z" fill="#4ADE80" />
          <rect x="52" y="130" width="12" height="80" fill="#92400E" />
          <circle cx="58" cy="120" r="36" fill="#16A34A" />
          <circle cx="36" cy="138" r="22" fill="#15803D" />
          <rect x="300" y="200" width="70" height="8" rx="3" fill="#B45309" />
          <rect x="306" y="208" width="6" height="20" fill="#78350F" />
          <rect x="358" y="208" width="6" height="20" fill="#78350F" />
          <path d="M260 300 Q240 260 280 230" stroke="#FDE68A" strokeWidth="18" fill="none" opacity=".7" />
        </g>
      );
    case "classroom":
      return (
        <g>
          <rect width="400" height="300" fill="#FEF3C7" />
          <rect y="220" width="400" height="80" fill="#D6A574" />
          <rect x="70" y="40" width="200" height="110" rx="6" fill="#14532D" stroke="#92400E" strokeWidth="8" />
          <path d="M95 75 H170 M95 95 H210 M95 115 H150" stroke="#F8FAFC" strokeWidth="4" strokeLinecap="round" opacity=".8" />
          <text x="200" y="125" fontSize="22" fill="#F8FAFC" fontWeight="700" opacity=".85">
            2+3=5
          </text>
          <rect x="300" y="50" width="70" height="80" rx="4" fill="#BAE6FD" stroke="#fff" strokeWidth="6" />
          <path d="M335 50 V130 M300 90 H370" stroke="#fff" strokeWidth="4" />
          <circle cx="40" cy="60" r="18" fill="#fff" stroke="#334155" strokeWidth="3" />
          <path d="M40 60 V48 M40 60 L48 64" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <rect x="250" y="200" width="120" height="14" rx="3" fill="#92400E" />
          <rect x="260" y="214" width="8" height="40" fill="#78350F" />
          <rect x="352" y="214" width="8" height="40" fill="#78350F" />
        </g>
      );
    case "space":
      return (
        <g>
          <rect width="400" height="300" fill="#0B1020" />
          {Array.from({ length: 50 }).map((_, i) => (
            <circle key={i} cx={(i * 83) % 400} cy={(i * 47) % 300} r={(i % 3) * 0.6 + 0.6} fill="#fff" opacity={0.4 + (i % 5) / 8} />
          ))}
          <circle cx="320" cy="70" r="40" fill="#F97316" />
          <ellipse cx="320" cy="70" rx="64" ry="12" fill="none" stroke="#FDBA74" strokeWidth="5" />
          <circle cx="60" cy="260" r="110" fill="#334155" />
          <circle cx="30" cy="200" r="14" fill="#1E293B" />
          <circle cx="110" cy="240" r="20" fill="#1E293B" />
          <path d="M180 80 l6 -14 l6 14 l14 6 l-14 6 l-6 14 l-6 -14 l-14 -6z" fill="#FDE68A" />
        </g>
      );
    case "beach":
      return (
        <g>
          <rect width="400" height="300" fill="#BAE6FD" />
          <circle cx="80" cy="60" r="30" fill="#FDE047" />
          <rect y="140" width="400" height="80" fill="#0EA5E9" />
          <path d="M0 150 Q50 140 100 150 T200 150 T300 150 T400 150" stroke="#fff" strokeWidth="3" fill="none" opacity=".7" />
          <path d="M0 210 Q200 180 400 210 V300 H0Z" fill="#FDE68A" />
          <path d="M330 300 Q320 220 340 160" stroke="#92400E" strokeWidth="10" fill="none" />
          <path d="M340 160 q-50 -10 -70 20 M340 160 q40 -30 70 0 M340 160 q-20 -40 -60 -40 M340 160 q30 -50 60 -40" stroke="#16A34A" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M60 260 l30 -50 l30 50z" fill="#F43F5E" />
        </g>
      );
    case "city":
      return (
        <g>
          <rect width="400" height="300" fill="#FDBA74" />
          <circle cx="200" cy="140" r="60" fill="#FDE68A" opacity=".8" />
          {[[0, 90, 60], [55, 60, 50], [100, 120, 70], [165, 40, 55], [215, 100, 60], [270, 70, 50], [315, 110, 85]].map(([x, top, w], i) => (
            <g key={i}>
              <rect x={x} y={top} width={w} height={240 - top} fill={["#7C3AED", "#6D28D9", "#4C1D95", "#5B21B6", "#7C3AED", "#4338CA", "#6D28D9"][i]} />
              {Array.from({ length: Math.floor((240 - top) / 26) }).map((_, r) => (
                <rect key={r} x={x + 10} y={top + 12 + r * 26} width={w - 20} height="10" fill="#FDE68A" opacity=".55" />
              ))}
            </g>
          ))}
          <rect y="240" width="400" height="60" fill="#334155" />
          <path d="M0 270 H400" stroke="#FDE68A" strokeWidth="4" strokeDasharray="22 18" />
        </g>
      );
    case "forest":
      return (
        <g>
          <rect width="400" height="300" fill="#D9F99D" />
          <rect y="230" width="400" height="70" fill="#65A30D" />
          {[20, 90, 160, 250, 330, 380].map((x, i) => (
            <g key={x}>
              <rect x={x - 6} y={120 + (i % 2) * 20} width="12" height="120" fill="#78350F" />
              <path d={`M${x} ${40 + (i % 2) * 20} L${x + 45} ${150 + (i % 2) * 20} H${x - 45}Z`} fill={i % 2 ? "#15803D" : "#166534"} />
              <path d={`M${x} ${80 + (i % 2) * 20} L${x + 52} ${190 + (i % 2) * 20} H${x - 52}Z`} fill={i % 2 ? "#16A34A" : "#15803D"} />
            </g>
          ))}
          <circle cx="210" cy="260" r="10" fill="#DC2626" />
          <rect x="207" y="260" width="6" height="14" fill="#FEF3C7" />
        </g>
      );
    case "castle":
      return (
        <g>
          <rect width="400" height="300" fill="#C4B5FD" />
          <path d="M0 230 Q200 200 400 230 V300 H0Z" fill="#86EFAC" />
          <rect x="110" y="100" width="180" height="140" fill="#E2E8F0" />
          {[110, 150, 190, 230, 270].map((x) => (
            <rect key={x} x={x} y="88" width="20" height="16" fill="#E2E8F0" />
          ))}
          <rect x="80" y="70" width="50" height="170" fill="#CBD5E1" />
          <rect x="270" y="70" width="50" height="170" fill="#CBD5E1" />
          <path d="M72 72 L105 20 L138 72Z M262 72 L295 20 L328 72Z" fill="#E11D48" />
          <path d="M175 240 V190 Q200 160 225 190 V240Z" fill="#78350F" />
          <rect x="95" y="110" width="20" height="28" rx="10" fill="#475569" />
          <rect x="285" y="110" width="20" height="28" rx="10" fill="#475569" />
          <path d="M105 20 V4 L120 10 L105 16" fill="#FACC15" stroke="#334155" />
        </g>
      );
    case "lab":
      return (
        <g>
          <rect width="400" height="300" fill="#E0F2FE" />
          <rect y="200" width="400" height="100" fill="#94A3B8" />
          <rect y="196" width="400" height="10" fill="#64748B" />
          <rect x="20" y="30" width="140" height="120" rx="6" fill="#fff" stroke="#CBD5E1" strokeWidth="4" />
          <path d="M40 120 L60 80 L80 100 L110 50 L140 70" stroke="#2563EB" strokeWidth="4" fill="none" />
          <path d="M240 196 V150 L222 120 V100 H262 V120 L244 150" fill="none" stroke="#334155" strokeWidth="3" />
          <path d="M290 196 V120 H310 V196" fill="#A7F3D0" stroke="#334155" strokeWidth="3" />
          <path d="M330 196 L345 140 H365 L380 196Z" fill="#F9A8D4" stroke="#334155" strokeWidth="3" />
          <circle cx="352" cy="120" r="5" fill="#F9A8D4" />
          <circle cx="360" cy="104" r="3" fill="#F9A8D4" />
        </g>
      );
  }
}

export const CHARACTERS = ["mira", "arjun", "zoya", "kabir", "robo", "owl", "cat", "dino"] as const;
export type CharacterKey = (typeof CHARACTERS)[number];
export const CHARACTER_LABEL: Record<CharacterKey, string> = { mira: "Mira", arjun: "Arjun", zoya: "Zoya", kabir: "Kabir", robo: "Robo", owl: "Professor Owl", cat: "Pixel the cat", dino: "Dino" };
export const MOODS = ["happy", "surprised", "sad", "angry", "thinking"] as const;
export type Mood = (typeof MOODS)[number];

function Face({ mood, eyeY = -6, skin = "#F5C6A5" }: { mood: Mood; eyeY?: number; skin?: string }) {
  const mouth =
    mood === "happy" ? <path d="M-9 8 Q0 18 9 8" stroke="#7C2D12" strokeWidth="3" fill="#fff" strokeLinecap="round" /> : mood === "surprised" ? <ellipse cx="0" cy="11" rx="5" ry="7" fill="#7C2D12" /> : mood === "sad" ? <path d="M-8 14 Q0 6 8 14" stroke="#7C2D12" strokeWidth="3" fill="none" strokeLinecap="round" /> : mood === "angry" ? <path d="M-8 13 H8" stroke="#7C2D12" strokeWidth="3" strokeLinecap="round" /> : <path d="M-6 12 Q2 9 8 13" stroke="#7C2D12" strokeWidth="3" fill="none" strokeLinecap="round" />;
  return (
    <g>
      <ellipse cx="-11" cy={eyeY} rx="5" ry={mood === "surprised" ? 7 : 6} fill="#1E293B" />
      <ellipse cx="11" cy={eyeY} rx="5" ry={mood === "surprised" ? 7 : 6} fill="#1E293B" />
      <circle cx="-9" cy={eyeY - 2} r="1.8" fill="#fff" />
      <circle cx="13" cy={eyeY - 2} r="1.8" fill="#fff" />
      {mood === "angry" && <path d={`M-17 ${eyeY - 12} L-5 ${eyeY - 7} M17 ${eyeY - 12} L5 ${eyeY - 7}`} stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />}
      {mood === "sad" && <path d={`M-17 ${eyeY - 8} L-6 ${eyeY - 12} M17 ${eyeY - 8} L6 ${eyeY - 12}`} stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />}
      {mood === "thinking" && <path d={`M4 ${eyeY - 12} Q12 ${eyeY - 16} 18 ${eyeY - 10}`} stroke="#1E293B" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {mouth}
      <ellipse cx="-17" cy="6" rx="5" ry="3" fill="#FB7185" opacity=".45" />
      <ellipse cx="17" cy="6" rx="5" ry="3" fill="#FB7185" opacity=".45" />
      <path d="M-2 2 Q0 4 2 2" stroke={skin === "#F5C6A5" ? "#C2410C" : "#7C2D12"} strokeWidth="1.5" fill="none" opacity=".5" />
    </g>
  );
}

/** A kid character: big head, small body (about 120 units tall, feet at y = 60). */
function Kid({ skin, hair, shirt, pants, mood, hairStyle }: { skin: string; hair: string; shirt: string; pants: string; mood: Mood; hairStyle: "bun" | "short" | "long" | "spiky" }) {
  return (
    <g>
      <ellipse cx="0" cy="60" rx="24" ry="5" fill="#000" opacity=".15" />
      <rect x="-14" y="34" width="11" height="24" rx="5" fill={pants} />
      <rect x="3" y="34" width="11" height="24" rx="5" fill={pants} />
      <ellipse cx="-9" cy="58" rx="9" ry="5" fill="#334155" />
      <ellipse cx="9" cy="58" rx="9" ry="5" fill="#334155" />
      <path d="M-20 40 Q-22 10 0 8 Q22 10 20 40Z" fill={shirt} />
      <path d="M-20 14 Q-32 26 -26 40" stroke={shirt} strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M20 14 Q32 26 26 40" stroke={shirt} strokeWidth="9" strokeLinecap="round" fill="none" />
      <circle cx="-26" cy="41" r="5" fill={skin} />
      <circle cx="26" cy="41" r="5" fill={skin} />
      <g transform="translate(0, -24)">
        {hairStyle === "long" && <path d="M-34 -4 Q-38 34 -22 36 H22 Q38 34 34 -4Z" fill={hair} />}
        <circle cx="0" cy="0" r="32" fill={skin} />
        {hairStyle === "bun" && (
          <>
            <circle cx="0" cy="-36" r="12" fill={hair} />
            <path d="M-32 -2 Q-30 -34 0 -34 Q30 -34 32 -2 Q20 -18 0 -16 Q-18 -18 -32 -2Z" fill={hair} />
          </>
        )}
        {hairStyle === "short" && <path d="M-32 -2 Q-34 -36 0 -34 Q34 -36 32 -2 Q28 -18 10 -20 Q-4 -12 -14 -22 Q-26 -16 -32 -2Z" fill={hair} />}
        {hairStyle === "long" && <path d="M-33 0 Q-32 -36 0 -34 Q32 -36 33 0 Q24 -20 0 -22 Q-24 -20 -33 0Z" fill={hair} />}
        {hairStyle === "spiky" && <path d="M-32 -2 L-30 -26 L-20 -22 L-14 -40 L-4 -26 L6 -42 L12 -26 L24 -36 L24 -20 L34 -18 L32 -2 Q20 -16 0 -16 Q-20 -16 -32 -2Z" fill={hair} />}
        <Face mood={mood} skin={skin} />
      </g>
    </g>
  );
}

export function CharacterArt({ kind, mood }: { kind: CharacterKey; mood: Mood }) {
  switch (kind) {
    case "mira":
      return <Kid skin="#F5C6A5" hair="#7C2D12" shirt="#F97316" pants="#1D4ED8" mood={mood} hairStyle="bun" />;
    case "arjun":
      return <Kid skin="#C68B59" hair="#1C1917" shirt="#16A34A" pants="#334155" mood={mood} hairStyle="short" />;
    case "zoya":
      return <Kid skin="#8D5524" hair="#1C1917" shirt="#A855F7" pants="#0F766E" mood={mood} hairStyle="long" />;
    case "kabir":
      return <Kid skin="#E0AC69" hair="#451A03" shirt="#0EA5E9" pants="#78350F" mood={mood} hairStyle="spiky" />;
    case "robo":
      return (
        <g>
          <ellipse cx="0" cy="60" rx="26" ry="5" fill="#000" opacity=".15" />
          <rect x="-16" y="40" width="12" height="18" rx="3" fill="#64748B" />
          <rect x="4" y="40" width="12" height="18" rx="3" fill="#64748B" />
          <rect x="-24" y="4" width="48" height="40" rx="10" fill="#94A3B8" stroke="#475569" strokeWidth="3" />
          <circle cx="0" cy="24" r="8" fill="#22D3EE" />
          <rect x="-34" y="10" width="10" height="26" rx="5" fill="#64748B" />
          <rect x="24" y="10" width="10" height="26" rx="5" fill="#64748B" />
          <g transform="translate(0,-26)">
            <line x1="0" y1="-26" x2="0" y2="-40" stroke="#475569" strokeWidth="3" />
            <circle cx="0" cy="-42" r="5" fill="#F43F5E" />
            <rect x="-30" y="-26" width="60" height="50" rx="14" fill="#CBD5E1" stroke="#475569" strokeWidth="3" />
            <rect x="-22" y="-16" width="44" height="30" rx="8" fill="#0F172A" />
            <g transform="translate(0,2) scale(0.7)">
              <ellipse cx="-11" cy="-6" rx="5" ry={mood === "surprised" ? 8 : 6} fill="#22D3EE" />
              <ellipse cx="11" cy="-6" rx="5" ry={mood === "surprised" ? 8 : 6} fill="#22D3EE" />
              <path d={mood === "happy" ? "M-9 8 Q0 16 9 8" : mood === "sad" ? "M-8 14 Q0 6 8 14" : "M-8 11 H8"} stroke="#22D3EE" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          </g>
        </g>
      );
    case "owl":
      return (
        <g>
          <ellipse cx="0" cy="60" rx="26" ry="5" fill="#000" opacity=".15" />
          <ellipse cx="0" cy="14" rx="38" ry="46" fill="#92400E" />
          <ellipse cx="0" cy="26" rx="26" ry="30" fill="#FDE68A" />
          <path d="M-34 -24 L-28 -46 L-14 -30Z M34 -24 L28 -46 L14 -30Z" fill="#92400E" />
          <circle cx="-14" cy="-8" r="14" fill="#fff" stroke="#78350F" strokeWidth="3" />
          <circle cx="14" cy="-8" r="14" fill="#fff" stroke="#78350F" strokeWidth="3" />
          <circle cx="-14" cy="-8" r={mood === "surprised" ? 8 : 6} fill="#1E293B" />
          <circle cx="14" cy="-8" r={mood === "surprised" ? 8 : 6} fill="#1E293B" />
          <path d="M-30 -8 H-2 M2 -8 H30" stroke="#334155" strokeWidth="2" />
          <path d="M-5 4 L0 14 L5 4Z" fill="#F59E0B" />
          {mood === "happy" && <path d="M-6 20 Q0 26 6 20" stroke="#78350F" strokeWidth="2" fill="none" />}
          <path d="M-14 58 v-4 M-8 58 v-4 M8 58 v-4 M14 58 v-4" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <rect x="-24" y="-60" width="48" height="8" rx="2" fill="#1E293B" />
          <rect x="-14" y="-74" width="28" height="16" fill="#1E293B" />
        </g>
      );
    case "cat":
      return (
        <g>
          <ellipse cx="0" cy="60" rx="26" ry="5" fill="#000" opacity=".15" />
          <path d="M26 46 Q60 40 50 6" stroke="#F97316" strokeWidth="9" fill="none" strokeLinecap="round" />
          <ellipse cx="0" cy="36" rx="28" ry="24" fill="#F97316" />
          <ellipse cx="0" cy="42" rx="16" ry="14" fill="#FFEDD5" />
          <g transform="translate(0,-10)">
            <path d="M-30 -10 L-26 -40 L-6 -26Z M30 -10 L26 -40 L6 -26Z" fill="#F97316" />
            <path d="M-24 -16 L-24 -32 L-12 -24Z M24 -16 L24 -32 L12 -24Z" fill="#FDA4AF" />
            <ellipse cx="0" cy="0" rx="32" ry="28" fill="#F97316" />
            <path d="M-6 -26 L0 -14 L6 -26" stroke="#C2410C" strokeWidth="3" fill="none" />
            <Face mood={mood} eyeY={-4} skin="#F97316" />
            <path d="M-30 6 H-16 M-30 12 L-16 9 M30 6 H16 M30 12 L16 9" stroke="#7C2D12" strokeWidth="1.5" />
          </g>
        </g>
      );
    case "dino":
      return (
        <g>
          <ellipse cx="0" cy="60" rx="34" ry="6" fill="#000" opacity=".15" />
          <path d="M-24 40 Q-60 40 -70 20 Q-46 30 -24 24Z" fill="#22C55E" />
          <ellipse cx="0" cy="30" rx="30" ry="28" fill="#22C55E" />
          <ellipse cx="4" cy="36" rx="18" ry="18" fill="#BBF7D0" />
          <rect x="-18" y="46" width="12" height="14" rx="4" fill="#16A34A" />
          <rect x="8" y="46" width="12" height="14" rx="4" fill="#16A34A" />
          <path d="M-20 4 L-14 -6 L-8 4 L-2 -6 L4 4" fill="#FACC15" />
          <g transform="translate(14,-18)">
            <ellipse cx="0" cy="0" rx="30" ry="24" fill="#22C55E" />
            <Face mood={mood} eyeY={-6} skin="#22C55E" />
          </g>
        </g>
      );
  }
}

export const PROPS = ["ball", "book", "rocket", "star", "gift", "flask", "laptop", "trophy"] as const;
export type PropKey = (typeof PROPS)[number];

export function PropArt({ kind }: { kind: PropKey }) {
  switch (kind) {
    case "ball":
      return (
        <g>
          <circle r="18" fill="#F43F5E" />
          <path d="M-18 0 H18 M0 -18 Q10 0 0 18" stroke="#fff" strokeWidth="3" fill="none" />
        </g>
      );
    case "book":
      return (
        <g>
          <rect x="-22" y="-16" width="44" height="32" rx="3" fill="#2563EB" />
          <rect x="-18" y="-12" width="36" height="24" fill="#fff" />
          <path d="M0 -12 V12" stroke="#2563EB" strokeWidth="2" />
        </g>
      );
    case "rocket":
      return (
        <g transform="rotate(30)">
          <path d="M0 -34 Q16 -16 12 16 H-12 Q-16 -16 0 -34Z" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
          <circle cy="-8" r="6" fill="#38BDF8" />
          <path d="M-12 8 L-22 22 L-12 18Z M12 8 L22 22 L12 18Z" fill="#EF4444" />
          <path d="M-8 16 Q0 36 8 16Z" fill="#F97316" />
        </g>
      );
    case "star":
      return <path d="M0 -22 L6 -7 L22 -7 L9 3 L14 19 L0 9 L-14 19 L-9 3 L-22 -7 L-6 -7Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />;
    case "gift":
      return (
        <g>
          <rect x="-20" y="-12" width="40" height="30" rx="3" fill="#A855F7" />
          <rect x="-23" y="-20" width="46" height="10" rx="3" fill="#C084FC" />
          <path d="M0 -20 V18" stroke="#FACC15" strokeWidth="6" />
          <path d="M0 -20 Q-14 -34 -10 -20 M0 -20 Q14 -34 10 -20" stroke="#FACC15" strokeWidth="4" fill="none" />
        </g>
      );
    case "flask":
      return (
        <g>
          <path d="M-6 -24 V-8 L-20 18 Q-22 22 -16 22 H16 Q22 22 20 18 L6 -8 V-24Z" fill="#E0F2FE" stroke="#334155" strokeWidth="2" />
          <path d="M-15 10 H15 L19 18 Q20 21 16 21 H-16 Q-20 21 -19 18Z" fill="#22C55E" />
          <circle cx="4" cy="-30" r="3" fill="#22C55E" />
        </g>
      );
    case "laptop":
      return (
        <g>
          <rect x="-24" y="-18" width="48" height="30" rx="3" fill="#334155" />
          <rect x="-20" y="-14" width="40" height="22" fill="#38BDF8" />
          <path d="M-30 12 H30 L26 18 H-26Z" fill="#64748B" />
        </g>
      );
    case "trophy":
      return (
        <g>
          <path d="M-16 -22 H16 V-6 Q16 10 0 12 Q-16 10 -16 -6Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          <path d="M-16 -16 Q-28 -16 -24 -4 Q-20 4 -14 2 M16 -16 Q28 -16 24 -4 Q20 4 14 2" stroke="#CA8A04" strokeWidth="3" fill="none" />
          <rect x="-4" y="12" width="8" height="8" fill="#CA8A04" />
          <rect x="-14" y="20" width="28" height="6" rx="2" fill="#92400E" />
        </g>
      );
  }
}
