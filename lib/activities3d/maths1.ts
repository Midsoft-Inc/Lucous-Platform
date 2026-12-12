/** 3D activities for "Class 1 – Maths" (8 chapters). */
import { game, rnd, sim, type StackRound } from "./types";

function trainRounds(): StackRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    if (i % 3 === 2) {
      const start = rnd(11, 15);
      const seq = [start, start + 1, start + 2, start + 3, start + 4].map(String);
      return { prompt: `Fill the train: ${start} comes first, then count on`, sequence: seq, extras: [String(start + 6)] };
    }
    if (i % 3 === 1) {
      const start = rnd(15, 20);
      const seq = [start, start - 1, start - 2, start - 3].map(String);
      return { prompt: `Count back from ${start}: load the carriages`, sequence: seq, extras: [String(start + 1)] };
    }
    const set = new Set<number>();
    while (set.size < 4) set.add(rnd(10, 20));
    const nums = [...set].sort((a, b) => a - b);
    return { prompt: "Load the train from the smallest number to the biggest", sequence: nums.map(String) };
  });
}

export const MATHS1_ACTIVITIES = [
  // 1 · Understanding our surroundings
  sim(
    "m1-puppy-park",
    "Puppy Park",
    "Move a puppy around a 3D park to learn on, under, in front of, behind, inside, between, left and right.",
    ["Near and far", "Above and below", "Before and after"],
    ["Tap an orange spot in the park, or a word, to move the puppy.", "Listen to the sentence and say it out loud.", "Finish every task in the list."],
    { engine: "position", mode: "sim" },
  ),
  game(
    "m1-where-is-puppy",
    "Where Should the Puppy Go?",
    "Listen to the instruction and put the puppy in exactly the right place in the park.",
    ["Near and far", "Above and below", "Before and after"],
    { engine: "position", mode: "game" },
  ),
  // 2 · Shapes around us
  sim(
    "m1-roll-or-slide",
    "Roll or Slide Ramp",
    "Guess, then let go: see which objects roll and which slide down a 3D ramp, and why.",
    ["Shapes", "Rolling and sliding"],
    ["Pick an object: a ball, a dice, a tin can, a brick, a party cap or a book.", "Guess whether it will roll or slide, then press Let go!", "Finish every task in the list."],
    { engine: "rollslide" },
  ),
  game("m1-shape-sorter", "Shape Sorter", "Send everyday objects (dice, tin cans, party caps, gift boxes) into the bin of their 3D shape.", ["Shapes"], { engine: "shapematch" }),
  // 3 · Numbers 0 to 10
  sim(
    "m1-ten-frame",
    "Ten Frame Tray",
    "Drop counters into a 3D ten frame and see each number as a numeral, a word and dots.",
    ["Numbers 0 to 10", "Counting"],
    ["Press Add a counter and count out loud.", "Take counters away to count back.", "Make every number in the list."],
    { engine: "tenframe", mode: "build" },
  ),
  game("m1-feed-animals", "Feed the Animals", "Count out exactly the right number of apples, fish or mangoes for each hungry animal.", ["Numbers 0 to 10", "Counting"], {
    engine: "feed",
    max: 10,
  }),
  // 4 · Addition and subtraction
  sim(
    "m1-add-frame",
    "Add and Take Away Frame",
    "Use red and yellow counters to add, find pairs that make 10, and take away.",
    ["Addition", "Subtraction"],
    ["Add red counters, then yellow counters, and read the sum.", "Take counters away to subtract.", "Finish every task in the list."],
    { engine: "tenframe", mode: "addsub" },
  ),
  game("m1-school-bus", "School Bus Sums", "Act out addition and subtraction: help children get on and off the school bus.", ["Addition", "Subtraction"], { engine: "bus" }),
  // 5 · Numbers 11 to 20
  sim(
    "m1-tens-ones",
    "Tens and Ones Workshop",
    "Build numbers from 11 to 20 with a 3D ten rod and ones cubes.",
    ["Numbers 11 to 20", "Tens and ones"],
    ["Use + and − to add the ten rod and ones cubes.", "Read the number and its name.", "Build every target number."],
    { engine: "blocks", places: 2, targets: [13, 17, 20] },
  ),
  game(
    "m1-number-train",
    "Number Train",
    "Load the train carriages in order: count on, count back and order numbers to 20.",
    ["Numbers 11 to 20", "Before, after and between", "Bigger and smaller"],
    { engine: "stacker", rounds: trainRounds },
  ),
  // 6 · Comparison and counting
  sim(
    "m1-fruit-graph",
    "Fruit Picture Graph",
    "Count fruits and toys in a 3D scene and build a picture graph from your counts.",
    ["Handling data", "Counting forward and backward"],
    ["Count each kind of item.", "Use + and − to make each bar the right height.", "When all bars are right, answer the question."],
    {
      engine: "graph",
      title: "Our fruit basket",
      categories: [
        { label: "Apples", model: "apple", count: 5 },
        { label: "Mangoes", model: "mango", count: 3 },
        { label: "Balls", model: "ball", count: 4 },
        { label: "Stars", model: "star", count: 2 },
      ],
      question: { prompt: "Which is there the most of?", options: ["Apples", "Mangoes", "Stars"], answer: "Apples" },
    },
  ),
  game(
    "m1-basket-balance",
    "Basket Balance",
    "Add and take away apples to make baskets equal, or one with more or fewer, using >, < and =.",
    ["Bigger and smaller", "Ascending and descending order"],
    { engine: "compare" },
  ),
  // 7 · Numbers and patterns
  sim(
    "m1-skip-frog",
    "Skip-Counting Frog",
    "Help the frog hop along a 3D number line in 2s, 5s and 10s.",
    ["Numbers 21 to 99", "Patterns"],
    ["Choose a start number and a hop size.", "Press Hop and say each number the frog lands on.", "Finish every hop task in the list."],
    {
      engine: "hopper",
      max: 50,
      steps: [2, 5, 10],
      tasks: [
        { label: "Hop in 2s from 0 to 10", start: 0, step: 2, target: 10 },
        { label: "Hop in 5s from 0 to 25", start: 0, step: 5, target: 25 },
        { label: "Hop in 10s from 0 to 50", start: 0, step: 10, target: 50 },
      ],
    },
  ),
  game("m1-bead-patterns", "Bead Patterns", "Continue colour, shape and number patterns on a 3D bead string.", ["Patterns"], { engine: "pattern" }),
  // 8 · Everyday mathematics
  sim(
    "m1-clock-lab",
    "Clock Lab",
    "Turn the hands of a 3D clock to show o'clock and half past times.",
    ["Time"],
    ["Drag or turn the hands with the buttons.", "Watch the digital time change.", "Set every time in the list."],
    {
      engine: "clock",
      targets: [
        [3, 0],
        [8, 0],
        [12, 0],
        [6, 30],
      ],
    },
  ),
  game("m1-toy-shop", "Toy Shop", "Pay the exact price for toys with ₹1, ₹2, ₹5, ₹10 coins and ₹20 notes.", ["Money", "Addition"], { engine: "coins" }),
];
