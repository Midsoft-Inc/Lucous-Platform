/**
 * Question engine for Play Zone adventures. Maths questions are generated fresh
 * for each grade band; science, English and general knowledge come from banks.
 *
 * Client-safe: pure functions and data.
 */
import type { GradeBand } from "./catalog";

export type Subject = "maths" | "science" | "english" | "gk";
export const SUBJECTS: { key: Subject; label: string }[] = [
  { key: "maths", label: "Maths" },
  { key: "science", label: "Science" },
  { key: "english", label: "English" },
  { key: "gk", label: "General knowledge" },
];

export type Question = {
  prompt: string;
  options: string[];
  answer: string;
  subject: Subject;
  /** One-line explanation shown after a wrong answer. */
  explain?: string;
};

// ── Helpers ───────────────────────────────────────────────────────────
export const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export const pickOne = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
export function shuffled<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Four numeric options around `answer`, never negative unless the answer is. */
function numOptions(answer: number, spread = 5, fmt: (n: number) => string = String): string[] {
  const set = new Set<string>([fmt(answer)]);
  const deltas = shuffled([-spread, -2, -1, 1, 2, spread, 10, -10, 3, -3]);
  for (const d of deltas) {
    if (set.size >= 4) break;
    const v = answer + d;
    if (answer >= 0 && v < 0) continue;
    set.add(fmt(v));
  }
  while (set.size < 4) set.add(fmt(answer + set.size * 7));
  return shuffled([...set]);
}

function mcq(prompt: string, answer: number, explain?: string, spread?: number): Question {
  return { prompt, answer: String(answer), options: numOptions(answer, spread), subject: "maths", explain };
}

function fromBank(subject: Subject, rows: readonly (readonly [string, string, string, string, string, string?])[]): Question {
  const [prompt, answer, a, b, c, explain] = pickOne(rows);
  return { prompt, answer, options: shuffled([answer, a, b, c]), subject, explain };
}

// ── Maths generators per grade band ───────────────────────────────────
const MATHS: Record<GradeBand, (() => Question)[]> = {
  g1: [
    () => { const a = randInt(1, 9), b = randInt(1, 9); return mcq(`${a} + ${b} = ?`, a + b, `Count on ${b} from ${a}.`, 2); },
    () => { const a = randInt(5, 18), b = randInt(1, Math.min(9, a)); return mcq(`${a} − ${b} = ?`, a - b, `Count back ${b} from ${a}.`, 2); },
    () => { const n = randInt(11, 98); return mcq(`What comes just after ${n}?`, n + 1, "Add one to get the next number.", 2); },
    () => { const n = randInt(12, 99); return mcq(`How many tens are in ${n}?`, Math.floor(n / 10), `${n} = ${Math.floor(n / 10)} tens and ${n % 10} ones.`, 2); },
    () => { const a = randInt(2, 9) * 10, b = randInt(1, 9); return mcq(`${a} + ${b} = ?`, a + b, undefined, 10); },
    () => { const x = randInt(2, 5); return mcq(`Count in ${x}s: ${x}, ${2 * x}, ${3 * x}, ?`, 4 * x, `Keep adding ${x}.`, 2); },
  ],
  g3: [
    () => { const a = randInt(2, 10), b = randInt(2, 10); return mcq(`${a} × ${b} = ?`, a * b, `${a} groups of ${b}.`, a); },
    () => { const b = randInt(2, 10), q = randInt(2, 10); return mcq(`${b * q} ÷ ${b} = ?`, q, `${b} × ${q} = ${b * q}.`, 2); },
    () => { const a = randInt(120, 650), b = randInt(110, 340); return mcq(`${a} + ${b} = ?`, a + b, undefined, 10); },
    () => { const a = randInt(300, 900), b = randInt(100, 290); return mcq(`${a} − ${b} = ?`, a - b, undefined, 10); },
    () => { const n = randInt(2, 9) * randInt(2, 3); return { prompt: `What is half of ${n * 2}?`, answer: String(n), options: numOptions(n, 2), subject: "maths" }; },
    () => { const h = randInt(1, 11); return mcq(`How many minutes are in ${h} hour${h > 1 ? "s" : ""}?`, h * 60, "1 hour = 60 minutes.", 60); },
    () => { const s = randInt(3, 12); return mcq(`A square has sides of ${s} cm. What is its perimeter in cm?`, 4 * s, "Perimeter of a square = 4 × side.", 4); },
  ],
  g5: [
    () => { const a = randInt(12, 45), b = randInt(11, 29); return mcq(`${a} × ${b} = ?`, a * b, undefined, 10); },
    () => { const d = pickOne([4, 5, 8, 10]); const n = randInt(1, d - 1); const w = d * randInt(2, 9); return mcq(`What is ${n}/${d} of ${w}?`, (w / d) * n, `Divide ${w} by ${d}, then multiply by ${n}.`, 2); },
    () => { const p = pickOne([10, 20, 25, 50]); const n = pickOne([40, 80, 120, 200, 360]); return mcq(`What is ${p}% of ${n}?`, (p * n) / 100, `${p}% means ${p} out of 100.`, 5); },
    () => { const l = randInt(4, 15), b = randInt(3, 12); return mcq(`Area of a ${l} cm × ${b} cm rectangle (in cm²)?`, l * b, "Area = length × breadth.", l); },
    () => { const a = randInt(2, 6), b = randInt(2, 6); return mcq(`LCM of ${a * 2} and ${b * 3}?`, lcm(a * 2, b * 3), "The smallest number both divide into.", 6); },
    () => { const x = randInt(3, 12); const a = randInt(2, 9); return mcq(`If x + ${a} = ${x + a}, what is x?`, x, `Subtract ${a} from both sides.`, 2); },
    () => { const a = randInt(1, 9) / 10, b = randInt(1, 9) / 10; const ans = Math.round((a + b) * 10) / 10; return { prompt: `${a} + ${b} = ?`, answer: String(ans), options: numOptions(Math.round(ans * 10), 2, (n) => String(n / 10)), subject: "maths" }; },
  ],
  g7: [
    () => { const a = randInt(-12, 12), b = randInt(-12, -1); return mcq(`(${a}) + (${b}) = ?`, a + b, "Adding a negative number moves left on the number line.", 3); },
    () => { const x = randInt(2, 12), a = randInt(2, 9), b = randInt(1, 20); return mcq(`Solve: ${a}x + ${b} = ${a * x + b}`, x, `Subtract ${b}, then divide by ${a}.`, 2); },
    () => { const b = randInt(2, 5), e = randInt(2, 4); return mcq(`${b}^${e} = ?`, b ** e, `${b} multiplied by itself ${e} times.`, b); },
    () => { const n = pickOne([16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225]); return mcq(`√${n} = ?`, Math.sqrt(n), undefined, 2); },
    () => { const a = randInt(30, 80), b = randInt(30, 80); return mcq(`Two angles of a triangle are ${a}° and ${b}°. The third angle is?`, 180 - a - b, "Angles in a triangle add up to 180°.", 10); },
    () => { const cp = randInt(4, 20) * 50, p = pickOne([10, 20, 25]); return mcq(`Cost ₹${cp}, profit ${p}%. Selling price in ₹?`, cp + (cp * p) / 100, "SP = CP + profit.", 50); },
    () => { const r = randInt(2, 7); return mcq(`Ratio 1 : ${r}. If the first part is 8, the second is?`, 8 * r, `Multiply by ${r}.`, 8); },
  ],
  g9: [
    () => { const r = randInt(1, 9), s = randInt(1, 9); return mcq(`x² − ${r + s}x + ${r * s} = 0 has roots ${r} and ?`, s, `Roots multiply to ${r * s} and add to ${r + s}.`, 2); },
    () => { const a = randInt(2, 9), d = randInt(2, 7), n = randInt(5, 15); return mcq(`AP: ${a}, ${a + d}, ${a + 2 * d}, … What is term ${n}?`, a + (n - 1) * d, "aₙ = a + (n − 1)d.", d); },
    () => { const [x, y] = pickOne([[3, 4], [6, 8], [5, 12], [8, 15], [9, 12], [7, 24]] as const); return mcq(`Right triangle legs ${x} and ${y}. Hypotenuse?`, Math.hypot(x, y), "Pythagoras: c² = a² + b².", 2); },
    () => {
      const angle = pickOne([0, 30, 45, 60, 90] as const);
      const values = { 0: "0", 30: "1/2", 45: "1/√2", 60: "√3/2", 90: "1" } as const;
      const answer = values[angle];
      const wrong = shuffled(Object.values(values).filter((v) => v !== answer)).slice(0, 3);
      return { prompt: `sin ${angle}° = ?`, answer, options: shuffled([answer, ...wrong]), subject: "maths", explain: "Remember the standard trigonometry table." };
    },
    () => { const m = randInt(1, 6), c = randInt(-5, 5), x = randInt(-3, 5); return mcq(`y = ${m}x ${c < 0 ? "−" : "+"} ${Math.abs(c)}. Find y when x = ${x}.`, m * x + c, "Substitute x into the equation.", m); },
    () => { const p = randInt(1, 5) * 1000, r = pickOne([5, 10, 20]); return mcq(`₹${p} at ${r}% simple interest for 2 years. Interest?`, (p * r * 2) / 100, "SI = P × R × T / 100.", 50); },
    () => {
      const n = randInt(1, 4);
      const answer = `${6 - n}/6`;
      const wrong = shuffled(["1/6", "2/6", "3/6", "4/6", "5/6"].filter((v) => v !== answer)).slice(0, 3);
      return { prompt: `A fair die is rolled. P(a number greater than ${n})?`, answer, options: shuffled([answer, ...wrong]), subject: "maths", explain: `${6 - n} of the 6 faces are greater than ${n}.` };
    },
  ],
};

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
function lcm(a: number, b: number) {
  return (a * b) / gcd(a, b);
}

// ── Banks: [prompt, answer, wrong, wrong, wrong, explanation?] ────────
type Row = readonly [string, string, string, string, string, string?];

const SCIENCE: Record<GradeBand, Row[]> = {
  g1: [
    ["Which of these is a living thing?", "Dog", "Stone", "Chair", "Ball"],
    ["Which part of a plant is usually under the ground?", "Root", "Leaf", "Flower", "Fruit"],
    ["What do we use to see?", "Eyes", "Ears", "Nose", "Tongue"],
    ["Which animal gives us milk?", "Cow", "Lion", "Crow", "Snake"],
    ["Where does a fish live?", "Water", "Tree", "Desert", "Nest"],
    ["Which season is the hottest?", "Summer", "Winter", "Monsoon", "Spring"],
    ["Which of these is a fruit?", "Mango", "Potato", "Onion", "Spinach"],
    ["What does a bird use to fly?", "Wings", "Fins", "Paws", "Horns"],
  ],
  g3: [
    ["Which gas do we breathe in to stay alive?", "Oxygen", "Carbon dioxide", "Nitrogen", "Smoke"],
    ["Plants make their food in their…", "Leaves", "Roots", "Flowers", "Seeds"],
    ["Which of these animals is a herbivore?", "Cow", "Tiger", "Eagle", "Shark", "Herbivores eat only plants."],
    ["Water turns into ice when it is…", "Cooled", "Heated", "Stirred", "Boiled"],
    ["Which organ pumps blood around the body?", "Heart", "Lungs", "Brain", "Stomach"],
    ["Which of these is a source of light?", "Sun", "Moon", "Mirror", "Book", "The Moon only reflects sunlight."],
    ["How many legs does an insect have?", "6", "4", "8", "10"],
    ["Which material is attracted by a magnet?", "Iron", "Wood", "Plastic", "Paper"],
  ],
  g5: [
    ["The process by which plants make food is called…", "Photosynthesis", "Respiration", "Digestion", "Evaporation"],
    ["Which planet is known as the Red Planet?", "Mars", "Venus", "Jupiter", "Saturn"],
    ["Which nutrient helps build muscles?", "Protein", "Carbohydrate", "Fat", "Fibre"],
    ["The change of water into vapour is called…", "Evaporation", "Condensation", "Freezing", "Melting"],
    ["Which of these is a conductor of electricity?", "Copper", "Rubber", "Glass", "Wood"],
    ["Which vitamin do we get from sunlight?", "Vitamin D", "Vitamin C", "Vitamin A", "Vitamin K"],
    ["Separating tea leaves from tea uses…", "Filtration", "Evaporation", "Magnetism", "Winnowing"],
    ["Shadows form because light travels in…", "Straight lines", "Curves", "Circles", "Zig-zags"],
  ],
  g7: [
    ["The SI unit of force is the…", "Newton", "Joule", "Watt", "Pascal"],
    ["Litmus turns red in a…", "Acid", "Base", "Salt solution", "Pure water"],
    ["The powerhouse of the cell is the…", "Mitochondria", "Nucleus", "Ribosome", "Cell wall"],
    ["Which gas is released during photosynthesis?", "Oxygen", "Carbon dioxide", "Hydrogen", "Nitrogen"],
    ["Speed = distance ÷ …", "Time", "Mass", "Force", "Area"],
    ["The chemical formula of water is…", "H₂O", "CO₂", "O₂", "NaCl"],
    ["Which blood cells fight germs?", "White blood cells", "Red blood cells", "Platelets", "Plasma"],
    ["Sound cannot travel through a…", "Vacuum", "Solid", "Liquid", "Gas"],
  ],
  g9: [
    ["Newton's second law: F = …", "m × a", "m × v", "m ÷ a", "½mv²"],
    ["The atomic number of carbon is…", "6", "12", "8", "14"],
    ["Ohm's law: V = …", "I × R", "I ÷ R", "R ÷ I", "I + R"],
    ["Which lens is used to correct myopia?", "Concave", "Convex", "Bifocal", "Cylindrical"],
    ["pH of a neutral solution at 25 °C is…", "7", "0", "14", "1"],
    ["The unit of electric power is the…", "Watt", "Volt", "Ampere", "Ohm"],
    ["DNA is found mainly in the cell's…", "Nucleus", "Cytoplasm", "Membrane", "Vacuole"],
    ["Acceleration due to gravity on Earth is about…", "9.8 m/s²", "1.6 m/s²", "98 m/s²", "0.98 m/s²"],
  ],
};

const ENGLISH: Record<GradeBand, Row[]> = {
  g1: [
    ["Which word rhymes with 'cat'?", "Hat", "Dog", "Cup", "Sun"],
    ["Which is a vowel?", "E", "B", "T", "M"],
    ["Pick the correct spelling.", "Apple", "Aple", "Appel", "Apel"],
    ["The opposite of 'big' is…", "Small", "Tall", "Fat", "Long"],
    ["How many letters are in the word 'TREE'?", "4", "3", "5", "2"],
    ["Which word names an animal?", "Rabbit", "Run", "Red", "Rain"],
  ],
  g3: [
    ["Plural of 'child' is…", "Children", "Childs", "Childes", "Childrens"],
    ["Pick the noun: 'The girl sang a song.'", "Girl", "Sang", "A", "The"],
    ["Opposite of 'brave' is…", "Cowardly", "Bold", "Strong", "Kind"],
    ["Past tense of 'run' is…", "Ran", "Runned", "Running", "Runs"],
    ["A word that means 'very happy'.", "Joyful", "Gloomy", "Angry", "Tired"],
    ["Pick the correct spelling.", "Beautiful", "Beautifull", "Beutiful", "Beatiful"],
  ],
  g5: [
    ["Synonym of 'ancient' is…", "Old", "New", "Modern", "Quick"],
    ["Pick the adjective: 'The tall boy ran fast.'", "Tall", "Boy", "Ran", "Fast"],
    ["Antonym of 'generous' is…", "Selfish", "Kind", "Giving", "Helpful"],
    ["'She ___ to school every day.'", "goes", "go", "going", "gone"],
    ["Pick the adverb: 'He spoke softly.'", "Softly", "He", "Spoke", "None"],
    ["A group of lions is called a…", "Pride", "Herd", "Flock", "School"],
  ],
  g7: [
    ["'As brave as a ___'", "Lion", "Mouse", "Sheep", "Rabbit"],
    ["Pick the preposition: 'The book is on the table.'", "On", "Book", "Is", "Table"],
    ["Meaning of 'benevolent':", "Kind and generous", "Angry", "Lazy", "Clever"],
    ["Passive of 'Ravi wrote a letter':", "A letter was written by Ravi", "Ravi was written a letter", "A letter wrote Ravi", "A letter is writing by Ravi"],
    ["Which is a simile?", "Her smile was like sunshine", "Her smile was sunshine", "She smiled", "The sun smiled"],
    ["Correct spelling:", "Necessary", "Neccessary", "Necesary", "Neccesary"],
  ],
  g9: [
    ["Meaning of 'ubiquitous':", "Found everywhere", "Very rare", "Very large", "Hidden"],
    ["Figure of speech in 'The wind whispered':", "Personification", "Simile", "Hyperbole", "Alliteration"],
    ["Reported: He said, 'I am tired.'", "He said that he was tired", "He said that I am tired", "He says he is tired", "He said he is being tired"],
    ["Antonym of 'transparent':", "Opaque", "Clear", "Glassy", "Bright"],
    ["'Neither the teacher nor the students ___ ready.'", "were", "was", "is", "be"],
    ["One word for 'a person who loves books':", "Bibliophile", "Philanthropist", "Optimist", "Botanist"],
  ],
};

const GK: Row[] = [
  ["What is the capital of India?", "New Delhi", "Mumbai", "Kolkata", "Chennai"],
  ["Which is the national animal of India?", "Tiger", "Lion", "Elephant", "Peacock"],
  ["How many continents are there?", "7", "5", "6", "8"],
  ["Which is the largest ocean?", "Pacific", "Atlantic", "Indian", "Arctic"],
  ["Which is the longest river in India?", "Ganga", "Yamuna", "Godavari", "Narmada"],
  ["How many days are there in a leap year?", "366", "365", "364", "360"],
  ["Who wrote the national anthem of India?", "Rabindranath Tagore", "Bankim Chandra Chatterjee", "Sarojini Naidu", "Premchand"],
  ["Which is the largest planet in our solar system?", "Jupiter", "Saturn", "Earth", "Neptune"],
  ["The Taj Mahal is in which city?", "Agra", "Delhi", "Jaipur", "Lucknow"],
  ["Which is the smallest prime number?", "2", "1", "3", "0"],
  ["Which instrument measures temperature?", "Thermometer", "Barometer", "Speedometer", "Compass"],
  ["Which Indian mission orbited Mars in 2014?", "Mangalyaan", "Chandrayaan-1", "Aditya-L1", "Gaganyaan"],
];

// ── Public API ────────────────────────────────────────────────────────
export function makeQuestion(band: GradeBand, subjects: Subject[]): Question {
  const subject = pickOne(subjects.length ? subjects : (["maths"] as Subject[]));
  if (subject === "maths") return normalise(pickOne(MATHS[band])());
  if (subject === "science") return fromBank("science", SCIENCE[band]);
  if (subject === "english") return fromBank("english", ENGLISH[band]);
  return fromBank("gk", GK);
}

/** Guarantees exactly four distinct options that include the answer. */
function normalise(q: Question): Question {
  const opts = [...new Set(q.options)].filter((o) => o !== q.answer).slice(0, 3);
  let filler = 1;
  while (opts.length < 3) {
    const n = Number(q.answer);
    const v = Number.isFinite(n) ? String(n + filler * 3) : `${q.answer} ${filler}`;
    if (!opts.includes(v) && v !== q.answer) opts.push(v);
    filler++;
  }
  return { ...q, options: shuffled([q.answer, ...opts]) };
}

/** A queue that avoids repeating the same prompt back to back. */
export function questionStream(band: GradeBand, subjects: Subject[]) {
  const recent: string[] = [];
  return () => {
    let q = makeQuestion(band, subjects);
    for (let i = 0; i < 8 && recent.includes(q.prompt); i++) q = makeQuestion(band, subjects);
    recent.push(q.prompt);
    if (recent.length > 12) recent.shift();
    return q;
  };
}
