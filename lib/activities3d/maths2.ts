/** 3D activities for "Class 2 – Maths" (8 chapters). */
import { choose, game, makeRounds, numberName, numOptions, pickOne, rnd, shuffled, sim, type Round, type StackRound } from "./types";

function numberNameRounds(): Round[] {
  return makeRounds(10, (i) => {
    const n = rnd(11, 99);
    if (i % 2 === 0) return { prompt: `Pop the number ${numberName(n)}`, answer: String(n), options: numOptions(n, 4, 9) };
    const wrong = numOptions(n, 4, 9).filter((x) => x !== String(n));
    return { prompt: `Pop the name of ${n}`, answer: numberName(n), options: shuffled([numberName(n), ...wrong.map((w) => numberName(Number(w)))]) };
  });
}

/** First 3 distinct values (answer first), shuffled, as strings. */
function distinct(values: number[]): string[] {
  return shuffled([...new Set(values)].slice(0, 3).map(String));
}

function placeValueRounds(): Round[] {
  return makeRounds(10, (i) => {
    const n = rnd(21, 98);
    const t = Math.floor(n / 10);
    const o = n % 10;
    switch (i % 4) {
      case 0:
        return { prompt: `How many tens are in ${n}?`, answer: String(t), options: shuffled([String(t), String(o === t ? (t + 1) % 10 : o), String(n)]) };
      case 1:
        return { prompt: `What is the place value of ${t} in ${n}?`, answer: String(t * 10), options: shuffled([String(t * 10), String(t), String(t * 100)]) };
      case 2: {
        let m = rnd(21, 98);
        while (m === n) m = rnd(21, 98);
        return { prompt: `Which number is bigger: ${n} or ${m}?`, answer: String(Math.max(n, m)), options: shuffled([String(n), String(m), "They are equal"]) };
      }
      default:
        return { prompt: `${t} tens and ${o} ones make…`, answer: String(n), options: distinct([n, o * 10 + t, t + o, n + 10, n - 1]) };
    }
  });
}

function orderRounds(): StackRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    if (i % 3 === 2) {
      const step = pickOne([2, 5, 10]);
      const start = step * rnd(1, 4);
      const seq = [start + step * 3, start + step * 4, start + step * 5].map(String);
      return { prompt: `Continue the pattern: ${start}, ${start + step}, ${start + step * 2}, …`, sequence: seq, extras: [String(start + step * 3 + 1)] };
    }
    const set = new Set<number>();
    while (set.size < 4) set.add(rnd(10, 99));
    const nums = [...set].sort((a, b) => a - b);
    const asc = i % 3 === 0;
    return { prompt: asc ? "Put the numbers in ascending order (smallest first)" : "Put the numbers in descending order (biggest first)", sequence: (asc ? nums : nums.reverse()).map(String) };
  });
}

function sumRounds(): Round[] {
  return makeRounds(10, (i) => {
    if (i % 3 === 0) {
      const a = rnd(10, 60);
      const b = rnd(1, 9 - (a % 10)) + 10 * rnd(0, Math.min(3, 8 - Math.floor(a / 10)));
      return { prompt: `${a} + ${b} = ?`, answer: String(a + b), options: numOptions(a + b, 3, 10) };
    }
    if (i % 3 === 1) {
      const a = rnd(30, 99);
      const b = rnd(1, a % 10 || 1) + 10 * rnd(0, Math.floor(a / 10) - 2);
      return { prompt: `${a} − ${b} = ?`, answer: String(a - b), options: numOptions(a - b, 3, 10) };
    }
    const a = rnd(5, 20);
    const b = rnd(3, 9);
    return { prompt: `If ${a} + ${b} = ${a + b}, then ${a + b} − ${b} = ?`, answer: String(a), options: numOptions(a, 3, 4) };
  });
}

function timesRounds(): Round[] {
  return makeRounds(10, (i) => {
    const a = pickOne([2, 3, 4, 5, 10]);
    const b = rnd(2, 10);
    if (i % 3 === 0) return { prompt: `${a} × ${b} = ?`, answer: String(a * b), options: numOptions(a * b, 4, 6) };
    if (i % 3 === 1) return { prompt: `${b} groups of ${a} make…`, answer: String(a * b), options: numOptions(a * b, 4, 6) };
    const c = rnd(3, 5);
    return choose(`${Array(c).fill(a).join(" + ")} is the same as…`, `${c} × ${a}`, [`${a} × ${a}`, `${c} + ${a}`, `${c + 1} × ${a}`, `${c} × ${a + 1}`], 4);
  });
}

function carryRounds(): Round[] {
  return makeRounds(10, (i) => {
    if (i % 3 === 0) {
      const a = rnd(15, 59);
      const b = rnd(10 - (a % 10), 9) + 10 * rnd(1, 3);
      return { prompt: `Add with carry: ${a} + ${b} = ?`, answer: String(a + b), options: numOptions(a + b, 3, 10) };
    }
    if (i % 3 === 1) {
      const a = rnd(41, 98);
      const b = 10 * rnd(1, Math.floor(a / 10) - 2) + rnd((a % 10) + 1, 9);
      return { prompt: `Subtract by untying a ten: ${a} − ${b} = ?`, answer: String(a - b), options: numOptions(a - b, 3, 10) };
    }
    const k = rnd(2, 5);
    const q = rnd(2, 6);
    return { prompt: `${k * q} sweets shared equally by ${k} children. Each gets…`, answer: String(q), options: numOptions(q, 3, 3) };
  });
}

const HALF = ["1:30", "2:30", "3:30", "4:30", "5:30", "6:30", "7:30", "8:30", "9:30", "10:30", "11:30", "12:30"];
const NOT_HALF = ["1:00", "3:00", "5:00", "6:00", "8:00", "9:00", "11:00", "2:15", "4:45", "7:00"];

export const MATHS2_ACTIVITIES = [
  // 1 · Numbers and shapes
  sim(
    "m2-shape-lab",
    "3D Shape Lab",
    "Spin real 3D shapes and find their faces, edges and corners.",
    ["Geometrical shapes"],
    ["Pick a shape to see it spin in 3D. Drag to turn it yourself.", "Switch on Edges and Corners to count them.", "Look at every shape to finish."],
    { engine: "shapes", shapes: ["cube", "cuboid", "sphere", "cylinder", "cone"] },
  ),
  game("m2-number-balloons", "Number Name Balloons", "Pop the balloon that matches a number or its name.", ["Number and number names"], { engine: "shooter", theme: "balloons", rounds: numberNameRounds }),
  // 2 · Place value
  sim(
    "m2-tens-ones-blocks",
    "Tens and Ones Blocks",
    "Build numbers with 3D tens rods and unit cubes, and trade 10 ones for a ten.",
    ["Units and tens", "Face value and place value"],
    ["Use + and − to add tens rods and ones cubes.", "Read the number, its expanded form and its name.", "Build every target number and make one trade."],
    { engine: "blocks", places: 2, targets: [34, 70, 58] },
  ),
  game("m2-place-value-run", "Place Value Runner", "Run through the gate with the right tens, place value or bigger number.", ["Units and tens", "Face value and place value", "Comparing numbers"], {
    engine: "runner",
    theme: "road",
    rounds: placeValueRounds,
  }),
  // 3 · Ordering and counting
  sim(
    "m2-skip-frog",
    "Skip-Counting Frog",
    "Help the frog hop along a 3D number line in 2s, 5s and 10s.",
    ["Counting in steps", "Patterns"],
    ["Choose a start number and a hop size.", "Press Hop and say each number the frog lands on.", "Finish every hop task in the list."],
    {
      engine: "hopper",
      max: 50,
      steps: [2, 5, 10],
      tasks: [
        { label: "Hop in 2s from 0 to 20", start: 0, step: 2, target: 20 },
        { label: "Hop in 5s from 0 to 50", start: 0, step: 5, target: 50 },
        { label: "Hop in 10s from 5 to 45", start: 5, step: 10, target: 45 },
      ],
    },
  ),
  game("m2-order-builder", "Number Order Builder", "Put numbers in ascending or descending order and continue patterns.", ["Ascending and descending order", "Patterns"], {
    engine: "stacker",
    rounds: orderRounds,
  }),
  // 4 · Addition and subtraction
  sim(
    "m2-add-ten-machine",
    "Add-10 Machine",
    "Feed numbers into the machine and discover the add-10 pattern.",
    ["Addition", "Addition–subtraction correlation"],
    ["Tap a number card to drop it into the machine.", "See what comes out. Which digit changes?", "Feed 5 numbers to finish."],
    {
      engine: "machine",
      name: "Add 10 Machine",
      rule: "Add 10",
      pairs: [
        ["23", "33"],
        ["45", "55"],
        ["8", "18"],
        ["67", "77"],
        ["30", "40"],
        ["52", "62"],
        ["79", "89"],
        ["14", "24"],
      ],
    },
  ),
  game("m2-sum-catch", "Sum Catch", "Catch the fruit with the right sum or difference.", ["Addition", "Subtraction", "Addition–subtraction correlation"], { engine: "catch", rounds: sumRounds }),
  // 5 · Multiplication
  sim(
    "m2-array-garden",
    "Array Garden",
    "Plant rows of fruit to see multiplication as equal groups.",
    ["Multiplication", "Use of multiplication"],
    ["Set the number of rows and how many in each row.", "Read the multiplication and the repeated addition.", "Make each array in the list, then turn one around."],
    { engine: "arrays", mode: "multiply", tasks: [[2, 3], [4, 5], [3, 10]] },
  ),
  game("m2-times-rockets", "Times Table Planets", "Fly through space and zap the planet with the right product.", ["Multiplication"], { engine: "shooter", theme: "space", rounds: timesRounds }),
  // 6 · Measurement and shapes
  sim(
    "m2-measure-lab",
    "Measure Lab",
    "Use a 3D ruler, balance and measuring jug.",
    ["Measurements"],
    ["Choose a tool at the top.", "Ruler: slide the marker. Balance: add weights. Jug: pour water.", "Finish the task for every tool."],
    { engine: "measure", tools: ["ruler", "balance", "jug"] },
  ),
  game("m2-unit-sorter", "Unit Sorter", "Send each thing to the unit you would measure it in.", ["Measurements"], {
    engine: "sorter",
    prompt: "Which unit would you use to measure it?",
    bins: ["cm", "m", "kg", "litre"],
    items: [
      { label: "length of a pencil", bin: "cm" },
      { label: "height of a door", bin: "m" },
      { label: "weight of a rice bag", bin: "kg" },
      { label: "water in a bucket", bin: "litre" },
      { label: "length of an eraser", bin: "cm" },
      { label: "length of a classroom", bin: "m" },
      { label: "weight of a watermelon", bin: "kg" },
      { label: "milk in a jug", bin: "litre" },
      { label: "width of a book", bin: "cm" },
      { label: "height of a tree", bin: "m" },
      { label: "weight of a pumpkin", bin: "kg" },
      { label: "juice in a bottle", bin: "litre" },
    ],
  }),
  // 7 · Carry, borrow and division
  sim(
    "m2-sharing-plates",
    "Sharing Plates",
    "Share laddoos equally on plates and see division happen.",
    ["Division"],
    ["Choose how many laddoos and how many plates.", "Press Share and watch one go to each plate in turn.", "Finish each sharing task in the list."],
    { engine: "arrays", mode: "divide", tasks: [[12, 3], [20, 4], [15, 2]] },
  ),
  game("m2-carry-borrow-river", "Carry and Borrow River", "Row your boat through the gate with the right answer.", ["Addition with carry-over", "Subtraction by untying a ten", "Division"], {
    engine: "runner",
    theme: "river",
    rounds: carryRounds,
  }),
  // 8 · Data, time and fun
  sim(
    "m2-clock-lab",
    "Clock Lab",
    "Turn the hands of a 3D clock to show hours and half hours.",
    ["Measuring time"],
    ["Drag the long minute hand, or use the buttons.", "Read the time in numbers and in words.", "Set the clock to every time in the list."],
    { engine: "clock", targets: [[3, 0], [7, 30], [10, 0], [1, 30]] },
  ),
  game("m2-half-past-quest", "Half-Past Island", "Walk the island and collect only the half-past times.", ["Measuring time"], {
    engine: "quest",
    rule: "Collect the half-past times (like 4:30)",
    pool: () => ({ good: HALF, bad: NOT_HALF }),
  }),
];
