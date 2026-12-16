/** Card illustration families for built-in course activities. Client-safe. */

/** Which illustration family each built-in activity engine uses. */
const ENGINE_ART: Record<string, string> = {
  // games
  runner: "runner", shooter: "shooter", catch: "catch", feed: "catch", sorter: "sorter", materials: "sorter", venn: "sorter", stacker: "stacker", ladder: "stacker", tiles: "stacker", pattern: "stacker",
  quest: "quest", rescue: "quest", bus: "quest", position: "quest", safari: "safari", ecosystem: "bio", genetics: "bio", laser: "laser", optics: "laser", curling: "physics",
  angles: "geometry", triangle: "geometry", shapematch: "geometry", circlegame: "geometry", recast: "geometry", molecule: "chem", reaction: "chem", periodic: "chem",
  money: "money", shop: "money", interest: "money", coins: "money", balance: "algebra", algebra: "algebra", powers: "algebra", quad: "graph", magic: "numbers", compare: "numbers",
  stats: "graph", grapher: "graph", trig: "graph", probability: "graph", power: "circuit", circuit: "circuit", plate: "bio",
  // simulations
  explore: "explore", arrays: "numbers", hopper: "numbers", numberline: "numbers", blocks: "numbers", tenframe: "numbers", machine: "numbers", ratio: "fractions", variation: "graph",
  graph: "graph", ap: "graph", clock: "clock", measure: "measure", fractions: "fractions", circle: "fractions", shapes: "geometry", solids: "geometry", area: "geometry",
  construct: "geometry", geomlab: "geometry", symmetry: "geometry", letters: "letters", prepositions: "letters", animator: "letters", energy: "circuit", magnet: "physics",
  forces: "physics", gravity: "physics", rollslide: "physics", sound: "physics", heat: "lab-heat", space: "space", ph: "lab-ph", atom: "atom-builder", separation: "chem",
  cycle: "explore", body: "bio", cell: "bio", disease: "bio", plantlab: "lab-plant", garden: "lab-plant", lifecheck: "bio",
};

/** The original Class 1 Maths activities (no 3D engine), by key. */
const KEY_ART: Record<string, string> = {
  "position-playground": "explore", "village-detective": "explore", "roll-or-slide": "physics", "shape-sorter": "sorter",
  "ten-frame": "numbers", "count-and-catch": "catch", "number-line-hop": "numbers", "balloon-pop": "shooter",
  "tens-and-ones": "stacker", "number-train": "runner", "pictograph-maker": "graph", "order-rocket": "space",
  "hundred-chart": "numbers", "pattern-party": "sorter", "clock-and-coins": "clock", "mini-market": "money",
};

export function artForEngine(engine: string | undefined, kind: "game" | "simulation", subject: string, key?: string) {
  if (key && KEY_ART[key]) return KEY_ART[key];
  if (engine && ENGINE_ART[engine]) return ENGINE_ART[engine];
  if (subject === "English") return "letters";
  return kind === "game" ? "shooter" : "numbers";
}
