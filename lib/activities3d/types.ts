/**
 * Built-in 3D activities (React Three Fiber). Each activity is one of a small set
 * of engines (components/activities3d) driven by chapter-specific content here.
 *
 * Client-safe: data and pure helpers only.
 */
import type { ActivityKind, ActivityMeta } from "@/lib/activities";

/** One question round in a game: the learner picks `answer` from `options`. */
export type Round = { prompt: string; options: string[]; answer: string };
/** Static rounds, or a generator called at the start of every play (new questions each time). */
export type RoundSource = Round[] | (() => Round[]);

export type StackRound = { prompt: string; sequence: string[]; extras?: string[] };

export type ModelName =
  | "tree" | "slide" | "swing" | "bench" | "ball" | "dog" | "kite" | "flower" | "cat"
  | "house" | "school" | "temple" | "well" | "shop" | "hospital" | "pond" | "compass"
  | "stove" | "pot" | "broom" | "bucket" | "wateringCan" | "plant" | "tap" | "plates"
  | "farmer" | "doctor" | "teacher" | "potter" | "carpenter" | "tailor" | "cobbler"
  | "firstAid" | "extinguisher" | "wetSign" | "socket" | "phone" | "trafficLight" | "family"
  | "cow" | "hen" | "beehive" | "sheep" | "fish" | "boat"
  | "monitor" | "keyboard" | "mouse" | "cpu" | "speaker" | "printer"
  | "apple" | "car" | "star" | "book" | "pencil" | "mango";

export type SceneName = "park" | "map" | "home" | "town" | "safety" | "farm" | "computer";
export type Hotspot = { model: ModelName; label: string; info: string; pos?: [number, number] };

export type SolidName = "cube" | "cuboid" | "sphere" | "cylinder" | "cone" | "pyramid" | "prism";
export type HopTask = { label: string; start: number; step: number; target: number };

export type GameConfig =
  | { engine: "runner"; theme: "road" | "river"; rounds: RoundSource }
  | { engine: "shooter"; theme: "balloons" | "fish" | "space"; rounds: RoundSource }
  | { engine: "catch"; rounds: RoundSource }
  | { engine: "sorter"; prompt: string; bins: string[]; items: { label: string; bin: string }[] }
  | { engine: "stacker"; rounds: StackRound[] | (() => StackRound[]) }
  | { engine: "quest"; rule: string; pool: () => { good: string[]; bad: string[] } }
  // Interactive puzzle engines: the maths happens inside the gameplay.
  | { engine: "magic"; level: 1 | 2 }
  | { engine: "angles" }
  | { engine: "tiles" }
  | { engine: "balance" }
  | { engine: "ladder" }
  | { engine: "interest" }
  | { engine: "triangle"; mode: "game" }
  | { engine: "shop"; mode: "game" };

export type SimConfig =
  | { engine: "letters"; mode: "alphabet" }
  | { engine: "letters"; mode: "words"; words: { word: string; hint: string }[] }
  | { engine: "machine"; name: string; rule: string; pairs: [string, string][] }
  | { engine: "prepositions" }
  | { engine: "explore"; scene: SceneName; hotspots: Hotspot[] }
  | { engine: "shapes"; shapes: SolidName[] }
  | { engine: "blocks"; places: 2 | 3 | 4; targets: number[] }
  | { engine: "hopper"; max: number; steps: number[]; tasks: HopTask[] }
  | { engine: "arrays"; mode: "multiply" | "divide"; tasks: [number, number][] }
  | { engine: "measure"; tools: ("balance" | "ruler" | "jug")[] }
  | { engine: "clock"; targets: [number, number][] }
  | { engine: "fractions"; targets: [number, number][] }
  | { engine: "symmetry" }
  | { engine: "graph"; title: string; categories: { label: string; model: ModelName; count: number }[]; question: Round }
  | { engine: "area"; targets: { area: number; perimeter?: number }[] }
  | { engine: "ratio"; tasks: { a: number; b: number; label: string }[] }
  | { engine: "triangle"; mode: "sim" }
  | { engine: "shop"; mode: "sim" };

export type Activity3D = ActivityMeta & { engine: GameConfig["engine"] | SimConfig["engine"]; config: GameConfig | SimConfig };

// ── Standard instructions per engine ─────────────────────────────────
const GAME_STEPS: Record<GameConfig["engine"], string[]> = {
  runner: [
    "Read (or listen to) the question at the top.",
    "Switch lanes with the arrow keys, by swiping, or with the lane buttons.",
    "Run through the gate with the right answer. 10 gates, a star for each right one.",
  ],
  shooter: [
    "Read (or listen to) the question at the top.",
    "Tap the target with the right answer, or press its number key.",
    "Play 10 rounds. Every right answer earns a star.",
  ],
  catch: [
    "Read (or listen to) the question at the top.",
    "Move the basket with the arrow keys, by dragging, or with the buttons.",
    "Catch the falling fruit with the right answer. 10 rounds, a star for each catch.",
  ],
  sorter: [
    "An object rolls in on the conveyor belt.",
    "Tap the bin where it belongs (or press its number key) and watch it fly in.",
    "Sort 10 objects. Each right bin earns a star.",
  ],
  stacker: [
    "Read the task at the top.",
    "Tap the blocks in the right order. Each one flies into the next slot.",
    "Solve 10 puzzles. A puzzle with no mistakes earns a star.",
  ],
  quest: [
    "Read the rule at the top.",
    "Walk around the island with the arrow keys or the on-screen pad (or tap a tile).",
    "Step on coins that follow the rule and avoid the others. 10 pickups end the game.",
  ],
  magic: [
    "Tap a number tile, then tap an empty square to place it. Tap a placed tile to take it back.",
    "Every row, column and diagonal must add up to the magic sum. Line totals turn green when they match.",
    "Fill the square to finish each puzzle. 10 puzzles, a star for each one solved.",
  ],
  angles: [
    "Read the target angle. Some need working out: complement, supplement or opposite angles.",
    "Turn the cannon with the slider, the arrow keys or the buttons, using the protractor.",
    "Press Fire. Land within 2° of the target to earn the star.",
  ],
  tiles: [
    "Read the challenge: the largest square tile for a floor, or where two rows of rods first end together.",
    "Change the size with + and − and watch the floor or rods update.",
    "Press Check when it fits exactly. 10 challenges.",
  ],
  balance: [
    "The scale shows an equation. Green boxes are x; orange cubes are 1 each.",
    "Use the buttons to remove cubes or split into equal groups. Do the same to both sides to keep it balanced.",
    "Get one x alone to solve it. Tipping the scale loses the star.",
  ],
  ladder: [
    "A ladder must reach a window exactly. Read the heights and distances.",
    "Set the length (or the distance from the wall) with the slider, using a² + b² = c².",
    "Press Place ladder. It must touch the window exactly to earn the star.",
  ],
  interest: [
    "Read the deposit, the rate and the goal.",
    "Set the years or the rate with the slider and watch the interest coins grow.",
    "Press Check when the vault holds exactly the goal amount.",
  ],
  triangle: [
    "Read the challenge at the top.",
    "Set the three side lengths with the sliders and watch the triangle form.",
    "Press Check when your triangle matches. 10 challenges.",
  ],
  shop: [
    "Read the shop order: a profit, a loss or a discount.",
    "Set the price with the slider and watch the profit or loss change.",
    "Press Check when the price is exactly right. 10 orders.",
  ],
};

export function game(key: string, title: string, blurb: string, topics: string[], config: GameConfig): Activity3D {
  return { key, kind: "game", title, blurb, topics, instructions: GAME_STEPS[config.engine], engine: config.engine, config };
}

export function sim(key: string, title: string, blurb: string, topics: string[], instructions: string[], config: SimConfig): Activity3D {
  return { key, kind: "simulation" satisfies ActivityKind, title, blurb, topics, instructions, engine: config.engine, config };
}

// ── Generators ───────────────────────────────────────────────────────
export const rnd = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export function shuffled<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export const pickOne = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;

/** `count` distinct numbers near `answer` (never negative), including it, shuffled, as strings. */
export function numOptions(answer: number, count = 3, spread = 5): string[] {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < count && guard++ < 100) {
    const d = rnd(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    if (answer + d >= 0) set.add(answer + d);
  }
  return shuffled([...set].map(String));
}

/** Builds `n` rounds from a factory called with the round index. */
export const makeRounds = (n: number, f: (i: number) => Round): Round[] => Array.from({ length: n }, (_, i) => f(i));

/** Round with options taken from a list of wrong answers. */
export function choose(prompt: string, answer: string, wrong: string[], count = 3): Round {
  return { prompt, answer, options: shuffled([answer, ...shuffled([...new Set(wrong)].filter((w) => w !== answer)).slice(0, count - 1)]) };
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
/** English number name up to 9999 (Indian style: no "and"). */
export function numberName(n: number): string {
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10)]! + (n % 10 ? `-${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberName(n % 100)}` : ""}`;
  return `${ONES[Math.floor(n / 1000)]} thousand${n % 1000 ? ` ${numberName(n % 1000)}` : ""}`;
}

/** Time in words: "3 o'clock", "half past 3", "quarter past 3", "quarter to 4", "10 past 3". */
export function timeWords(h: number, m: number): string {
  const next = (h % 12) + 1;
  if (m === 0) return `${h} o'clock`;
  if (m === 30) return `half past ${h}`;
  if (m === 15) return `quarter past ${h}`;
  if (m === 45) return `quarter to ${next}`;
  if (m < 30) return `${m} minutes past ${h}`;
  return `${60 - m} minutes to ${next}`;
}
export const clockText = (h: number, m: number) => `${h}:${String(m).padStart(2, "0")}`;
