import type { ArenaKey, Element, HatKey, HeroLook, Species, WandKey } from "./realms-art";

export const SPECIES: Record<Species, { name: string; element: Element; blurb: string }> = {
  sproutling: { name: "Sproutling", element: "nature", blurb: "A cheerful sprout that loves sunny mornings." },
  emberfox: { name: "Emberfox", element: "fire", blurb: "Its tail glows brighter when it's happy." },
  bubblepup: { name: "Bubblepup", element: "water", blurb: "Blows bubbles when it's excited." },
  frostbun: { name: "Frostbun", element: "ice", blurb: "Its ears leave a trail of snowflakes." },
  voltwing: { name: "Voltwing", element: "storm", blurb: "Crackles with tiny sparks when it flaps." },
  gloomcat: { name: "Gloomcat", element: "shadow", blurb: "Its star eyes see in total darkness." },
  rockling: { name: "Rockling", element: "earth", blurb: "Sleeps for weeks, then dances all night." },
  glimmoth: { name: "Glimmoth", element: "light", blurb: "Its wings shimmer like morning dew." },
};

export type Zone = { key: ArenaKey; name: string; tagline: string; pool: Species[]; boss: { species: Species; name: string }; color: string };
export const ZONES: Zone[] = [
  { key: "meadow", name: "Sunny Meadow", tagline: "Where every hero's journey begins.", pool: ["sproutling", "glimmoth", "rockling"], boss: { species: "sproutling", name: "Thornback the Great" }, color: "#22C55E" },
  { key: "caves", name: "Crystal Caves", tagline: "Glowing gems hide sleepy giants.", pool: ["rockling", "frostbun", "glimmoth"], boss: { species: "rockling", name: "Crystal Golem" }, color: "#8B5CF6" },
  { key: "coast", name: "Coral Coast", tagline: "Waves, shells and splashy surprises.", pool: ["bubblepup", "sproutling", "voltwing"], boss: { species: "bubblepup", name: "Tidecaller" }, color: "#0EA5E9" },
  { key: "volcano", name: "Ember Volcano", tagline: "Hot rocks and hotter tempers.", pool: ["emberfox", "rockling"], boss: { species: "emberfox", name: "Magmaw" }, color: "#F97316" },
  { key: "peaks", name: "Storm Peaks", tagline: "Thunder rolls over icy summits.", pool: ["voltwing", "frostbun"], boss: { species: "voltwing", name: "Thunder King" }, color: "#FACC15" },
  { key: "tower", name: "Shadow Tower", tagline: "The final challenge awaits.", pool: ["gloomcat", "glimmoth", "emberfox"], boss: { species: "gloomcat", name: "The Gloom Queen" }, color: "#A855F7" },
];
export const BATTLES_PER_ZONE = 4; // 3 wild creatures, then the boss

export type Spell = { id: string; name: string; element: Element | "heal" | "shield"; power: number; unlock: number; color: string };
export const SPELLS: Spell[] = [
  { id: "leaf", name: "Leaf Dart", element: "nature", power: 20, unlock: 1, color: "#22C55E" },
  { id: "fire", name: "Fire Bolt", element: "fire", power: 22, unlock: 1, color: "#F97316" },
  { id: "heal", name: "Healing Bloom", element: "heal", power: 35, unlock: 1, color: "#F472B6" },
  { id: "water", name: "Splash Wave", element: "water", power: 22, unlock: 2, color: "#0EA5E9" },
  { id: "shield", name: "Star Shield", element: "shield", power: 70, unlock: 3, color: "#FDE047" },
  { id: "ice", name: "Frost Lance", element: "ice", power: 26, unlock: 4, color: "#67E8F9" },
  { id: "storm", name: "Thunder Strike", element: "storm", power: 28, unlock: 6, color: "#FACC15" },
  { id: "earth", name: "Stone Storm", element: "earth", power: 30, unlock: 8, color: "#A16207" },
  { id: "light", name: "Star Nova", element: "light", power: 34, unlock: 10, color: "#F9A8D4" },
  { id: "shadow", name: "Moon Shadow", element: "shadow", power: 34, unlock: 12, color: "#A855F7" },
];

/** attacker → elements it is strong against. */
const STRONG: Record<Element, Element[]> = {
  fire: ["nature", "ice"],
  water: ["fire", "earth"],
  nature: ["water", "earth"],
  ice: ["storm", "nature"],
  storm: ["water", "light"],
  earth: ["storm", "fire"],
  shadow: ["light"],
  light: ["shadow"],
};
export function effectiveness(attack: Element, defend: Element) {
  if (STRONG[attack].includes(defend)) return 1.5;
  if (STRONG[defend].includes(attack)) return 0.7;
  return 1;
}

export const HATS: { key: HatKey; name: string; cost: number; hp: number }[] = [
  { key: "wizard", name: "Wizard hat", cost: 0, hp: 0 },
  { key: "none", name: "No hat", cost: 0, hp: 0 },
  { key: "hood", name: "Ranger hood", cost: 60, hp: 5 },
  { key: "beanie", name: "Cosy beanie", cost: 80, hp: 5 },
  { key: "star", name: "Star circlet", cost: 180, hp: 10 },
  { key: "horns", name: "Dragon horns", cost: 260, hp: 15 },
  { key: "crown", name: "Royal crown", cost: 450, hp: 20 },
];
export const WANDS: { key: WandKey; name: string; cost: number; power: number }[] = [
  { key: "oak", name: "Oak wand", cost: 0, power: 0 },
  { key: "crystal", name: "Crystal wand", cost: 120, power: 10 },
  { key: "flame", name: "Flame wand", cost: 220, power: 15 },
  { key: "moon", name: "Moon staff", cost: 340, power: 20 },
  { key: "star", name: "Star sceptre", cost: 520, power: 30 },
];

export type Pet = { species: Species; level: number; xp: number };
export type RealmSave = {
  v: 1;
  name: string;
  look: HeroLook;
  level: number;
  xp: number;
  coins: number;
  owned: { hats: HatKey[]; wands: WandKey[] };
  pets: Pet[];
  activePet: number;
  progress: Record<string, number>;
  wins: number;
};

export const xpToNext = (level: number) => 60 + level * 40;
export const heroMaxHp = (s: RealmSave) => Math.round((80 + s.level * 12) * (1 + (HATS.find((h) => h.key === s.look.hat)?.hp ?? 0) / 100));
export const wandBonus = (s: RealmSave) => 1 + (WANDS.find((w) => w.key === s.look.wand)?.power ?? 0) / 100;
export const enemyLevel = (zone: number, battle: number) => zone * 3 + battle + 1;
export const enemyMaxHp = (level: number, boss: boolean) => Math.round((36 + level * 13) * (boss ? 2.3 : 1));
export const enemyAttack = (level: number, boss: boolean) => Math.round((7 + level * 2.1) * (boss ? 1.25 : 1));
export const petAttack = (p: Pet) => 6 + p.level * 2;
