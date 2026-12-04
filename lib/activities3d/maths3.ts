/** 3D activities for "Class 3 – Maths" (7 chapters). */
import { game, makeRounds, numberName, numOptions, pickOne, rnd, shuffled, sim, type Round, type StackRound } from "./types";

const distinct = (values: (number | string)[]) => shuffled([...new Set(values.map(String))].slice(0, 4));

function bigNumberRounds(): Round[] {
  return makeRounds(10, (i) => {
    const n = rnd(101, 999);
    const h = Math.floor(n / 100);
    switch (i % 4) {
      case 0:
        return { prompt: `Pop the number ${numberName(n)}`, answer: String(n), options: distinct([n, n + 10, n - 100 > 99 ? n - 100 : n + 100, Number(String(n).split("").reverse().join("")) || n + 1]) };
      case 1:
        return { prompt: `Place value of ${h} in ${n}?`, answer: String(h * 100), options: distinct([h * 100, h, h * 10, h * 1000]) };
      case 2: {
        const a = shuffled([n, rnd(101, 999), rnd(101, 999), rnd(101, 999)]);
        return { prompt: "Pop the greatest number", answer: String(Math.max(...a)), options: distinct(a) };
      }
      default:
        return { prompt: `What comes just after ${n}?`, answer: String(n + 1), options: distinct([n + 1, n - 1, n + 10, n + 100]) };
    }
  });
}

function addSubFractionRounds(): Round[] {
  return makeRounds(10, (i) => {
    if (i % 3 === 0) {
      const a = rnd(120, 560);
      const b = rnd(110, 420);
      return { prompt: `${a} + ${b} = ?`, answer: String(a + b), options: numOptions(a + b, 3, 20) };
    }
    if (i % 3 === 1) {
      const a = rnd(400, 950);
      const b = rnd(110, a - 100);
      return { prompt: `${a} − ${b} = ?`, answer: String(a - b), options: numOptions(a - b, 3, 20) };
    }
    return pickOne<Round>([
      { prompt: "Half of 18 = ?", options: ["9", "6", "8"], answer: "9" },
      { prompt: "A roti is cut into 4 equal parts. One part is…", options: ["1/4", "1/2", "4/1"], answer: "1/4" },
      { prompt: "Which is bigger: 1/2 or 1/4?", options: ["1/2", "1/4", "They are equal"], answer: "1/2" },
      { prompt: "One quarter of 20 = ?", options: ["5", "4", "10"], answer: "5" },
      { prompt: "3 out of 4 equal parts coloured is…", options: ["3/4", "4/3", "1/3"], answer: "3/4" },
    ]);
  });
}

function measureRounds(): Round[] {
  return shuffled<Round>([
    { prompt: "1 metre = ? centimetres", options: ["100", "10", "1000"], answer: "100" },
    { prompt: "1 kilogram = ? grams", options: ["1000", "100", "10"], answer: "1000" },
    { prompt: "1 litre = ? millilitres", options: ["1000", "100", "500"], answer: "1000" },
    { prompt: "2 metres = ? centimetres", options: ["200", "20", "2000"], answer: "200" },
    { prompt: "Half a kilogram = ? grams", options: ["500", "50", "250"], answer: "500" },
    { prompt: "Which is longer?", options: ["1 metre", "90 cm", "50 cm"], answer: "1 metre" },
    { prompt: "Which holds more?", options: ["2 litres", "900 ml", "1 litre"], answer: "2 litres" },
    { prompt: "Tally |||| | means…", options: ["6", "5", "4"], answer: "6" },
    { prompt: "Which unit for the weight of a bag of potatoes?", options: ["kg", "cm", "litre"], answer: "kg" },
    { prompt: "250 ml + 250 ml = ?", options: ["500 ml", "1 litre", "250 ml"], answer: "500 ml" },
    { prompt: "Which is heavier: 1 kg of cotton or 1 kg of iron?", options: ["Both are equal", "Iron", "Cotton"], answer: "Both are equal" },
  ]).slice(0, 10);
}

function divisionRounds(): Round[] {
  return makeRounds(10, (i) => {
    const d = rnd(2, 9);
    const q = rnd(2, 10);
    if (i % 3 === 0) return { prompt: `${d * q} ÷ ${d} = ?`, answer: String(q), options: numOptions(q, 4, 3) };
    if (i % 3 === 1) return { prompt: `Share ${d * q} fish among ${d} nets equally. Each net gets…`, answer: String(q), options: numOptions(q, 4, 3) };
    return { prompt: `How many groups of ${d} are in ${d * q}?`, answer: String(q), options: numOptions(q, 4, 3) };
  });
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function patternRounds(): StackRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    if (i % 3 === 0) {
      const s = rnd(0, 3);
      return { prompt: `Put the days in order, starting with ${DAYS[s]}`, sequence: DAYS.slice(s, s + 4), extras: [DAYS[(s + 5) % 7]!] };
    }
    if (i % 3 === 1) {
      const s = rnd(0, 7);
      return { prompt: `Put the months in order, starting with ${MONTHS[s]}`, sequence: MONTHS.slice(s, s + 4).map((m) => m.slice(0, 3)), extras: [MONTHS[(s + 6) % 12]!.slice(0, 3)] };
    }
    const step = pickOne([3, 4, 5, 25, -2]);
    const start = step > 0 ? rnd(1, 10) : rnd(30, 40);
    const seq = [3, 4, 5].map((k) => String(start + step * k));
    return {
      prompt: `Continue the pattern: ${start}, ${start + step}, ${start + step * 2}, …`,
      sequence: seq,
      extras: [String(start + step * 3 + (step > 0 ? 1 : -1))],
    };
  });
}

export const MATHS3_ACTIVITIES = [
  // 1 · Shapes and numbers
  sim(
    "m3-solid-shapes",
    "Solid Shapes Studio",
    "Turn 3D solids, switch on edges and corners and count them.",
    ["Find shapes around us"],
    ["Pick a solid and drag to turn it.", "Switch on Edges and Corners and count them.", "Look at every solid to finish."],
    { engine: "shapes", shapes: ["cube", "cuboid", "cylinder", "cone", "sphere", "pyramid"] },
  ),
  game("m3-number-balloons", "Big Number Balloons", "Pop the balloon with the right 3-digit number.", ["Play with numbers"], { engine: "shooter", theme: "balloons", rounds: bigNumberRounds }),
  // 2 · Add, subtract, fractions
  sim(
    "m3-fraction-cake",
    "Fraction Cake",
    "Cut a 3D cake into equal parts and colour slices to make fractions.",
    ["Fractions"],
    ["Choose how many equal parts to cut the cake into.", "Tap slices to colour them and read the fraction.", "Make every fraction in the list."],
    { engine: "fractions", targets: [[1, 2], [1, 4], [3, 4], [1, 3]] },
  ),
  game("m3-add-sub-run", "Sum Road Runner", "Run through the gate with the right sum, difference or fraction.", ["Addition and subtraction", "Fractions"], {
    engine: "runner",
    theme: "road",
    rounds: addSubFractionRounds,
  }),
  // 3 · Measurement and data
  sim(
    "m3-measure-lab",
    "Measure Lab",
    "Weigh on a balance, pour into a jug and measure with a ruler, in 3D.",
    ["Length and weight", "Volume and capacity"],
    ["Choose a tool at the top.", "Balance: add weights. Jug: pour water. Ruler: slide the marker.", "Finish the task for every tool."],
    { engine: "measure", tools: ["balance", "jug", "ruler"] },
  ),
  game("m3-measure-catch", "Measure Catch", "Catch the fruit with the right measurement or tally.", ["Length and weight", "Volume and capacity", "Data handling"], { engine: "catch", rounds: measureRounds }),
  // 4 · Maps and multiplication
  sim(
    "m3-village-map",
    "Village Map Explorer",
    "Explore a 3D village map with a compass and find places by direction.",
    ["Notion of maps"],
    ["N is north, S is south, E is east and W is west. The compass is at the crossroads.", "Tap each place to hear where it is.", "Visit every place on the map."],
    {
      engine: "explore",
      scene: "map",
      hotspots: [
        { model: "school", label: "School", info: "The school is to the north of the crossroads.", pos: [1.9, -4.4] },
        { model: "shop", label: "Market", info: "The market is to the east of the crossroads, on the right.", pos: [4.6, 1.8] },
        { model: "hospital", label: "Hospital", info: "The hospital is to the west of the crossroads, on the left.", pos: [-4.6, -1.8] },
        { model: "temple", label: "Temple", info: "The temple is in the north-west, near the school road.", pos: [-2.2, -4.2] },
        { model: "well", label: "Well", info: "The well is in the south-east, below the market.", pos: [2.6, 4] },
        { model: "pond", label: "Pond", info: "The pond is in the south-west, near the bottom of the map.", pos: [-2.8, 3.8] },
      ],
    },
  ),
  game("m3-times-quest", "Times Table Island", "Walk the island and collect the answers in the 6 times table.", ["Multiplication"], {
    engine: "quest",
    rule: "Collect numbers in the 6 times table",
    pool: () => ({ good: ["6", "12", "18", "24", "30", "36", "42", "48", "54", "60"], bad: ["16", "26", "34", "44", "50", "58", "15", "40"] }),
  }),
  // 5 · Division
  sim(
    "m3-sharing-lab",
    "Fair Share Lab",
    "Share laddoos equally among plates and spot the remainder.",
    ["Division"],
    ["Choose the number of laddoos and plates.", "Press Share and watch the equal sharing.", "Finish each sharing task. One has a remainder!"],
    { engine: "arrays", mode: "divide", tasks: [[24, 4], [18, 3], [25, 4]] },
  ),
  game("m3-division-fishing", "Division Fishing", "Tap the fish with the right quotient to catch it.", ["Division"], { engine: "shooter", theme: "fish", rounds: divisionRounds }),
  // 6 · Shapes and symmetry
  sim(
    "m3-mirror-studio",
    "Mirror Studio",
    "Paint tiles and watch the mirror line make a symmetrical pattern.",
    ["Fun with shapes", "Symmetry"],
    ["Pick a colour and tap tiles to paint them.", "Watch the mirror copy each tile. Try a sideways mirror too.", "Finish a mirror challenge without the mirror."],
    { engine: "symmetry" },
  ),
  game("m3-symmetry-sorter", "Symmetry Sorter", "Does the letter have a line of symmetry? Sort it!", ["Symmetry"], {
    engine: "sorter",
    prompt: "Does this capital letter have a line of symmetry?",
    bins: ["Symmetric", "Not symmetric"],
    items: [
      ...["A", "B", "C", "D", "E", "H", "M", "O", "T", "U", "W", "X"].map((l) => ({ label: l, bin: "Symmetric" })),
      ...["F", "G", "J", "L", "N", "P", "R", "S", "Z"].map((l) => ({ label: l, bin: "Not symmetric" })),
    ],
  }),
  // 7 · Time and patterns
  sim(
    "m3-clock-lab",
    "Clock Lab",
    "Set a 3D clock to quarter past, half past and quarter to.",
    ["Measurement of time"],
    ["Drag the minute hand or use the buttons.", "Read the time in numbers and in words.", "Set every time in the list."],
    { engine: "clock", targets: [[4, 15], [6, 30], [9, 45], [11, 0]] },
  ),
  game("m3-pattern-builder", "Pattern Builder", "Order days and months and continue number patterns.", ["Patterns", "Measurement of time"], { engine: "stacker", rounds: patternRounds }),
];

