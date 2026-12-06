/** 3D activities for "Class 5 – Maths" (8 chapters). */
import { choose, game, makeRounds, numOptions, rnd, shuffled, sim, type Round } from "./types";

const distinct = (values: (number | string)[]) => shuffled([...new Set(values.map(String))].slice(0, 4));

/** Roman numeral for 1–3999. */
export function roman(n: number): string {
  const map: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ];
  let out = "";
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}

const indian = (n: number) => n.toLocaleString("en-IN");

function numberRounds(): Round[] {
  return makeRounds(10, (i) => {
    if (i % 3 === 0) {
      const n = rnd(4, 99);
      return { prompt: `Pop the Roman numeral for ${n}`, answer: roman(n), options: distinct([roman(n), roman(n + 1), roman(Math.max(1, n - 1)), roman(n + 10)]) };
    }
    if (i % 3 === 1) {
      const n = rnd(11, 99);
      return { prompt: `What number is ${roman(n)}?`, answer: String(n), options: distinct([n, n + 1, n - 1, n + 10]) };
    }
    const n = rnd(10000, 99999);
    const d = Math.floor(n / 10000);
    return { prompt: `Place value of ${d} in ${indian(n)}?`, answer: indian(d * 10000), options: distinct([indian(d * 10000), indian(d * 1000), indian(d * 100000), String(d)]) };
  });
}

function operationRounds(): Round[] {
  return makeRounds(10, (i) => {
    switch (i % 4) {
      case 0: {
        const a = rnd(10000, 50000);
        const b = rnd(5000, 40000);
        return { prompt: `${indian(a)} + ${indian(b)} = ?`, answer: indian(a + b), options: numOptions(a + b, 3, 1000).map((x) => indian(Number(x))) };
      }
      case 1: {
        const a = rnd(40000, 90000);
        const b = rnd(10000, a - 5000);
        return { prompt: `${indian(a)} − ${indian(b)} = ?`, answer: indian(a - b), options: numOptions(a - b, 3, 1000).map((x) => indian(Number(x))) };
      }
      case 2: {
        const a = rnd(12, 48);
        const b = rnd(11, 25);
        return { prompt: `${a} × ${b} = ?`, answer: String(a * b), options: numOptions(a * b, 3, 20) };
      }
      default: {
        const d = rnd(3, 12);
        const q = rnd(12, 60);
        return { prompt: `${d * q} ÷ ${d} = ?`, answer: String(q), options: numOptions(q, 3, 4) };
      }
    }
  });
}

function fractionRounds(): Round[] {
  return shuffled<Round>([
    { prompt: "1/2 written as a decimal is…", options: ["0.5", "0.2", "1.2"], answer: "0.5" },
    { prompt: "0.25 as a fraction is…", options: ["1/4", "2/5", "1/25"], answer: "1/4" },
    { prompt: "3/10 as a decimal is…", options: ["0.3", "3.10", "0.03"], answer: "0.3" },
    { prompt: "Which is bigger: 0.7 or 0.65?", options: ["0.7", "0.65", "Equal"], answer: "0.7" },
    { prompt: "1/4 + 2/4 = ?", options: ["3/4", "3/8", "2/4"], answer: "3/4" },
    { prompt: "2/3 is equal to…", options: ["4/6", "3/4", "2/6"], answer: "4/6" },
    { prompt: "7/10 − 3/10 = ?", options: ["4/10", "4/0", "10/10"], answer: "4/10" },
    { prompt: "0.5 + 0.25 = ?", options: ["0.75", "0.30", "0.525"], answer: "0.75" },
    { prompt: "Which fraction is a proper fraction?", options: ["3/5", "7/4", "9/2"], answer: "3/5" },
    { prompt: "1 1/2 as an improper fraction is…", options: ["3/2", "2/3", "11/2"], answer: "3/2" },
    { prompt: "₹2.50 means 2 rupees and…", options: ["50 paise", "5 paise", "25 paise"], answer: "50 paise" },
  ]).slice(0, 10);
}

function algebraRounds(): Round[] {
  return makeRounds(10, (i) => {
    const x = rnd(3, 15);
    const a = rnd(2, 12);
    if (i % 3 === 0) return { prompt: `□ + ${a} = ${x + a}.  □ = ?`, answer: String(x), options: numOptions(x, 4, 3) };
    if (i % 3 === 1) return { prompt: `□ × ${a} = ${x * a}.  □ = ?`, answer: String(x), options: numOptions(x, 4, 3) };
    const n = rnd(2, 5);
    return choose(`A pictograph shows ${n} symbols, each = ${a} pencils. How many pencils?`, String(n * a), [String(n + a), String(n * a + a), String(n * a - 1), String(a)], 4);
  });
}

function shapeRounds(): Round[] {
  return shuffled<Round>([
    { prompt: "How many faces does a cube have?", options: ["6", "8", "12", "4"], answer: "6" },
    { prompt: "How many edges does a cuboid have?", options: ["12", "6", "8", "10"], answer: "12" },
    { prompt: "A net of a cube has how many squares?", options: ["6", "4", "8", "5"], answer: "6" },
    { prompt: "Perimeter of a 5 cm square = ?", options: ["20 cm", "25 cm", "10 cm", "15 cm"], answer: "20 cm" },
    { prompt: "Area of a 6 cm × 4 cm rectangle = ?", options: ["24 sq cm", "20 sq cm", "10 sq cm", "48 sq cm"], answer: "24 sq cm" },
    { prompt: "Which solid has no edges?", options: ["Sphere", "Cube", "Pyramid", "Cuboid"], answer: "Sphere" },
    { prompt: "How many corners does a cube have?", options: ["8", "6", "12", "4"], answer: "8" },
    { prompt: "Perimeter of a 7 cm × 3 cm rectangle = ?", options: ["20 cm", "21 cm", "10 cm", "14 cm"], answer: "20 cm" },
    { prompt: "A cone has how many flat faces?", options: ["1", "2", "0", "3"], answer: "1" },
    { prompt: "A square pyramid has how many faces?", options: ["5", "4", "6", "8"], answer: "5" },
    { prompt: "Area of a square with side 9 m = ?", options: ["81 sq m", "36 sq m", "18 sq m", "72 sq m"], answer: "81 sq m" },
  ]).slice(0, 10);
}

function timeMeasureRounds(): Round[] {
  return shuffled<Round>([
    { prompt: "2 hours = ? minutes", options: ["120", "200", "60"], answer: "120" },
    { prompt: "3:00 p.m. in 24-hour time is…", options: ["15:00", "13:00", "03:00"], answer: "15:00" },
    { prompt: "From 9:15 a.m. to 11:45 a.m. is…", options: ["2 h 30 min", "2 h 15 min", "3 h"], answer: "2 h 30 min" },
    { prompt: "1 year = ? days (not a leap year)", options: ["365", "366", "360"], answer: "365" },
    { prompt: "2 km 300 m = ? m", options: ["2300", "2030", "230"], answer: "2300" },
    { prompt: "3.5 kg = ? g", options: ["3500", "350", "3050"], answer: "3500" },
    { prompt: "1 l 250 ml + 750 ml = ?", options: ["2 l", "1 l 900 ml", "1 l"], answer: "2 l" },
    { prompt: "A rope of 12 m cut into 4 equal parts. Each part = ?", options: ["3 m", "4 m", "8 m"], answer: "3 m" },
    { prompt: "90 minutes = ?", options: ["1 h 30 min", "1 h 9 min", "9 h"], answer: "1 h 30 min" },
    { prompt: "Which is heavier: 1500 g or 1 kg 400 g?", options: ["1500 g", "1 kg 400 g", "Equal"], answer: "1500 g" },
    { prompt: "18:30 is the same as…", options: ["6:30 p.m.", "8:30 p.m.", "6:30 a.m."], answer: "6:30 p.m." },
  ]).slice(0, 10);
}

export const MATHS5_ACTIVITIES = [
  // 1 · Numbers
  sim(
    "m5-roman-machine",
    "Roman Numeral Machine",
    "Feed numbers into a machine and watch them come out as Roman numerals.",
    ["Roman numerals", "Number work"],
    ["Tap a number card to drop it into the machine.", "Read the Roman numeral that comes out. Look for I, V, X, L and C.", "Feed 5 numbers to finish."],
    {
      engine: "machine",
      name: "Roman Numeral Machine",
      rule: "Number → Roman numeral",
      pairs: ([4, 9, 14, 19, 24, 40, 49, 90, 99, 100] as const).map((n) => [String(n), roman(n)] as [string, string]),
    },
  ),
  game("m5-number-balloons", "Roman and Big Number Balloons", "Pop the right Roman numeral, number or place value.", ["Roman numerals", "Number work"], {
    engine: "shooter",
    theme: "balloons",
    rounds: numberRounds,
  }),
  // 2 · Four operations
  sim(
    "m5-division-lab",
    "Division and Remainders Lab",
    "Share laddoos equally among plates to see division, quotients and remainders.",
    ["Multiplication and division"],
    ["Choose how many laddoos and plates.", "Press Share and watch the quotient and remainder.", "Finish each sharing task in the list."],
    { engine: "arrays", mode: "divide", tasks: [[32, 4], [35, 6], [30, 7]] },
  ),
  game("m5-operations-run", "Big Number Road Runner", "Run through the gate with the right sum, difference, product or quotient.", ["Addition and subtraction", "Multiplication and division"], {
    engine: "runner",
    theme: "road",
    rounds: operationRounds,
  }),
  // 3 · Fractions and decimals
  sim(
    "m5-fraction-cake",
    "Fraction and Decimal Cake",
    "Cut a 3D cake into equal parts, including tenths, to see fractions and decimals.",
    ["Fractions", "Decimal fractions"],
    ["Choose how many equal parts to cut.", "Tap slices to colour them. Tenths show decimals: 3/10 = 0.3.", "Make every fraction in the list."],
    { engine: "fractions", targets: [[3, 4], [5, 8], [7, 10], [2, 5]] },
  ),
  game("m5-fraction-catch", "Fraction and Decimal Catch", "Catch the fruit with the right fraction or decimal.", ["Fractions", "Decimal fractions"], { engine: "catch", rounds: fractionRounds }),
  // 4 · Angles and circles
  sim(
    "m5-angle-clock",
    "Angle Clock",
    "Turn the hands of a 3D clock to make right, straight, acute and obtuse angles.",
    ["Angles", "Circles"],
    [
      "The two hands make an angle. A full turn is 360°.",
      "3:00 makes a right angle (90°), 6:00 a straight angle (180°), 1:00 an acute angle and 4:00 an obtuse angle.",
      "Set every time in the list.",
    ],
    { engine: "clock", targets: [[3, 0], [6, 0], [1, 0], [4, 0]] },
  ),
  game("m5-angle-sorter", "Angle Sorter", "Sort each angle into acute, right or obtuse.", ["Angles"], {
    engine: "sorter",
    prompt: "Is this angle acute, right or obtuse?",
    bins: ["Acute", "Right", "Obtuse"],
    items: [
      { label: "30°", bin: "Acute" },
      { label: "45°", bin: "Acute" },
      { label: "60°", bin: "Acute" },
      { label: "89°", bin: "Acute" },
      { label: "90°", bin: "Right" },
      { label: "corner of a page", bin: "Right" },
      { label: "3 o'clock hands", bin: "Right" },
      { label: "100°", bin: "Obtuse" },
      { label: "120°", bin: "Obtuse" },
      { label: "150°", bin: "Obtuse" },
      { label: "4 o'clock hands", bin: "Obtuse" },
      { label: "1 o'clock hands", bin: "Acute" },
    ],
  }),
  // 5 · Multiples, factors, patterns
  sim(
    "m5-multiples-frog",
    "Multiples Frog",
    "Hop along a 3D number line to find multiples and common multiples.",
    ["Multiples and factors", "Patterns"],
    ["Choose a start number and hop size.", "Every number the frog lands on is a multiple of the hop size.", "Finish every hop task in the list."],
    {
      engine: "hopper",
      max: 60,
      steps: [3, 4, 6, 9],
      tasks: [
        { label: "Hop in 3s from 0 to 30", start: 0, step: 3, target: 30 },
        { label: "Hop in 4s from 0 to 36", start: 0, step: 4, target: 36 },
        { label: "Hop in 6s from 0 to 60", start: 0, step: 6, target: 60 },
      ],
    },
  ),
  game("m5-prime-quest", "Prime Number Island", "Walk the island and collect only the prime numbers.", ["Multiples and factors"], {
    engine: "quest",
    rule: "Collect the prime numbers",
    pool: () => ({ good: ["2", "3", "5", "7", "11", "13", "17", "19", "23", "29"], bad: ["4", "6", "8", "9", "10", "12", "15", "21"] }),
  }),
  // 6 · Time and measurement
  sim(
    "m5-measure-lab",
    "Measurement Lab",
    "Weigh, pour and measure in 3D, then convert between units.",
    ["Measuring time", "Problems on measurement"],
    ["Choose a tool at the top.", "Balance: add weights. Jug: pour water. Ruler: slide the marker.", "Finish the task for every tool."],
    { engine: "measure", tools: ["balance", "jug", "ruler"] },
  ),
  game("m5-time-river", "Time and Measure River", "Row through the gate with the right time or measurement.", ["Measuring time", "Problems on measurement"], {
    engine: "runner",
    theme: "river",
    rounds: timeMeasureRounds,
  }),
  // 7 · Perimeter, area, 3D shapes
  sim(
    "m5-area-builder",
    "Area and Perimeter Builder",
    "Lay tiles to make shapes and watch the fence count the perimeter.",
    ["Perimeter and area"],
    ["Tap squares to lay tiles.", "Area counts the tiles; perimeter counts the fence pieces.", "Make every shape in the list."],
    { engine: "area", targets: [{ area: 12, perimeter: 14 }, { area: 16, perimeter: 16 }, { area: 10, perimeter: 14 }] },
  ),
  game("m5-shape-planets", "Shape and Area Planets", "Zap the planet with the right face, edge, perimeter or area.", ["Perimeter and area", "Three dimensional objects and nets"], {
    engine: "shooter",
    theme: "space",
    rounds: shapeRounds,
  }),
  // 8 · Pictographs and algebra
  sim(
    "m5-pictograph-builder",
    "Class Survey Graph",
    "Count items in a 3D scene and build a graph from your counts.",
    ["Pictographs"],
    ["Count each kind of item.", "Use + and − to set each bar.", "When all bars are right, answer the question."],
    {
      engine: "graph",
      title: "Our class library and snacks",
      categories: [
        { label: "Books", model: "book", count: 8 },
        { label: "Apples", model: "apple", count: 5 },
        { label: "Pencils", model: "pencil", count: 6 },
        { label: "Stars", model: "star", count: 3 },
      ],
      question: { prompt: "How many more books than apples?", options: ["3", "13", "5"], answer: "3" },
    },
  ),
  game("m5-algebra-fishing", "Missing Number Fishing", "Catch the fish with the missing number or the pictograph total.", ["Preparation for algebra", "Pictographs"], {
    engine: "shooter",
    theme: "fish",
    rounds: algebraRounds,
  }),
];

