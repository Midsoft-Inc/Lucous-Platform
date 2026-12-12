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

/** Living things the biology engines can draw. */
export type OrgName =
  | "ant" | "butterfly" | "bee" | "spider" | "earthworm" | "snail" | "crab"
  | "fish" | "frog" | "snake" | "lizard" | "turtle" | "sparrow" | "parrot" | "eagle" | "penguin"
  | "hen" | "cow" | "dog" | "cat" | "camel" | "elephant" | "monkey" | "deer" | "bat" | "rabbit"
  | "tree" | "pine" | "flower" | "grass" | "fern" | "moss" | "mushroom" | "cactus" | "lotus" | "algae"
  | "bacteria" | "virus" | "amoeba" | "paramecium" | "yeast" | "mould";

/** Photo-safari round: snap every `good` organism, never a `bad` one. */
export type SafariRound = { prompt: string; good: OrgName[]; bad: OrgName[]; why?: string };

export type FoodKey =
  | "roti" | "rice" | "dal" | "egg" | "milk" | "paneer" | "fish" | "curd" | "sprouts" | "nuts" | "ghee"
  | "jaggery" | "apple" | "banana" | "orange" | "carrot" | "spinach" | "salad" | "chips" | "sweets" | "poha" | "peanuts";
/** Nutrition checks shared by the plate simulation and game. */
export type PlateCheck = "balanced" | "protein" | "energy" | "vitA" | "vitC" | "iron" | "calcium" | "fibre" | "fireless" | "nojunk";
export type RescueKey = "earthquake" | "fire" | "flood" | "lightning" | "cyclone";
export type SpecimenKey = "seedling" | "puppy" | "fish" | "mushroom" | "stone" | "toycar" | "candle" | "robot";
export type MixturePart = "pebbles" | "husk" | "iron" | "sand" | "salt";
export type AlgebraIdentity = "square_sum" | "square_diff" | "diff_squares";
export type ConstructKey = "perp_bisector" | "angle_bisector" | "angle60" | "perp_at_point" | "triangle_sss";
export type MaterialObject = "pan" | "wire" | "window" | "raincoat" | "bucket" | "tyre" | "shirt" | "screwdriver" | "bottle";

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
  | { engine: "shop"; mode: "game" }
  // Science engines
  | { engine: "safari"; theme: "forest" | "pond" | "desert" | "microscope"; rounds: SafariRound[] }
  | { engine: "materials"; objects: MaterialObject[] }
  | { engine: "laser"; level: 1 | 2 | 3 }
  | { engine: "curling" }
  | { engine: "plate"; mode: "game"; rounds: { prompt: string; check: PlateCheck[] }[] }
  | { engine: "rescue"; scenarios: RescueKey[] }
  // Higher maths engines
  | { engine: "algebra"; mode: "game"; kinds: ("expand" | "factor")[] }
  | { engine: "powers"; mode: "game"; level: 1 | 2 }
  | { engine: "stats"; mode: "game" }
  | { engine: "molecule"; level: 1 | 2 }
  | { engine: "quad" }
  | { engine: "money"; kinds: ("ci" | "discount" | "commission" | "gst" | "shares")[] }
  | { engine: "circuit"; mode: "game"; level: 1 | 2 }
  | { engine: "reaction"; set?: "metals" }
  | { engine: "periodic" }
  | { engine: "position"; mode: "game" }
  | { engine: "shapematch" }
  | { engine: "feed"; max: number }
  | { engine: "bus" }
  | { engine: "compare" }
  | { engine: "pattern" }
  | { engine: "coins" }
  | { engine: "power"; mode: "game" }
  | { engine: "ecosystem"; mode: "game" }
  | { engine: "venn" }
  | { engine: "grapher"; mode: "game"; kinds: ("line" | "solve" | "plot")[] }
  | { engine: "trig"; mode: "game" }
  | { engine: "genetics"; mode: "game" }
  | { engine: "optics"; mode: "game" }
  | { engine: "ap"; mode: "game" }
  | { engine: "probability"; mode: "game" }
  | { engine: "circlegame" }
  | { engine: "recast" };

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
  | { engine: "shop"; mode: "sim" }
  // Science engines
  | { engine: "lifecheck"; specimens: SpecimenKey[] }
  | { engine: "separation"; mixture: MixturePart[] }
  | { engine: "space"; tabs: ("solar" | "moon" | "stars")[] }
  | { engine: "forces"; tabs: ("push" | "pressure" | "newton")[] }
  | { engine: "plate"; mode: "sim"; foods?: FoodKey[]; goals: { check: PlateCheck; label: string }[] }
  | { engine: "garden" }
  | { engine: "animator" }
  // Higher maths engines
  | { engine: "numberline"; tabs: ("integers" | "rational" | "irrational")[]; rationals?: [number, number][]; roots?: number[] }
  | { engine: "algebra"; mode: "sim"; identities: AlgebraIdentity[] }
  | { engine: "variation"; tabs: ("direct" | "inverse")[] }
  | { engine: "stats"; mode: "sim"; tabs: ("jointbar" | "average")[] }
  | { engine: "circle"; mode: "sim"; tabs: ("parts" | "pi" | "area" | "chords")[] }
  | { engine: "construct"; items: ConstructKey[] }
  | { engine: "plantlab" }
  | { engine: "body"; tabs: ("digestive" | "muscles")[] }
  | { engine: "cycle" }
  | { engine: "heat"; tabs: ("conduction" | "convection" | "expansion" | "specific" | "latent")[] }
  | { engine: "gravity"; tabs: ("fall" | "orbit" | "kepler")[] }
  | { engine: "power"; mode: "sim" }
  | { engine: "position"; mode: "sim" }
  | { engine: "rollslide" }
  | { engine: "tenframe"; mode: "build" | "addsub" }
  | { engine: "cell"; cells: ("plant" | "animal")[] }
  | { engine: "magnet" }
  | { engine: "geomlab"; tabs: ("transversal" | "medians" | "similar")[] }
  | { engine: "solids"; tabs: ("cuboid" | "cylinder" | "cone" | "sphere")[] }
  | { engine: "disease" }
  | { engine: "circuit"; mode: "sim"; tabs: ("materials" | "series" | "ohm")[] }
  | { engine: "atom" }
  | { engine: "ph" }
  | { engine: "ecosystem"; mode: "sim" }
  | { engine: "sound"; tabs: ("wave" | "echo" | "media")[] }
  | { engine: "grapher"; mode: "sim"; tabs: ("linear" | "quadratic" | "coords")[] }
  | { engine: "trig"; mode: "sim"; tabs: ("ratios" | "heights")[] }
  | { engine: "energy" }
  | { engine: "genetics"; mode: "sim" }
  | { engine: "optics"; mode: "sim"; tabs: ("refraction" | "lens")[] }
  | { engine: "ap"; mode: "sim" }
  | { engine: "probability"; mode: "sim" };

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
  safari: [
    "Read the mission at the top: which living things you must photograph.",
    "Look closely at each one, then tap it to take its photo. Snap every one that fits.",
    "Snapping a wrong one ends the round. 10 missions, a star for each perfect one.",
  ],
  materials: [
    "Each object is made of parts. Tap a part, then pick a material for it.",
    "Think about what the part must do: carry heat, stop electricity, keep water out, let light through…",
    "Press Test to try your object in the lab. It must pass every test to earn the star.",
  ],
  laser: [
    "Guide the laser beam to the target. Tap a mirror to turn it.",
    "A mirror reflects light at the same angle it arrives (angle of incidence = angle of reflection).",
    "You have a limited number of turns. Light the target to earn the star.",
  ],
  curling: [
    "Slide the puck so it stops inside the target ring.",
    "Set the push strength. Rough surfaces have more friction; heavy pucks need a bigger push.",
    "You get 3 tries per round. Watch where each try stops and adjust.",
  ],
  plate: [
    "Read who you are cooking for and what their body needs.",
    "Tap foods to put them on the plate (tap again to remove). Watch the nutrient bars.",
    "Press Serve when the plate is right. 10 orders.",
  ],
  algebra: [
    "Read the expression at the top.",
    "Set the numbers with the sliders. The algebra tiles show the area: big squares are x², strips are x, small squares are 1.",
    "Press Check when your answer matches the tiles. 10 rounds.",
  ],
  powers: [
    "Read the challenge: a number or an index law.",
    "Set the base and the index with the sliders and watch the cubes build the power.",
    "Press Check when it matches. 10 rounds.",
  ],
  stats: [
    "Each stack of cubes is one value in the data.",
    "Tap a stack and use + and − to change it. The mean, median and mode are hidden: work them out!",
    "Press Check when the data meets the target. 10 rounds.",
  ],
  molecule: [
    "Read which substance to build and its formula.",
    "Tap atoms to add them to the molecule (tap Undo to remove the last one). Count the small numbers in the formula!",
    "Press Check when your molecule matches. 10 molecules.",
  ],
  quad: [
    "Read which quadrilateral to make.",
    "Pick a corner (A, B, C or D), then tap a dot on the grid (or use the arrows) to move it. Side lengths and angles update as you go.",
    "Press Check when your shape has exactly the right properties. 10 shapes.",
  ],
  money: [
    "Read the money problem: interest, discount, commission or GST.",
    "Set your answer with the slider and watch the coins and price tags change.",
    "Press Check when it is exactly right. 10 problems.",
  ],
  circuit: [
    "Read the target: a current, a resistance or which bulbs must light.",
    "Change the voltage, the resistors and how they are connected (series or parallel). The meters update live.",
    "Press Check when the circuit meets the target. 10 circuits.",
  ],
  reaction: [
    "A chemical equation is unbalanced: atoms must not appear or vanish.",
    "Use + and − to change the number in front of each substance. The balance shows the atoms on each side.",
    "Press Check when every atom balances, using the smallest whole numbers. 10 equations.",
  ],
  ecosystem: [
    "Read which food chain to build.",
    "Tap the living things in order, starting with the producer, then the animals that eat each one.",
    "A wrong link breaks the chain. 10 food chains.",
  ],
  venn: [
    "Read the two sets A and B on the board.",
    "A number appears: tap where it belongs: A only, B only, both (A ∩ B) or neither.",
    "Place every number correctly to finish the round. A wrong place ends it. 10 rounds.",
  ],
  grapher: [
    "Read the challenge: draw a line, solve two equations, or plot a point.",
    "Use the sliders to change the slope and intercept, or move the point. The graph updates live.",
    "Press Check when it is exactly right. 10 challenges.",
  ],
  trig: [
    "Read the heights-and-distances problem.",
    "Set the distance, height or angle with the slider and watch the line of sight.",
    "Press Check when the line of sight hits the top exactly. 10 problems.",
  ],
  position: [
    "Listen to where the puppy should go.",
    "Tap the spot in the park: on, under, in front of, behind, inside, between, left or right.",
    "The puppy hops there. 10 places, a star for each right one.",
  ],
  shapematch: [
    "Look at the object on the stand. What shape is it?",
    "Tap the bin with the same 3D shape: sphere, cube, cuboid, cylinder or cone.",
    "Sort 10 objects. Each right bin earns a star.",
  ],
  feed: [
    "Read or listen to how much food the animal wants.",
    "Tap food to put it in the basket, counting as you go. Tap it again to take it back.",
    "Press Feed when you have exactly the right number. 10 hungry animals.",
  ],
  bus: [
    "Listen to the story: children get on or off the bus.",
    "Tap children at the bus stop to get on, or on the bus to get off.",
    "Press Drive when the bus has the right number of children. 10 trips.",
  ],
  compare: [
    "Read the challenge: more, fewer, the same, or a symbol like > or <.",
    "Add or take away apples in the red and blue baskets.",
    "Press Check when the baskets match the challenge. 10 challenges.",
  ],
  pattern: [
    "Look at the beads on the string. Which part repeats?",
    "Tap beads in the right order to continue the pattern. Use Undo to fix a mistake.",
    "Press Check when the string is finished. 10 patterns.",
  ],
  coins: [
    "Read what the toy costs.",
    "Tap coins and notes to put them on the counter. Tap one on the counter to take it back.",
    "Press Pay when the money adds up to exactly the price. 10 toys.",
  ],
  periodic: [
    "Read the challenge: fill the electron shells of an element, or build the atom that belongs in a glowing place in the table.",
    "Set how many electrons go in the K, L, M and N shells. K holds 2 and L holds 8; fill each shell before starting the next.",
    "Press Place it. The number of shells gives the period and the outer electrons give the group. 10 elements.",
  ],
  power: [
    "Read today's weather and the target for your power grid.",
    "Choose how many solar farms, wind turbines, hydro dams and coal units to run.",
    "Press Run the day and watch the town through 24 hours. Keep the lights on and meet the target. 10 days.",
  ],
  genetics: [
    "Read which offspring the breeder wants.",
    "Choose the genes of each parent plant. The Punnett square shows every possible child.",
    "Press Breed when the parents will give exactly the result asked for. 10 crosses.",
  ],
  optics: [
    "A candle stands in front of a convex lens. Read the focal length and the distance.",
    "Slide the screen until the image of the candle is sharp. Use 1/v − 1/u = 1/f.",
    "Press Check when the image is in focus. 10 set-ups.",
  ],
  ap: [
    "Read the arithmetic progression challenge.",
    "Set the first term, the common difference or your answer with the sliders. The staircase shows the terms.",
    "Press Check when it is right. 10 challenges.",
  ],
  probability: [
    "Read the probability challenge.",
    "Add or remove balls, or set the number of favourable outcomes.",
    "Press Check when the probability is exactly right. 10 challenges.",
  ],
  circlegame: [
    "Read the circle theorem problem and look at the diagram.",
    "Set the unknown angle (or length) with the slider.",
    "Press Check when it is exactly right. 10 problems.",
  ],
  recast: [
    "One solid is melted and recast into others. Read the sizes.",
    "Volume stays the same! Set your answer with the slider.",
    "Press Check when it is exactly right. 10 problems.",
  ],
  rescue: [
    "A disaster is happening! Read the alert at the top.",
    "Tap a floor tile to walk there. Hazards spread, so think fast.",
    "Reach the safest spot to earn the star. Unsafe spots end the round.",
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
