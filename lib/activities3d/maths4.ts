/** 3D activities for "Class 4 – Maths" (5 chapters). */
import { game, makeRounds, numberName, numOptions, pickOne, rnd, shuffled, sim, type Round, type StackRound } from "./types";

const distinct = (values: (number | string)[]) => shuffled([...new Set(values.map(String))].slice(0, 4));

function fourDigitRounds(): Round[] {
  return makeRounds(10, (i) => {
    const n = rnd(1001, 9999);
    const th = Math.floor(n / 1000);
    switch (i % 4) {
      case 0:
        return { prompt: `Pop ${numberName(n)}`, answer: String(n), options: distinct([n, n + 100, n + 1000 <= 9999 ? n + 1000 : n - 1000, n + 10]) };
      case 1:
        return { prompt: `Place value of ${th} in ${n}?`, answer: String(th * 1000), options: distinct([th * 1000, th * 100, th, th * 10]) };
      case 2: {
        const a = [n, rnd(1001, 9999), rnd(1001, 9999), rnd(1001, 9999)];
        return { prompt: "Pop the smallest number", answer: String(Math.min(...a)), options: distinct(a) };
      }
      default: {
        const r = Math.round(n / 10) * 10;
        return { prompt: `${n} rounded to the nearest 10 is…`, answer: String(r), options: distinct([r, r + 10, r - 10, Math.round(n / 100) * 100]) };
      }
    }
  });
}

function addSubFracRounds(): Round[] {
  return makeRounds(10, (i) => {
    if (i % 3 === 0) {
      const a = rnd(1200, 5600);
      const b = rnd(1100, 3900);
      return { prompt: `${a} + ${b} = ?`, answer: String(a + b), options: numOptions(a + b, 3, 100) };
    }
    if (i % 3 === 1) {
      const a = rnd(4000, 9800);
      const b = rnd(1100, a - 500);
      return { prompt: `${a} − ${b} = ?`, answer: String(a - b), options: numOptions(a - b, 3, 100) };
    }
    return pickOne<Round>([
      { prompt: "Which is bigger: 1/2 or 1/4?", options: ["1/2", "1/4", "Equal"], answer: "1/2" },
      { prompt: "1/2 of 40 = ?", options: ["20", "10", "80"], answer: "20" },
      { prompt: "2/4 is the same as…", options: ["1/2", "1/4", "2/2"], answer: "1/2" },
      { prompt: "1/4 of 100 = ?", options: ["25", "50", "4"], answer: "25" },
      { prompt: "3/6 is the same as…", options: ["1/2", "1/3", "3/3"], answer: "1/2" },
      { prompt: "Which is smaller: 1/3 or 1/5?", options: ["1/5", "1/3", "Equal"], answer: "1/5" },
    ]);
  });
}

function conversionRounds(): Round[] {
  return shuffled<Round>([
    { prompt: "1 kilometre = ? metres", options: ["1000", "100", "10"], answer: "1000" },
    { prompt: "3 kg = ? grams", options: ["3000", "300", "30"], answer: "3000" },
    { prompt: "2 litres 500 ml = ? ml", options: ["2500", "250", "2050"], answer: "2500" },
    { prompt: "150 cm = ? m and ? cm", options: ["1 m 50 cm", "15 m", "1 m 5 cm"], answer: "1 m 50 cm" },
    { prompt: "Which is longest?", options: ["1 km", "900 m", "99 m"], answer: "1 km" },
    { prompt: "750 g + 250 g = ?", options: ["1 kg", "500 g", "1 kg 500 g"], answer: "1 kg" },
    { prompt: "Bar graph: Mango 8, Apple 5. How many more mangoes?", options: ["3", "13", "5"], answer: "3" },
    { prompt: "Bar graph: 4, 7, 2. Which number is the tallest bar?", options: ["7", "4", "2"], answer: "7" },
    { prompt: "A bucket holds about…", options: ["10 litres", "10 ml", "1000 litres"], answer: "10 litres" },
    { prompt: "Half a litre = ? ml", options: ["500", "50", "250"], answer: "500" },
    { prompt: "A tally of |||| |||| means…", options: ["10", "8", "9"], answer: "10" },
  ]).slice(0, 10);
}

const TIMES = [
  ["6:45 a.m.", "7:30 a.m.", "9:15 a.m.", "11:00 a.m."],
  ["1:00 p.m.", "2:30 p.m.", "4:15 p.m.", "6:45 p.m."],
  ["8:05 a.m.", "8:20 a.m.", "8:50 a.m.", "9:10 a.m."],
];
function timePatternRounds(): StackRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    if (i % 3 === 0) {
      const t = pickOne(TIMES);
      return { prompt: "Put the times in order, earliest first", sequence: t };
    }
    if (i % 3 === 1) {
      const a = rnd(2, 5);
      return { prompt: `Continue the doubling pattern: ${a}, ${a * 2}, ${a * 4}, …`, sequence: [a * 8, a * 16, a * 32].map(String), extras: [String(a * 8 + a)] };
    }
    const step = pickOne([25, 50, 11, 9]);
    const start = rnd(10, 60);
    return {
      prompt: `Continue the pattern: ${start}, ${start + step}, ${start + 2 * step}, …`,
      sequence: [3, 4, 5].map((k) => String(start + k * step)),
      extras: [String(start + 3 * step + 10)],
    };
  });
}

export const MATHS4_ACTIVITIES = [
  // 1 · Numbers and shapes
  sim(
    "m4-thousands-blocks",
    "Thousands Block Builder",
    "Build 4-digit numbers with 3D thousands cubes, hundreds flats, tens rods and ones.",
    ["Playing with numbers"],
    ["Use + and − to add blocks of each place.", "Read the number, its expanded form and its name.", "Build each target number and make one trade."],
    { engine: "blocks", places: 4, targets: [1234, 3050, 2408] },
  ),
  game("m4-big-number-pop", "Big Number Balloons", "Pop the balloon with the right 4-digit number, place value or rounding.", ["Playing with numbers"], { engine: "shooter", theme: "balloons", rounds: fourDigitRounds }),
  // 2 · Add, subtract, fractions
  sim(
    "m4-fraction-cake",
    "Equal Fraction Cake",
    "Slice a 3D cake to discover equivalent fractions like 2/4 = 1/2.",
    ["Fractions"],
    ["Choose how many equal parts to cut.", "Tap slices to colour them. Watch for 'the same as'.", "Make every fraction in the list."],
    { engine: "fractions", targets: [[2, 4], [3, 6], [2, 3], [5, 8]] },
  ),
  game("m4-add-sub-run", "4-Digit Road Runner", "Run through the gate with the right sum, difference or fraction.", ["Addition and subtraction", "Fractions"], {
    engine: "runner",
    theme: "road",
    rounds: addSubFracRounds,
  }),
  // 3 · Measurement and data
  sim(
    "m4-graph-builder",
    "Fair Stall Graph",
    "Count items on a 3D stall and build a bar graph from your counts.",
    ["Data handling"],
    ["Count each kind of item on the stall.", "Use + and − to make each bar the right height.", "When all bars are right, answer the question."],
    {
      engine: "graph",
      title: "School fair stall",
      categories: [
        { label: "Apples", model: "apple", count: 6 },
        { label: "Mangoes", model: "mango", count: 4 },
        { label: "Books", model: "book", count: 7 },
        { label: "Cars", model: "car", count: 3 },
      ],
      question: { prompt: "Which item is there the most of?", options: ["Books", "Apples", "Cars"], answer: "Books" },
    },
  ),
  game("m4-measure-catch", "Measure and Data Catch", "Catch the right conversion or graph answer.", ["Length and weight", "Volume and capacity", "Data handling"], { engine: "catch", rounds: conversionRounds }),
  // 4 · Maps, multiplication, division
  sim(
    "m4-array-builder",
    "Multiplication Arrays",
    "Build big 3D arrays and see why 6 × 7 = 7 × 6.",
    ["Multiplication", "Division"],
    ["Set the rows and how many in each row.", "Read the multiplication and the repeated addition.", "Make each array in the list, then turn one around."],
    { engine: "arrays", mode: "multiply", tasks: [[6, 7], [8, 4], [9, 9]] },
  ),
  game("m4-multiples-quest", "Multiples Island", "Walk the island and collect only multiples of 7.", ["Multiplication", "Division"], {
    engine: "quest",
    rule: "Collect multiples of 7",
    pool: () => ({ good: ["7", "14", "21", "28", "35", "42", "49", "56", "63", "70"], bad: ["15", "24", "36", "50", "22", "45", "58", "17"] }),
  }),
  // 5 · Symmetry, perimeter, area, time
  sim(
    "m4-area-perimeter",
    "Area and Perimeter Builder",
    "Lay 3D tiles and watch the fence: area counts tiles, perimeter counts fence pieces.",
    ["Perimeter and area", "Symmetry"],
    ["Tap squares to lay tiles.", "Read the area and the perimeter.", "Make every shape in the list."],
    { engine: "area", targets: [{ area: 6 }, { area: 12, perimeter: 14 }, { area: 9, perimeter: 12 }] },
  ),
  game("m4-time-pattern-builder", "Time and Pattern Builder", "Order times of the day and continue number patterns.", ["Measurement of time", "Patterns"], { engine: "stacker", rounds: timePatternRounds }),
];
