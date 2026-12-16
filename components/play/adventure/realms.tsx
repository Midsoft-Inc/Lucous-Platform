"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { Check, Coins, Heart, Lock, PawPrint, Settings2, Shield, Shirt, ShoppingBag, Sparkles, Star, Swords, X } from "lucide-react";
import { questionStream, type Question } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { confettiBurst, PlayFrame, PrefsPicker, QuestionCard, sfx, usePlayPrefs, usePlaySave, useReward, type PlayPrefs } from "../kit";
import type { PlayProps } from "../router";
import { ArenaBg, CreatureArt, DEFAULT_LOOK, ELEMENT_COLOR, HAIRS, HeroArt, ROBES, SKINS, type HeroLook, type Species } from "./realms-art";
import { BATTLES_PER_ZONE, effectiveness, enemyAttack, enemyLevel, enemyMaxHp, HATS, heroMaxHp, petAttack, SPECIES, SPELLS, wandBonus, WANDS, xpToNext, ZONES, type Pet, type RealmSave, type Spell } from "./realms-data";

type Screen = "map" | "battle" | "shop" | "pets" | "look";

const newSave = (name: string, look: HeroLook, starter: Species): RealmSave => ({
  v: 1,
  name,
  look,
  level: 1,
  xp: 0,
  coins: 50,
  owned: { hats: ["wizard", "none"], wands: ["oak"] },
  pets: [{ species: starter, level: 1, xp: 0 }],
  activePet: 0,
  progress: {},
  wins: 0,
});

export function Realms({ item, grade }: PlayProps) {
  const { data, loaded, save } = usePlaySave<RealmSave>(item.key);
  const [game, setGame] = useState<RealmSave | null>(null);
  const [screen, setScreen] = useState<Screen>("map");
  const [battle, setBattle] = useState<{ zone: number; index: number; n: number } | null>(null);
  const [prefs, setPrefs] = usePlayPrefs(grade);
  const [showPrefs, setShowPrefs] = useState(false);

  useEffect(() => {
    if (loaded && data?.v === 1) setGame(data);
  }, [loaded, data]);

  const update = useCallback(
    (fn: (g: RealmSave) => RealmSave, immediate = false) => {
      setGame((g) => {
        if (!g) return g;
        const next = fn(g);
        save(next, immediate);
        return next;
      });
    },
    [save],
  );

  if (!loaded) return <PlayFrame item={item}>{null}</PlayFrame>;
  if (!game)
    return (
      <PlayFrame item={item}>
        <CreateHero
          onDone={(g) => {
            setGame(g);
            save(g, true);
            setShowPrefs(true);
          }}
        />
      </PlayFrame>
    );

  return (
    <PlayFrame
      item={item}
      actions={
        <button type="button" onClick={() => setShowPrefs(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/20">
          <Settings2 className="size-4" /> <span className="hidden sm:inline">Questions</span>
        </button>
      }
    >
      {screen === "battle" && battle ? (
        <Battle
          key={battle.n}
          game={game}
          zone={battle.zone}
          index={battle.index}
          prefs={prefs}
          itemKey={item.key}
          onFinish={(fn) => {
            if (fn) update(fn, true);
          }}
          onExit={() => {
            setScreen("map");
            setBattle(null);
          }}
        />
      ) : (
        <div className="relative flex flex-1 flex-col">
          <Hud game={game} onScreen={setScreen} screen={screen} />
          {screen === "map" && (
            <WorldMap
              game={game}
              onBattle={(zone, index) => {
                sfx("whoosh");
                setBattle({ zone, index, n: Date.now() });
                setScreen("battle");
              }}
            />
          )}
          {screen === "shop" && <Shop game={game} update={update} />}
          {screen === "pets" && <Pets game={game} update={update} />}
          {screen === "look" && <Wardrobe game={game} update={update} />}
        </div>
      )}

      <AnimatePresence>
        {showPrefs && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-md rounded-3xl bg-[#151B33] p-6 text-white shadow-2xl ring-1 ring-white/10" role="dialog" aria-modal="true" aria-label="Question settings">
              <h2 className="text-xl font-bold">Your spell questions</h2>
              <p className="mt-1 text-sm text-white/60">Every spell is powered by a question. Pick your class and subjects.</p>
              <div className="mt-5">
                <PrefsPicker prefs={prefs} onChange={setPrefs} dark grade={grade} />
              </div>
              <button type="button" onClick={() => setShowPrefs(false)} className="mt-6 h-12 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-blue-500 font-bold shadow-lg">
                Let&apos;s go!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PlayFrame>
  );
}

// ── Hero creation ─────────────────────────────────────────────────────
function CreateHero({ onDone }: { onDone: (g: RealmSave) => void }) {
  const [name, setName] = useState("");
  const [look, setLook] = useState<HeroLook>(DEFAULT_LOOK);
  const [starter, setStarter] = useState<Species>("sproutling");
  const swatch = (colors: string[], key: keyof HeroLook) => (
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <button key={c} type="button" onClick={() => setLook({ ...look, [key]: c })} className={cn("size-9 rounded-full ring-2 ring-offset-2 ring-offset-[#0B1020] transition", look[key] === c ? "scale-110 ring-white" : "ring-transparent")} style={{ background: c }} aria-label={c} />
      ))}
    </div>
  );
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#312E81_0%,#0B1020_65%)] p-4">
      <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-2">
        <div className="relative flex items-center justify-center">
          <div className="absolute size-72 rounded-full bg-violet-500/30 blur-3xl" />
          <motion.svg viewBox="-110 -130 220 220" className="relative w-full max-w-sm" animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} aria-label="Your hero">
            <HeroArt look={look} pose="win" />
            <g transform="translate(-70 40) scale(0.5)">
              <CreatureArt species={starter} />
            </g>
          </motion.svg>
        </div>
        <div className="rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Lucous Realms</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Create your hero</h2>
          <label className="mt-5 block text-sm font-semibold">
            Hero name
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 18))} placeholder="e.g. Star Wizard" className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-white outline-none placeholder:text-white/40 focus:border-violet-400" />
          </label>
          <div className="mt-4 space-y-3 text-sm font-semibold">
            <div>
              <p className="mb-1.5">Skin</p>
              {swatch(SKINS, "skin")}
            </div>
            <div>
              <p className="mb-1.5">Hair</p>
              {swatch(HAIRS, "hair")}
            </div>
            <div>
              <p className="mb-1.5">Robe</p>
              {swatch(ROBES, "robe")}
            </div>
            <div>
              <p className="mb-1.5">Cape</p>
              {swatch(["#F59E0B", "#E11D48", "#22C55E", "#0EA5E9", "#F8FAFC", "#1E293B"], "cape")}
            </div>
          </div>
          <p className="mb-2 mt-5 text-sm font-semibold">Choose your first pet</p>
          <div className="grid grid-cols-3 gap-2">
            {(["sproutling", "emberfox", "bubblepup"] as Species[]).map((s) => (
              <button key={s} type="button" onClick={() => setStarter(s)} className={cn("rounded-2xl p-2 ring-2 transition", starter === s ? "bg-white/15 ring-amber-300" : "bg-white/5 ring-transparent hover:bg-white/10")}>
                <svg viewBox="-60 -70 120 120" className="w-full" aria-hidden>
                  <CreatureArt species={s} />
                </svg>
                <span className="block text-xs font-bold">{SPECIES[s].name}</span>
                <span className="text-[10px] font-semibold capitalize" style={{ color: ELEMENT_COLOR[SPECIES[s].element] }}>
                  {SPECIES[s].element}
                </span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => { sfx("level"); onDone(newSave(name.trim() || "Hero", look, starter)); }} className="mt-6 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-base font-bold text-slate-900 shadow-lg shadow-orange-500/30 transition hover:brightness-105 active:scale-[0.98]">
            Begin the adventure
          </button>
        </div>
      </div>
    </div>
  );
}

// ── HUD ───────────────────────────────────────────────────────────────
function Hud({ game, screen, onScreen }: { game: RealmSave; screen: Screen; onScreen: (s: Screen) => void }) {
  const need = xpToNext(game.level);
  const tabs: { key: Screen; label: string; icon: typeof Swords }[] = [
    { key: "map", label: "World", icon: Swords },
    { key: "pets", label: "Pets", icon: PawPrint },
    { key: "shop", label: "Shop", icon: ShoppingBag },
    { key: "look", label: "Wardrobe", icon: Shirt },
  ];
  return (
    <div className="relative z-10 flex flex-wrap items-center gap-3 px-3 py-3 sm:px-5">
      <div className="flex items-center gap-3 rounded-2xl bg-white/[0.07] py-1.5 pl-1.5 pr-4 ring-1 ring-white/10">
        <svg viewBox="-50 -70 100 70" className="size-12 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600" aria-hidden>
          <g transform="translate(0 10) scale(0.8)">
            <HeroArt look={game.look} />
          </g>
        </svg>
        <div>
          <p className="text-sm font-bold leading-tight">{game.name}</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="rounded-md bg-amber-400 px-1.5 text-[11px] font-black text-slate-900">Lv {game.level}</span>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/15" title={`${game.xp}/${need} XP`}>
              <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400" style={{ width: `${(game.xp / need) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-white/[0.07] px-3 py-2 text-sm font-bold ring-1 ring-white/10">
        <Coins className="size-4 text-amber-300" /> {game.coins}
      </span>
      <nav className="ml-auto flex gap-1 rounded-2xl bg-white/[0.07] p-1 ring-1 ring-white/10" aria-label="Realms">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => { sfx("click"); onScreen(t.key); }} aria-current={screen === t.key ? "page" : undefined} className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition", screen === t.key ? "bg-white text-slate-900" : "text-white/80 hover:bg-white/10")}>
            <t.icon className="size-4" /> <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

// ── World map ─────────────────────────────────────────────────────────
const ISLAND_POS: [number, number][] = [
  [190, 470],
  [420, 330],
  [190, 210],
  [640, 470],
  [830, 300],
  [620, 140],
];

function IslandArt({ zone, locked }: { zone: number; locked: boolean }) {
  const z = ZONES[zone];
  const top = { meadow: "#4ADE80", caves: "#A78BFA", coast: "#FDE68A", volcano: "#78716C", peaks: "#E2E8F0", tower: "#6D28D9" }[z.key];
  const deco = (() => {
    switch (z.key) {
      case "meadow":
        return (
          <g>
            <circle cx="-30" cy="-20" r="16" fill="#16A34A" />
            <rect x="-32" y="-8" width="5" height="12" fill="#92400E" />
            <circle cx="22" cy="-14" r="12" fill="#15803D" />
            <path d="M0 -6 L10 -24 L20 -6Z" fill="#DC2626" />
            <rect x="2" y="-6" width="16" height="10" fill="#FEF3C7" />
          </g>
        );
      case "caves":
        return (
          <g>
            <path d="M-30 0 L-18 -40 L-6 0Z" fill="#67E8F9" />
            <path d="M0 0 L12 -30 L24 0Z" fill="#C4B5FD" />
            <path d="M-40 6 Q0 -30 40 6Z" fill="#4C1D95" />
            <path d="M-10 6 Q0 -8 10 6Z" fill="#1E1B4B" />
          </g>
        );
      case "coast":
        return (
          <g>
            <path d="M20 4 Q16 -20 26 -40" stroke="#92400E" strokeWidth="5" fill="none" />
            <path d="M26 -40 q-20 -2 -28 10 M26 -40 q18 -12 30 2 M26 -40 q-6 -18 -24 -18" stroke="#16A34A" strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="-20" cy="2" rx="26" ry="8" fill="#38BDF8" />
          </g>
        );
      case "volcano":
        return (
          <g>
            <path d="M-38 6 L-12 -46 H12 L38 6Z" fill="#44403C" />
            <path d="M-12 -46 H12 L6 -36 Q0 -40 -6 -36Z" fill="#F97316" />
            <path d="M0 -46 Q-6 -70 8 -84" stroke="#9CA3AF" strokeWidth="6" fill="none" opacity=".6" strokeLinecap="round" />
          </g>
        );
      case "peaks":
        return (
          <g>
            <path d="M-44 6 L-16 -48 L8 6Z" fill="#94A3B8" />
            <path d="M-16 -48 L-6 -30 L-26 -30Z" fill="#fff" />
            <path d="M-4 6 L20 -34 L44 6Z" fill="#64748B" />
            <path d="M20 -34 L28 -20 L12 -20Z" fill="#fff" />
            <path d="M30 -70 L22 -56 L30 -56 L22 -42" stroke="#FACC15" strokeWidth="3" fill="none" />
          </g>
        );
      case "tower":
        return (
          <g>
            <rect x="-14" y="-62" width="28" height="68" fill="#312E81" />
            <path d="M-20 -62 L0 -88 L20 -62Z" fill="#7E22CE" />
            <rect x="-5" y="-48" width="10" height="14" rx="5" fill="#F0ABFC" />
          </g>
        );
    }
  })();
  return (
    <g style={{ filter: locked ? "grayscale(1) brightness(0.6)" : undefined }}>
      <ellipse cx="0" cy="56" rx="70" ry="14" fill="#000" opacity=".25" />
      <path d="M-74 0 L-50 40 Q0 70 50 40 L74 0Z" fill="#92400E" />
      <path d="M-50 40 Q0 70 50 40 L30 56 Q0 74 -30 56Z" fill="#78350F" />
      <ellipse cx="0" cy="0" rx="76" ry="30" fill={top} stroke="#1E293B" strokeOpacity=".2" strokeWidth="3" />
      <ellipse cx="-10" cy="-6" rx="50" ry="16" fill="#fff" opacity=".12" />
      {deco}
    </g>
  );
}

function WorldMap({ game, onBattle }: { game: RealmSave; onBattle: (zone: number, index: number) => void }) {
  const unlockedUpTo = ZONES.findIndex((z) => (game.progress[z.key] ?? 0) < BATTLES_PER_ZONE);
  const current = unlockedUpTo === -1 ? ZONES.length - 1 : unlockedUpTo;
  const [open, setOpen] = useState<number | null>(null);
  const allDone = unlockedUpTo === -1;

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2 pb-4">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-1/4 size-96 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 size-96 rounded-full bg-violet-600/20 blur-3xl" />
      </div>
      <svg viewBox="0 0 1000 640" className="relative h-auto max-h-[calc(100dvh-8.5rem)] w-full max-w-6xl" role="img" aria-label="World map">
        {Array.from({ length: 40 }).map((_, i) => (
          <circle key={i} cx={(i * 131) % 1000} cy={(i * 79) % 600} r={(i % 3) * 0.7 + 0.6} fill="#fff" opacity={0.15 + (i % 4) / 10} />
        ))}
        <path d={`M${ISLAND_POS.map(([x, y]) => `${x} ${y}`).join(" L")}`} stroke="#fff" strokeOpacity=".25" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" fill="none" />
        {ZONES.map((z, i) => {
          const [x, y] = ISLAND_POS[i];
          const locked = i > current;
          const won = game.progress[z.key] ?? 0;
          return (
            <g key={z.key} transform={`translate(${x} ${y})`} className={locked ? "cursor-not-allowed" : "cursor-pointer"} onClick={() => !locked && (sfx("click"), setOpen(i))} role="button" aria-label={`${z.name}${locked ? " (locked)" : ""}`}>
              <motion.g animate={{ y: [0, -6, 0] }} transition={{ duration: 4 + i * 0.4, repeat: Infinity, ease: "easeInOut" }} whileHover={locked ? undefined : { scale: 1.06 }}>
                <IslandArt zone={i} locked={locked} />
                {locked && (
                  <g transform="translate(0 -30)">
                    <circle r="18" fill="#0F172A" />
                    <rect x="-8" y="-4" width="16" height="12" rx="2" fill="#94A3B8" />
                    <path d="M-5 -4 v-4 a5 5 0 0 1 10 0 v4" stroke="#94A3B8" strokeWidth="3" fill="none" />
                  </g>
                )}
              </motion.g>
              <g transform="translate(0 92)">
                <rect x="-70" y="-16" width="140" height="30" rx="15" fill="#0F172A" opacity=".85" />
                <text y="4" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">
                  {z.name}
                </text>
              </g>
              {!locked && (
                <g transform="translate(-36 122)">
                  {Array.from({ length: BATTLES_PER_ZONE }).map((_, b) => (
                    <path key={b} transform={`translate(${b * 24} 0)`} d="M0 -9 L3 -3 L9 -3 L4 1 L6 8 L0 4 L-6 8 L-4 1 L-9 -3 L-3 -3Z" fill={b < won ? "#FACC15" : "#334155"} />
                  ))}
                </g>
              )}
              {i === current && !allDone && (
                <motion.g animate={{ y: [-70, -80, -70] }} transition={{ duration: 1.2, repeat: Infinity }}>
                  <g transform="translate(40 0) scale(0.42)">
                    <HeroArt look={game.look} />
                  </g>
                </motion.g>
              )}
            </g>
          );
        })}
      </svg>
      {allDone && <p className="absolute bottom-6 rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900 shadow-lg">You saved every realm! Replay any battle to keep levelling up.</p>}

      <AnimatePresence>
        {open !== null && (
          <motion.div className="absolute inset-0 z-20 flex items-end justify-center bg-black/50 p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)}>
            <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#151B33] shadow-2xl ring-1 ring-white/10" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={ZONES[open].name}>
              <div className="relative h-36 overflow-hidden">
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
                  <ArenaBg arena={ZONES[open].key} />
                </svg>
                <div className="absolute inset-0 bg-gradient-to-t from-[#151B33] to-transparent" />
                <button type="button" onClick={() => setOpen(null)} className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-black/40" aria-label="Close">
                  <X className="size-4" />
                </button>
                <div className="absolute bottom-3 left-5">
                  <h3 className="text-2xl font-bold">{ZONES[open].name}</h3>
                  <p className="text-sm text-white/70">{ZONES[open].tagline}</p>
                </div>
              </div>
              <ul className="space-y-2 p-4">
                {Array.from({ length: BATTLES_PER_ZONE }).map((_, b) => {
                  const won = (game.progress[ZONES[open].key] ?? 0) > b;
                  const available = b <= (game.progress[ZONES[open].key] ?? 0);
                  const boss = b === BATTLES_PER_ZONE - 1;
                  const species = boss ? ZONES[open].boss.species : ZONES[open].pool[b % ZONES[open].pool.length];
                  return (
                    <li key={b}>
                      <button type="button" disabled={!available} onClick={() => onBattle(open, b)} className={cn("flex w-full items-center gap-3 rounded-2xl p-2.5 text-left ring-1 transition", available ? "bg-white/[0.06] ring-white/10 hover:bg-white/[0.12]" : "opacity-40 ring-transparent", boss && available && "bg-gradient-to-r from-rose-500/20 to-transparent ring-rose-400/40")}>
                        <svg viewBox="-60 -75 120 125" className="size-14 shrink-0 rounded-xl bg-white/5" aria-hidden>
                          <CreatureArt species={species} boss={boss} />
                        </svg>
                        <span className="flex-1">
                          <span className="block font-bold">{boss ? ZONES[open].boss.name : `Wild ${SPECIES[species].name}`}</span>
                          <span className="text-xs text-white/60">
                            Level {enemyLevel(open, b)} · <span className="capitalize" style={{ color: ELEMENT_COLOR[SPECIES[species].element] }}>{SPECIES[species].element}</span>
                            {boss && " · Boss"}
                          </span>
                        </span>
                        {won ? <Check className="size-5 text-emerald-400" /> : available ? <Swords className="size-5 text-amber-300" /> : <Lock className="size-4" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Battle ────────────────────────────────────────────────────────────
type Fx = { id: number; text: string; x: number; y: number; color: string; big?: boolean };
type Phase = "intro" | "choose" | "question" | "anim" | "won" | "lost";

function Battle({ game, zone, index, prefs, itemKey, onFinish, onExit }: { game: RealmSave; zone: number; index: number; prefs: PlayPrefs; itemKey: string; onFinish: (fn: ((g: RealmSave) => RealmSave) | null) => void; onExit: () => void }) {
  const Z = ZONES[zone];
  const boss = index === BATTLES_PER_ZONE - 1;
  const species: Species = boss ? Z.boss.species : Z.pool[index % Z.pool.length];
  const level = enemyLevel(zone, index);
  const enemyName = boss ? Z.boss.name : `Wild ${SPECIES[species].name}`;
  const eMax = enemyMaxHp(level, boss);
  const hMax = heroMaxHp(game);
  const pet: Pet | null = game.pets[game.activePet] ?? null;
  const nextQ = useMemo(() => questionStream(prefs.band, prefs.subjects), [prefs.band, prefs.subjects]);
  const { reward, last } = useReward(itemKey);

  const [phase, setPhase] = useState<Phase>("intro");
  const [heroHp, setHeroHp] = useState(hMax);
  const [enemyHp, setEnemyHp] = useState(eMax);
  const [spell, setSpell] = useState<Spell | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [projectile, setProjectile] = useState<{ id: number; color: string; from: "hero" | "enemy" | "pet" } | null>(null);
  const [heroPose, setHeroPose] = useState<"idle" | "cast" | "hurt" | "win">("idle");
  const [enemyMood, setEnemyMood] = useState<"idle" | "hurt" | "angry">("idle");
  const [shield, setShield] = useState(false);
  const [streak, setStreak] = useState(0);
  const [turn, setTurn] = useState(0);
  const [stats, setStats] = useState({ asked: 0, correct: 0 });
  const [log, setLog] = useState("");
  const [befriend, setBefriend] = useState<"ask" | "yes" | "no" | null>(null);
  const [gains, setGains] = useState<{ xp: number; coins: number; levelUp: boolean } | null>(null);
  const heroCtl = useAnimationControls();
  const enemyCtl = useAnimationControls();
  const petCtl = useAnimationControls();
  const arena = useRef<HTMLDivElement>(null);
  const finished = useRef(false);

  const spells = SPELLS.filter((s) => s.unlock <= game.level);

  useEffect(() => {
    sfx("whoosh");
    setLog(`${enemyName} appears!`);
    heroCtl.set({ x: -220 });
    enemyCtl.set({ x: 220 });
    void heroCtl.start({ x: 0, transition: { type: "spring", stiffness: 120, damping: 14 } });
    void enemyCtl.start({ x: 0, transition: { type: "spring", stiffness: 120, damping: 14, delay: 0.15 } });
    const t = setTimeout(() => setPhase("choose"), 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enemyName]);

  const pop = (text: string, side: "hero" | "enemy", color: string, big = false) => {
    const id = Math.random();
    setFx((f) => [...f, { id, text, x: side === "enemy" ? 74 + Math.random() * 6 : 22 + Math.random() * 6, y: side === "enemy" ? 34 : 44, color, big }]);
    setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1200);
  };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const shake = () => arena.current?.animate([{ transform: "translate(0,0)" }, { transform: "translate(-8px,4px)" }, { transform: "translate(8px,-4px)" }, { transform: "translate(-4px,2px)" }, { transform: "translate(0,0)" }], { duration: 320 });

  const finish = useCallback(
    async (won: boolean, asked: number, correct: number) => {
      if (finished.current) return;
      finished.current = true;
      void reward(correct, Math.max(1, asked));
      if (!won) {
        sfx("lose");
        setPhase("lost");
        onFinish(null);
        return;
      }
      sfx("level");
      confettiBurst(0.35);
      setHeroPose("win");
      const xp = 20 + level * 6 + (boss ? 40 : 0);
      const coins = 10 + level * 3 + (boss ? 50 : 0);
      onFinish((g) => {
        let lv = g.level;
        let x = g.xp + xp;
        while (x >= xpToNext(lv)) {
          x -= xpToNext(lv);
          lv++;
        }
        const pets = g.pets.map((p, i) => {
          if (i !== g.activePet) return p;
          let pl = p.level;
          let px = p.xp + Math.round(xp * 0.8);
          while (px >= xpToNext(pl)) {
            px -= xpToNext(pl);
            pl++;
          }
          return { ...p, level: pl, xp: px };
        });
        const done = g.progress[Z.key] ?? 0;
        return { ...g, level: lv, xp: x, coins: g.coins + coins, pets, wins: g.wins + 1, progress: { ...g.progress, [Z.key]: Math.max(done, index + 1) } };
      });
      setGains({ xp, coins, levelUp: game.xp + xp >= xpToNext(game.level) });
      setPhase("won");
      if (!boss && !game.pets.some((p) => p.species === species) && game.pets.length < 12) setBefriend("ask");
    },
    [reward, onFinish, level, boss, Z.key, index, game.xp, game.level, game.pets, species],
  );

  const enemyTurn = async (hp: number, shielded: boolean) => {
    setLog(`${enemyName} attacks!`);
    setEnemyMood("angry");
    await wait(350);
    await enemyCtl.start({ x: [-0, -120, 0], transition: { duration: 0.45 } });
    sfx("hit");
    shake();
    const base = enemyAttack(level, boss) * (0.85 + Math.random() * 0.3);
    const dmg = Math.round(shielded ? base * 0.3 : base);
    setHeroPose("hurt");
    pop(shielded ? `-${dmg} (shield)` : `-${dmg}`, "hero", "#F87171");
    const next = Math.max(0, hp - dmg);
    setHeroHp(next);
    setShield(false);
    await wait(500);
    setHeroPose("idle");
    setEnemyMood("idle");
    return next;
  };

  const choose = (s: Spell) => {
    sfx("click");
    setSpell(s);
    setQuestion(nextQ());
    setPhase("question");
  };

  const answered = async (correct: boolean) => {
    if (!spell) return;
    const asked = stats.asked + 1;
    const right = stats.correct + (correct ? 1 : 0);
    setStats({ asked, correct: right });
    setQuestion(null);
    setPhase("anim");
    let eHp = enemyHp;
    let hHp = heroHp;
    let shielded = shield;
    const nextStreak = correct ? streak + 1 : 0;
    setStreak(nextStreak);

    if (correct) {
      setHeroPose("cast");
      sfx("magic");
      if (spell.element === "heal") {
        const amount = Math.round((hMax * spell.power) / 100);
        hHp = Math.min(hMax, hHp + amount);
        setHeroHp(hHp);
        pop(`+${amount}`, "hero", "#4ADE80", true);
        setLog(`${spell.name} restores ${amount} health!`);
        await wait(700);
      } else if (spell.element === "shield") {
        shielded = true;
        setShield(true);
        setLog("A star shield surrounds you!");
        await wait(700);
      } else {
        await heroCtl.start({ x: [0, 24, 0], transition: { duration: 0.3 } });
        setProjectile({ id: Math.random(), color: spell.color, from: "hero" });
        await wait(520);
        setProjectile(null);
        const eff = effectiveness(spell.element, SPECIES[species].element);
        const combo = 1 + Math.min(0.5, (nextStreak - 1) * 0.1);
        const dmg = Math.round(spell.power * (1 + game.level * 0.12) * wandBonus(game) * eff * combo * (0.9 + Math.random() * 0.2));
        sfx("hit");
        setEnemyMood("hurt");
        enemyCtl.start({ x: [0, 14, -10, 6, 0], transition: { duration: 0.35 } });
        pop(`-${dmg}`, "enemy", eff > 1 ? "#FACC15" : "#FFFFFF", eff > 1);
        eHp = Math.max(0, eHp - dmg);
        setEnemyHp(eHp);
        setLog(eff > 1 ? "It's super effective!" : eff < 1 ? "It's not very effective…" : nextStreak > 1 ? `${nextStreak}× streak! Extra power!` : `${spell.name} hits!`);
        await wait(600);
        setEnemyMood("idle");
      }
      setHeroPose("idle");
    } else {
      setLog(`Your ${spell.name} fizzled…`);
      pop("Miss!", "enemy", "#94A3B8");
      await wait(700);
    }

    // Pet joins in every second turn.
    const t = turn + 1;
    setTurn(t);
    if (eHp > 0 && pet && t % 2 === 0) {
      setLog(`${SPECIES[pet.species].name} attacks!`);
      await petCtl.start({ x: [0, 40, 0], y: [0, -20, 0], transition: { duration: 0.4 } });
      setProjectile({ id: Math.random(), color: ELEMENT_COLOR[SPECIES[pet.species].element], from: "pet" });
      await wait(450);
      setProjectile(null);
      const dmg = Math.round(petAttack(pet) * effectiveness(SPECIES[pet.species].element, SPECIES[species].element));
      sfx("hit");
      pop(`-${dmg}`, "enemy", "#C4B5FD");
      eHp = Math.max(0, eHp - dmg);
      setEnemyHp(eHp);
      await wait(450);
    }

    if (eHp <= 0) {
      await enemyCtl.start({ opacity: 0, scale: 0.6, y: 30, transition: { duration: 0.6 } });
      return finish(true, asked, right);
    }
    hHp = await enemyTurn(hHp, shielded);
    if (hHp <= 0) return finish(false, asked, right);
    setLog("Your turn! Choose a spell.");
    setPhase("choose");
  };

  const hpBar = (hp: number, max: number, color: string) => (
    <div className="relative h-5 overflow-hidden rounded-full bg-black/50 ring-2 ring-white/20">
      <motion.div className="h-full rounded-full" style={{ background: color }} animate={{ width: `${(hp / max) * 100}%` }} transition={{ duration: 0.5 }} />
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black tabular-nums text-white drop-shadow">
        {hp} / {max}
      </span>
    </div>
  );

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center bg-black p-0 sm:p-3">
      <div ref={arena} className="relative max-w-6xl overflow-hidden sm:rounded-3xl" style={{ aspectRatio: "1000 / 560", width: "min(100%, calc((100dvh - 15rem) * 1.786))" }}>
        <svg viewBox="0 0 1000 560" className="absolute inset-0 size-full" aria-hidden>
          <ArenaBg arena={Z.key} />
        </svg>

        {/* HUD */}
        <div className="absolute inset-x-2 top-2 flex justify-between gap-2 sm:inset-x-4 sm:top-4">
          <div className="w-[42%] max-w-xs">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-bold text-white drop-shadow sm:text-sm">{game.name}</span>
              <span className="rounded bg-amber-400 px-1 text-[10px] font-black text-slate-900">Lv {game.level}</span>
              {shield && <Shield className="size-4 fill-yellow-300 text-yellow-500" />}
            </div>
            <div className="mt-1">{hpBar(heroHp, hMax, "linear-gradient(90deg,#F43F5E,#FB7185)")}</div>
          </div>
          <div className="w-[42%] max-w-xs text-right">
            <div className="flex items-center justify-end gap-2">
              {boss && <span className="rounded bg-rose-600 px-1 text-[10px] font-black text-white">BOSS</span>}
              <span className="rounded bg-amber-400 px-1 text-[10px] font-black text-slate-900">Lv {level}</span>
              <span className="truncate text-xs font-bold text-white drop-shadow sm:text-sm">{enemyName}</span>
            </div>
            <div className="mt-1">{hpBar(enemyHp, eMax, "linear-gradient(90deg,#F97316,#FACC15)")}</div>
          </div>
        </div>

        {/* Fighters */}
        <motion.div className="absolute" style={{ left: "12%", top: "40%", width: "17%" }} animate={heroCtl}>
          <motion.svg viewBox="-80 -110 160 190" className="w-full overflow-visible" animate={{ y: [0, -5, 0] }} transition={{ duration: 2, repeat: Infinity }} aria-label="Your hero">
            {shield && <circle cx="0" cy="-10" r="92" fill="#FDE047" opacity=".18" stroke="#FDE047" strokeWidth="3" />}
            <HeroArt look={game.look} pose={heroPose} />
          </motion.svg>
        </motion.div>
        {pet && (
          <motion.div className="absolute" style={{ left: "3%", top: "63%", width: "10%" }} animate={petCtl}>
            <motion.svg viewBox="-70 -80 140 140" className="w-full overflow-visible" animate={{ y: [0, -4, 0] }} transition={{ duration: 1.6, repeat: Infinity }} aria-label={`Your pet ${SPECIES[pet.species].name}`}>
              <g transform="scale(-1 1)">
                <CreatureArt species={pet.species} />
              </g>
            </motion.svg>
          </motion.div>
        )}
        <motion.div className="absolute" style={{ right: "9%", top: boss ? "26%" : "40%", width: boss ? "27%" : "19%" }} animate={enemyCtl}>
          <motion.svg viewBox="-80 -100 160 160" className="w-full overflow-visible" animate={{ y: [0, -6, 0] }} transition={{ duration: 1.8, repeat: Infinity }} aria-label={enemyName}>
            <CreatureArt species={species} mood={enemyMood} boss={boss} />
          </motion.svg>
        </motion.div>

        {/* Projectile */}
        <AnimatePresence>
          {projectile && (
            <motion.div
              key={projectile.id}
              className="pointer-events-none absolute size-[6%] rounded-full"
              style={{ background: `radial-gradient(circle, #fff 0%, ${projectile.color} 45%, transparent 70%)`, boxShadow: `0 0 40px 12px ${projectile.color}` }}
              initial={{ left: projectile.from === "pet" ? "10%" : "28%", top: projectile.from === "pet" ? "66%" : "48%", scale: 0.4 }}
              animate={{ left: "76%", top: boss ? "46%" : "52%", scale: [0.4, 1.3, 1] }}
              exit={{ scale: 3, opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeIn" }}
            />
          )}
        </AnimatePresence>

        {/* Damage numbers */}
        <AnimatePresence>
          {fx.map((f) => (
            <motion.span key={f.id} className={cn("pointer-events-none absolute font-black drop-shadow-[0_3px_0_rgba(0,0,0,0.6)]", f.big ? "text-4xl sm:text-6xl" : "text-2xl sm:text-4xl")} style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color, WebkitTextStroke: "1.5px rgba(0,0,0,0.5)" }} initial={{ y: 0, opacity: 0, scale: 0.5 }} animate={{ y: -60, opacity: [0, 1, 1, 0], scale: 1 }} transition={{ duration: 1.1 }}>
              {f.text}
            </motion.span>
          ))}
        </AnimatePresence>

        {/* Message */}
        {log && (phase === "anim" || phase === "intro") && (
          <motion.p key={log} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="absolute bottom-[4%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-4 py-2 text-xs font-bold text-white sm:text-sm">
            {log}
          </motion.p>
        )}

        {/* Question */}
        <AnimatePresence>
          {phase === "question" && question && spell && (
            <motion.div className="absolute inset-0 flex items-center justify-center bg-black/35 p-2 sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="w-full max-w-xl">
                <p className="mb-2 text-center text-xs font-bold uppercase tracking-widest text-white drop-shadow sm:text-sm">
                  Answer to cast <span style={{ color: spell.color }}>{spell.name}</span>
                </p>
                <QuestionCard question={question} onAnswer={(ok) => void answered(ok)} accent={spell.color} compact timeLimit={prefs.band === "g1" ? undefined : 30} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {(phase === "won" || phase === "lost") && (
            <motion.div className="absolute inset-0 flex items-center justify-center bg-black/55 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <motion.div initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-sm rounded-3xl bg-white p-5 text-center text-slate-900 shadow-2xl">
                {phase === "won" ? (
                  <>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">Victory!</p>
                    <h3 className="mt-1 text-2xl font-black">{enemyName} defeated</h3>
                    <div className="mt-3 flex justify-center gap-2 text-sm font-bold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-violet-700">
                        <Sparkles className="size-4" /> +{gains?.xp} hero XP
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                        <Coins className="size-4" /> +{gains?.coins}
                      </span>
                    </div>
                    {gains?.levelUp && <p className="mt-2 font-black text-emerald-600">Level up! You feel stronger.</p>}
                    <p className="mt-2 text-xs text-slate-500">
                      Answered {stats.correct} of {stats.asked} correctly{last?.xpGained ? ` · +${last.xpGained} Lucous XP` : ""}
                    </p>
                    {befriend === "ask" && (
                      <div className="mt-4 rounded-2xl bg-slate-50 p-3">
                        <svg viewBox="-60 -70 120 120" className="mx-auto w-20" aria-hidden>
                          <CreatureArt species={species} />
                        </svg>
                        <p className="text-sm font-semibold">{SPECIES[species].name} wants to join your team!</p>
                        <div className="mt-2 flex gap-2">
                          <button type="button" onClick={() => { sfx("coin"); onFinish((g) => ({ ...g, pets: [...g.pets, { species, level: Math.max(1, level - 1), xp: 0 }] })); setBefriend("yes"); }} className="h-10 flex-1 rounded-xl bg-emerald-500 text-sm font-bold text-white">
                            Welcome!
                          </button>
                          <button type="button" onClick={() => setBefriend("no")} className="h-10 flex-1 rounded-xl bg-slate-200 text-sm font-bold">
                            Not now
                          </button>
                        </div>
                      </div>
                    )}
                    {befriend === "yes" && <p className="mt-3 text-sm font-bold text-emerald-600">{SPECIES[species].name} joined your team! Visit Pets to choose who fights with you.</p>}
                  </>
                ) : (
                  <>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">Defeated</p>
                    <h3 className="mt-1 text-2xl font-black">Don&apos;t give up!</h3>
                    <p className="mt-2 text-sm text-slate-600">Every hero falls sometimes. Try Healing Bloom when you&apos;re low, and use spells strong against {SPECIES[species].element} creatures.</p>
                  </>
                )}
                <button type="button" onClick={onExit} className="mt-5 h-12 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-blue-500 font-bold text-white shadow-lg">
                  Back to the map
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Spell bar */}
      <div className="w-full max-w-6xl px-2 py-3 sm:px-3">
        {phase === "choose" ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {spells.map((s) => {
              const eff = s.element === "heal" || s.element === "shield" ? 1 : effectiveness(s.element, SPECIES[species].element);
              return (
                <motion.button key={s.id} type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} onClick={() => choose(s)} className="relative flex items-center gap-2 overflow-hidden rounded-2xl bg-[#151B33] p-2.5 text-left ring-2 transition hover:brightness-125" style={{ boxShadow: `inset 0 -4px 0 ${s.color}` }}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${s.color}30`, color: s.color }}>
                    {s.element === "heal" ? <Heart className="size-5" /> : s.element === "shield" ? <Shield className="size-5" /> : <Sparkles className="size-5" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{s.name}</span>
                    <span className="block text-[11px] font-semibold capitalize text-white/60">
                      {s.element === "heal" ? `Heal ${s.power}%` : s.element === "shield" ? "Block 70%" : `${s.element} · ${s.power}`}
                      {eff > 1 && <span className="ml-1 text-amber-300">★ strong</span>}
                      {eff < 1 && <span className="ml-1 text-white/40">weak</span>}
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        ) : (
          <div className="flex h-14 items-center justify-center gap-2 text-sm text-white/60">
            {streak > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 font-bold text-amber-300">
                <Star className="size-4 fill-amber-300" /> {streak} streak
              </span>
            )}
            {phase === "question" ? "Answer correctly to cast your spell!" : phase === "anim" ? "…" : ""}
          </div>
        )}
        {phase === "choose" && (
          <div className="mt-2 flex items-center justify-between text-xs text-white/50">
            <span>New spells unlock as your hero levels up.</span>
            <button type="button" onClick={() => { if (window.confirm("Run away from this battle?")) { finished.current = true; onExit(); } }} className="font-semibold hover:text-white">
              Run away
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Pets ──────────────────────────────────────────────────────────────
function Pets({ game, update }: { game: RealmSave; update: (fn: (g: RealmSave) => RealmSave, immediate?: boolean) => void }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-10">
      <h2 className="text-2xl font-bold">Your pet team</h2>
      <p className="mt-1 text-sm text-white/60">Your active pet joins every battle and attacks every second turn. Defeat wild creatures to befriend new pets.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {game.pets.map((p, i) => {
          const sp = SPECIES[p.species];
          const active = i === game.activePet;
          return (
            <motion.button key={i} type="button" whileHover={{ y: -4 }} onClick={() => { sfx("pop"); update((g) => ({ ...g, activePet: i }), true); }} className={cn("relative overflow-hidden rounded-3xl p-4 text-left ring-2 transition", active ? "bg-white/15 ring-amber-300" : "bg-white/[0.06] ring-white/10 hover:bg-white/10")}>
              <div className="absolute -right-8 -top-8 size-32 rounded-full opacity-30 blur-2xl" style={{ background: ELEMENT_COLOR[sp.element] }} />
              <svg viewBox="-70 -80 140 130" className="relative mx-auto w-36" aria-hidden>
                <CreatureArt species={p.species} />
              </svg>
              <p className="mt-1 text-lg font-bold">{sp.name}</p>
              <p className="text-xs font-semibold capitalize" style={{ color: ELEMENT_COLOR[sp.element] }}>
                {sp.element} · Level {p.level} · Attack {petAttack(p)}
              </p>
              <p className="mt-1 text-xs text-white/60">{sp.blurb}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-violet-400" style={{ width: `${(p.xp / xpToNext(p.level)) * 100}%` }} />
              </div>
              {active && <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-900">ACTIVE</span>}
            </motion.button>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-white/40">Creatures still to find: {(Object.keys(SPECIES) as Species[]).filter((s) => !game.pets.some((p) => p.species === s)).map((s) => SPECIES[s].name).join(", ") || "none, you found them all!"}</p>
    </div>
  );
}

// ── Shop ──────────────────────────────────────────────────────────────
function Shop({ game, update }: { game: RealmSave; update: (fn: (g: RealmSave) => RealmSave, immediate?: boolean) => void }) {
  const buy = (kind: "hats" | "wands", key: string, cost: number) => {
    if (game.coins < cost) return sfx("wrong");
    sfx("coin");
    update((g) => ({ ...g, coins: g.coins - cost, owned: { ...g.owned, [kind]: [...g.owned[kind], key] }, look: { ...g.look, [kind === "hats" ? "hat" : "wand"]: key } }), true);
  };
  const card = (owned: boolean, equipped: boolean, children: React.ReactNode, onClick: () => void, cost: number, bonus: string, name: string) => (
    <div className={cn("flex flex-col rounded-3xl bg-white/[0.06] p-4 ring-1", equipped ? "ring-amber-300" : "ring-white/10")}>
      <div className="flex h-28 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-500/10">{children}</div>
      <p className="mt-3 font-bold">{name}</p>
      <p className="text-xs text-emerald-300">{bonus}</p>
      <button type="button" onClick={onClick} disabled={equipped || (!owned && game.coins < cost)} className={cn("mt-3 h-10 rounded-xl text-sm font-bold transition", equipped ? "bg-white/10 text-white/50" : owned ? "bg-white text-slate-900" : "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-900 disabled:opacity-40")}>
        {equipped ? "Equipped" : owned ? "Equip" : (
          <span className="inline-flex items-center gap-1">
            <Coins className="size-4" /> {cost}
          </span>
        )}
      </button>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-10">
      <h2 className="text-2xl font-bold">Wizard shop</h2>
      <p className="mt-1 text-sm text-white/60">Spend the coins you win in battle. Hats add health; wands add spell power.</p>
      <h3 className="mb-3 mt-6 font-bold text-white/80">Hats</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {HATS.map((h) => {
          const owned = game.owned.hats.includes(h.key);
          return (
            <div key={h.key}>
              {card(owned, game.look.hat === h.key, (
                <svg viewBox="-60 -110 120 120" className="h-full" aria-hidden>
                  <HeroArt look={{ ...game.look, hat: h.key }} />
                </svg>
              ), () => (owned ? update((g) => ({ ...g, look: { ...g.look, hat: h.key } }), true) : buy("hats", h.key, h.cost)), h.cost, h.hp ? `+${h.hp}% health` : "Style only", h.name)}
            </div>
          );
        })}
      </div>
      <h3 className="mb-3 mt-8 font-bold text-white/80">Wands</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {WANDS.map((w) => {
          const owned = game.owned.wands.includes(w.key);
          return (
            <div key={w.key}>
              {card(owned, game.look.wand === w.key, (
                <svg viewBox="-30 -60 60 70" className="h-full" aria-hidden>
                  <g transform="rotate(25)">
                    <rect x="-2.5" y="-34" width="5" height="40" rx="2.5" fill="#92400E" />
                    <circle cx="0" cy="-40" r="9" fill={{ oak: "#22C55E", crystal: "#67E8F9", flame: "#F97316", star: "#FACC15", moon: "#C4B5FD" }[w.key]} />
                    <circle cx="0" cy="-40" r="16" fill={{ oak: "#22C55E", crystal: "#67E8F9", flame: "#F97316", star: "#FACC15", moon: "#C4B5FD" }[w.key]} opacity=".25" />
                  </g>
                </svg>
              ), () => (owned ? update((g) => ({ ...g, look: { ...g.look, wand: w.key } }), true) : buy("wands", w.key, w.cost)), w.cost, w.power ? `+${w.power}% spell power` : "Starter wand", w.name)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Wardrobe ──────────────────────────────────────────────────────────
function Wardrobe({ game, update }: { game: RealmSave; update: (fn: (g: RealmSave) => RealmSave, immediate?: boolean) => void }) {
  const set = (patch: Partial<HeroLook>) => update((g) => ({ ...g, look: { ...g.look, ...patch } }));
  const row = (label: string, colors: string[], key: keyof HeroLook) => (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button key={c} type="button" onClick={() => set({ [key]: c } as Partial<HeroLook>)} className={cn("size-9 rounded-full ring-2 ring-offset-2 ring-offset-[#0B1020]", game.look[key] === c ? "ring-white" : "ring-transparent")} style={{ background: c }} aria-label={c} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 px-4 pb-10 md:grid-cols-2">
      <div className="flex items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600/30 to-blue-600/20 p-6">
        <svg viewBox="-110 -130 220 220" className="w-full max-w-xs" aria-label="Your hero">
          <HeroArt look={game.look} pose="win" />
        </svg>
      </div>
      <div className="space-y-4">
        <label className="block text-sm font-semibold">
          Hero name
          <input value={game.name} onChange={(e) => update((g) => ({ ...g, name: e.target.value.slice(0, 18) || "Hero" }))} className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-white/10 px-3 outline-none focus:border-violet-400" />
        </label>
        {row("Skin", SKINS, "skin")}
        {row("Hair", HAIRS, "hair")}
        {row("Robe", ROBES, "robe")}
        {row("Cape", ["#F59E0B", "#E11D48", "#22C55E", "#0EA5E9", "#F8FAFC", "#1E293B"], "cape")}
        <p className="text-xs text-white/50">Buy hats and wands in the shop. Total battles won: {game.wins}.</p>
      </div>
    </div>
  );
}
