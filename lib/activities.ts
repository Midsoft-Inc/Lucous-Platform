/**
 * Built-in Lucous activities: interactive games and simulations written as React
 * components (components/activities). A game or simulation lesson can use one of
 * these (Lesson.activityKey) instead of an uploaded HTML package.
 *
 * Client-safe: metadata only, no components.
 */
import { ACTIVITIES_3D } from "@/lib/activities3d";

export type ActivityKind = "game" | "simulation";

export type ActivityMeta = {
  key: string;
  kind: ActivityKind;
  title: string;
  /** Short line shown in pickers. */
  blurb: string;
  /** Step-by-step instructions shown before play. */
  instructions: string[];
  topics: string[];
};

const ACTIVITIES_2D = [
  // 1 · Understanding our surroundings
  {
    key: "position-playground",
    kind: "simulation",
    title: "Position Playground",
    blurb: "Move the puppy around the park and watch the position words change.",
    instructions: [
      "Drag the puppy anywhere in the park.",
      "Watch the words: near or far, above or below, before or after.",
      "Complete each task on the checklist to finish.",
    ],
    topics: ["Near and far", "Above and below", "Before and after"],
  },
  {
    key: "village-detective",
    kind: "game",
    title: "Village Detective",
    blurb: "Find the right object in the village scene: near, far, above, below.",
    instructions: [
      "Read (or listen to) the question at the top.",
      "Tap the picture in the village that answers it.",
      "Answer 10 questions. Each right answer earns a star.",
    ],
    topics: ["Near and far", "Above and below", "Before and after"],
  },
  // 2 · Shapes around us
  {
    key: "roll-or-slide",
    kind: "simulation",
    title: "Roll or Slide Ramp",
    blurb: "Put objects on a ramp and see which ones roll and which ones slide.",
    instructions: [
      "Pick an object: ball, box, can, dice, cone or book.",
      "Press Let go! and watch what it does on the ramp.",
      "Try every object to finish the lab.",
    ],
    topics: ["Shapes", "Rolling and sliding"],
  },
  {
    key: "shape-sorter",
    kind: "game",
    title: "Shape Sorter",
    blurb: "Sort everyday objects into circle, square, triangle and rectangle baskets.",
    instructions: [
      "Look at the object that appears.",
      "Tap the basket with the matching shape.",
      "Sort 10 objects to finish. Be quick and careful!",
    ],
    topics: ["Shapes"],
  },
  // 3 · Numbers 0–10
  {
    key: "ten-frame",
    kind: "simulation",
    title: "Ten Frame Builder",
    blurb: "Add and remove counters on a ten frame and see the number and its name.",
    instructions: [
      "Tap an empty box to add a counter. Tap a counter to remove it.",
      "Watch the number and its name change.",
      "Make 0, 5 and 10 to finish.",
    ],
    topics: ["Numbers 0 to 10", "Counting"],
  },
  {
    key: "count-and-catch",
    kind: "game",
    title: "Count & Catch",
    blurb: "Count the animals, then catch the bubble with the right number.",
    instructions: [
      "Count the animals in the box. Touch each one as you count.",
      "Tap the bubble with the same number.",
      "10 rounds. Count slowly, every animal matters!",
    ],
    topics: ["Numbers 0 to 10", "Counting"],
  },
  // 4 · Addition and subtraction
  {
    key: "number-line-hop",
    kind: "simulation",
    title: "Frog Number Line",
    blurb: "Help the frog hop forward to add and backward to take away.",
    instructions: [
      "Choose where the frog starts.",
      "Press +1 to hop forward (add) or −1 to hop back (take away).",
      "Make the frog land on 9, then on 0, to finish.",
    ],
    topics: ["Addition", "Subtraction"],
  },
  {
    key: "balloon-pop",
    kind: "game",
    title: "Balloon Pop Sums",
    blurb: "Solve the sum and pop the balloon with the answer.",
    instructions: [
      "Look at the sum at the top, like 3 + 4 or 7 − 2.",
      "Use the pictures to help you count.",
      "Pop the balloon with the answer. 10 sums to win!",
    ],
    topics: ["Addition", "Subtraction"],
  },
  // 5 · Numbers 11–20
  {
    key: "tens-and-ones",
    kind: "simulation",
    title: "Tens & Ones Workshop",
    blurb: "Bundle sticks into a ten and build any number from 11 to 20.",
    instructions: [
      "Add loose sticks with the + button.",
      "When you have 10 loose sticks, bundle them into a ten.",
      "Build 12, 15 and 20 to finish.",
    ],
    topics: ["Numbers 11 to 20", "Tens and ones"],
  },
  {
    key: "number-train",
    kind: "game",
    title: "Number Train",
    blurb: "Fill the missing carriage: the number before, after or in between.",
    instructions: [
      "One carriage of the train is missing its number.",
      "Tap the number that goes in the empty carriage.",
      "Some rounds ask which number is bigger or smaller. 10 rounds!",
    ],
    topics: ["Numbers 11 to 20", "Before, after and between", "Bigger and smaller"],
  },
  // 6 · Comparison, order and data
  {
    key: "pictograph-maker",
    kind: "simulation",
    title: "Fruit Pictograph",
    blurb: "Collect fruits and see a picture graph build itself.",
    instructions: [
      "Tap a fruit to add it to the basket.",
      "Watch each row of the picture graph grow.",
      "Answer the graph questions to finish.",
    ],
    topics: ["Handling data", "Counting"],
  },
  {
    key: "order-rocket",
    kind: "game",
    title: "Order Rocket",
    blurb: "Tap the numbers in order to launch the rocket.",
    instructions: [
      "Read whether to go small to big (ascending) or big to small (descending).",
      "Tap the numbers in that order.",
      "Get the whole order right to launch the rocket.",
      "Some rounds ask you to count forward or backward. 10 rounds!",
    ],
    topics: ["Ascending and descending order", "Counting forward and backward"],
  },
  // 7 · Numbers to 99 and patterns
  {
    key: "hundred-chart",
    kind: "simulation",
    title: "Number Chart Explorer",
    blurb: "Explore 1 to 100: tens and ones, counting in 2s, 5s and 10s.",
    instructions: [
      "Tap any number to see its tens and ones.",
      "Press Count in 2s, 5s or 10s to light up a pattern.",
      "Explore three patterns and three numbers to finish.",
    ],
    topics: ["Numbers 21 to 99", "Patterns", "Tens and ones"],
  },
  {
    key: "pattern-party",
    kind: "game",
    title: "Pattern Party",
    blurb: "What comes next? Finish shape, colour and number patterns.",
    instructions: [
      "Look at the pattern and find the rule.",
      "Tap what comes next.",
      "Some rounds ask for a number from its tens and ones. 10 rounds!",
    ],
    topics: ["Patterns", "Numbers 21 to 99"],
  },
  // 8 · Everyday mathematics
  {
    key: "clock-and-coins",
    kind: "simulation",
    title: "Clock & Coins Lab",
    blurb: "Set the clock and fill a piggy bank with Indian coins and notes.",
    instructions: [
      "Clock: press the buttons to move the hour hand and see the time.",
      "Piggy bank: tap coins and notes to add money.",
      "Set 3 o'clock and save exactly ₹20 to finish.",
    ],
    topics: ["Time", "Money"],
  },
  {
    key: "mini-market",
    kind: "game",
    title: "Mini Market",
    blurb: "Pay with coins, read the clock and share sweets equally.",
    instructions: [
      "Each round is a market task: pay, tell the time, measure or share.",
      "For paying, tap coins until you have the exact price, then press Pay.",
      "Finish 10 tasks to become the market champion!",
    ],
    topics: ["Money", "Time", "Measurement", "Equal sharing"],
  },
] as const satisfies readonly ActivityMeta[];

/** Every built-in activity: the Class 1 Maths 2D set plus the 3D activities. */
export const ACTIVITIES: readonly ActivityMeta[] = [
  ...ACTIVITIES_2D,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ...ACTIVITIES_3D.map(({ engine, config, ...meta }) => meta),
];

export type ActivityKey = string;
export const ACTIVITY_KEYS = ACTIVITIES.map((a) => a.key) as [ActivityKey, ...ActivityKey[]];

export function getActivity(key: string | null | undefined): ActivityMeta | null {
  return ACTIVITIES.find((a) => a.key === key) ?? null;
}

/** Score message every built-in game reports when a round finishes (out of maxScore). */
export const ACTIVITY_GAME_ROUNDS = 10;
