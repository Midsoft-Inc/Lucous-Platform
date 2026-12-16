/**
 * Play Zone catalogue: every adventure, memory game, virtual lab and creative
 * tool a student can open from /lms/student/play.
 *
 * Client-safe: metadata only.
 */

export type PlaySection = "adventure" | "memory" | "lab" | "create";

export type PlayItem = {
  key: string;
  section: PlaySection;
  title: string;
  blurb: string;
  /** Shown on the card as small chips. */
  tags: string[];
  /** Card artwork gradient (game palette, not theme tokens). */
  from: string;
  to: string;
  /** Emoji-free short glyph drawn on the card. */
  glyph: string;
  /** Max XP a full score pays (per day). 0 = no score (creative tools). */
  xp: number;
};

export const PLAY_SECTIONS: { key: PlaySection; title: string; description: string }[] = [
  { key: "adventure", title: "Adventures", description: "Story games where every right answer powers your hero." },
  { key: "memory", title: "Flashcards & Memory", description: "Flashcards, memory games, word matching and quick revision." },
  { key: "lab", title: "Virtual Labs", description: "Run experiments, change variables and record what you observe." },
  { key: "create", title: "Create & Build", description: "Draw, write, design, present and code what you've learned." },
];

export const PLAY_ITEMS: PlayItem[] = [
  // ── Adventures ──────────────────────────────────────────────────────
  { key: "realms", section: "adventure", title: "Lucous Realms", blurb: "Explore six magical islands, battle wild creatures with spells and collect pets.", tags: ["RPG", "Battles", "Pets"], from: "#7C3AED", to: "#2563EB", glyph: "realm", xp: 40 },
  { key: "island", section: "adventure", title: "Sky Island Builder", blurb: "Chop, mine and build your own floating village by solving challenges.", tags: ["Builder", "Village"], from: "#16A34A", to: "#0EA5E9", glyph: "island", xp: 30 },
  { key: "racer", section: "adventure", title: "Comet Racer", blurb: "Steer your comet through the right answer gates and race to the finish.", tags: ["Racing", "Speed"], from: "#F97316", to: "#DB2777", glyph: "racer", xp: 25 },

  // ── Flashcards & Memory ─────────────────────────────────────────────
  { key: "flashcards", section: "memory", title: "Flashcards", blurb: "Flip cards and let spaced repetition bring back the ones you forget.", tags: ["Revision", "Spaced repetition"], from: "#F59E0B", to: "#EA580C", glyph: "cards", xp: 20 },
  { key: "memory-match", section: "memory", title: "Memory Match", blurb: "Find matching pairs of terms and meanings in as few moves as you can.", tags: ["Pairs", "Concentration"], from: "#EC4899", to: "#8B5CF6", glyph: "pairs", xp: 20 },
  { key: "word-match", section: "memory", title: "Word Match", blurb: "Connect each word to its meaning before the timer runs out.", tags: ["Vocabulary", "Matching"], from: "#06B6D4", to: "#3B82F6", glyph: "link", xp: 20 },
  { key: "quick-recall", section: "memory", title: "Quick Recall", blurb: "A fast revision round: build a streak to multiply your score.", tags: ["Timed", "Revision"], from: "#EF4444", to: "#F97316", glyph: "bolt", xp: 20 },
  { key: "memory-path", section: "memory", title: "Memory Path", blurb: "Watch the glowing crystals and repeat the pattern. How long can you go?", tags: ["Working memory"], from: "#14B8A6", to: "#6366F1", glyph: "path", xp: 15 },
  { key: "deck-maker", section: "memory", title: "Deck Maker", blurb: "Make your own flashcard decks and play them in every memory game.", tags: ["Create", "Your notes"], from: "#84CC16", to: "#16A34A", glyph: "deck", xp: 0 },

  // ── Virtual Labs ────────────────────────────────────────────────────
  { key: "lab-pendulum", section: "lab", title: "Pendulum Lab", blurb: "Change length, mass, swing and gravity, and find what sets the time period.", tags: ["Physics", "Motion"], from: "#6366F1", to: "#0EA5E9", glyph: "pendulum", xp: 25 },
  { key: "lab-projectile", section: "lab", title: "Projectile Launcher", blurb: "Launch at any angle and speed on Earth, the Moon or Jupiter.", tags: ["Physics", "Gravity"], from: "#0EA5E9", to: "#22C55E", glyph: "arc", xp: 25 },
  { key: "lab-circuit", section: "lab", title: "Circuit Lab", blurb: "Build series and parallel circuits and test Ohm's law with a meter.", tags: ["Electricity"], from: "#F59E0B", to: "#EF4444", glyph: "bulb", xp: 25 },
  { key: "lab-density", section: "lab", title: "Float or Sink", blurb: "Drop objects into water, oil, salt water or honey and explain why they float.", tags: ["Density", "Buoyancy"], from: "#0EA5E9", to: "#1D4ED8", glyph: "drop", xp: 25 },
  { key: "lab-ph", section: "lab", title: "Acids & Bases", blurb: "Test household liquids with litmus and universal indicator, then neutralise.", tags: ["Chemistry", "pH"], from: "#DB2777", to: "#7C3AED", glyph: "flask", xp: 25 },
  { key: "lab-plant", section: "lab", title: "Plant Growth", blurb: "Control light, water and air, then watch a plant grow over 14 days.", tags: ["Biology", "Photosynthesis"], from: "#22C55E", to: "#15803D", glyph: "leaf", xp: 25 },
  { key: "lab-heat", section: "lab", title: "States of Matter", blurb: "Heat ice to steam, plot the temperature and spot melting and boiling points.", tags: ["Heat", "Matter"], from: "#F97316", to: "#0EA5E9", glyph: "flame", xp: 25 },

  // ── Create & Build ──────────────────────────────────────────────────
  { key: "art-studio", section: "create", title: "Art Studio", blurb: "Paint with brushes, shapes, stamps and fill, then save your artwork.", tags: ["Drawing"], from: "#F43F5E", to: "#F59E0B", glyph: "brush", xp: 0 },
  { key: "comic-creator", section: "create", title: "Comic Creator", blurb: "Pick panels, scenes and characters and add speech bubbles to tell a story.", tags: ["Comics", "Storytelling"], from: "#8B5CF6", to: "#EC4899", glyph: "comic", xp: 0 },
  { key: "story-writer", section: "create", title: "Story Writer", blurb: "Write an illustrated storybook page by page and read it aloud.", tags: ["Writing"], from: "#F59E0B", to: "#84CC16", glyph: "book", xp: 0 },
  { key: "mind-map", section: "create", title: "Mind Map", blurb: "Map out a topic with linked ideas, colours and branches.", tags: ["Thinking", "Notes"], from: "#14B8A6", to: "#0EA5E9", glyph: "map", xp: 0 },
  { key: "slide-maker", section: "create", title: "Slide Maker", blurb: "Design a presentation with themes and layouts, then present it full screen.", tags: ["Presenting"], from: "#3B82F6", to: "#6366F1", glyph: "slides", xp: 0 },
  { key: "code-lab", section: "create", title: "Code Lab", blurb: "Snap together code blocks to guide a robot and draw patterns.", tags: ["Coding", "Logic"], from: "#0F172A", to: "#2563EB", glyph: "code", xp: 20 },
  { key: "atom-builder", section: "create", title: "Atom Builder", blurb: "Add protons, neutrons and electrons to build any of the first 20 elements.", tags: ["Models", "Chemistry"], from: "#7C3AED", to: "#06B6D4", glyph: "atom", xp: 20 },
];

export function getPlayItem(key: string | null | undefined): PlayItem | null {
  return PLAY_ITEMS.find((i) => i.key === key) ?? null;
}

/** Daily XP cap across the whole Play Zone (each item also has its own cap). */
export const PLAY_DAILY_XP_CAP = 150;

export const GRADE_BANDS = [
  { key: "g1", label: "Class 1–2" },
  { key: "g3", label: "Class 3–4" },
  { key: "g5", label: "Class 5–6" },
  { key: "g7", label: "Class 7–8" },
  { key: "g9", label: "Class 9–10" },
] as const;
export type GradeBand = (typeof GRADE_BANDS)[number]["key"];
