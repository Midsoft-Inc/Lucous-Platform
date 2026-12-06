/** 3D activities for "Class 6 – Maths" (8 chapters): interactive puzzle games. */
import { game, sim } from "./types";

export const MATHS6_ACTIVITIES = [
  // 1 · Numbers, patterns, magical mathematics 1
  sim(
    "m6-pattern-frog",
    "Number Pattern Frog",
    "Hop along a 3D number line to build and continue number patterns.",
    ["In the world of numbers", "Patterns"],
    ["Choose a start number and a hop size.", "Each hop adds the same step: that's the rule of the pattern.", "Finish every pattern task in the list."],
    {
      engine: "hopper",
      max: 100,
      steps: [7, 9, 11, 25],
      tasks: [
        { label: "Pattern of 25s: 0 to 100", start: 0, step: 25, target: 100 },
        { label: "Pattern of 9s: 1 to 82", start: 1, step: 9, target: 82 },
        { label: "Pattern of 11s: 0 to 99", start: 0, step: 11, target: 99 },
      ],
    },
  ),
  game("m6-magic-square", "Magic Square Puzzle", "Place number tiles so every row, column and diagonal makes the same magic sum.", ["Magical mathematics", "Patterns"], { engine: "magic", level: 1 }),
  // 2 · 3D shapes, lines and angles
  sim(
    "m6-solid-lab",
    "3D Solids Lab",
    "Spin every 3D solid, show edges and corners, and check faces + corners − edges = 2.",
    ["Three-dimensional shapes"],
    ["Pick a solid and drag to turn it.", "Switch on Edges and Corners to count them. For flat-faced solids, F + V − E = 2.", "Look at every solid to finish."],
    { engine: "shapes", shapes: ["cube", "cuboid", "prism", "pyramid", "cylinder", "cone", "sphere"] },
  ),
  game("m6-angle-launcher", "Angle Launcher", "Turn the cannon on a 3D protractor to the exact angle, including complements and supplements, and fire.", ["Lines and angles"], { engine: "angles" }),
  // 3 · GCD, LCM, fractions, decimals
  sim(
    "m6-fraction-cake",
    "Equivalent Fraction Cake",
    "Slice a 3D cake to make equivalent fractions and tenths.",
    ["Fractions", "Decimal fractions"],
    ["Choose how many equal parts to cut.", "Tap slices to colour them. Watch for 'the same as'.", "Make every fraction in the list."],
    { engine: "fractions", targets: [[4, 6], [6, 8], [3, 10], [5, 12]] },
  ),
  game("m6-tile-fit", "Tile and Rod Puzzles", "Find the largest tile that fits a floor exactly (GCD) and where two rows of rods first meet (LCM).", ["GCD and LCM"], { engine: "tiles" }),
  // 4 · Ratio, proportion, equations
  sim(
    "m6-ratio-mixer",
    "Ratio Juice Mixer",
    "Pour mango and mint into a 3D jar to make ratios and proportions.",
    ["Ratio and proportion"],
    ["Use + and − to pour cups of mango and mint.", "Watch the ratio, its simplest form and the fraction of the jar.", "Make every mix in the list."],
    {
      engine: "ratio",
      tasks: [
        { a: 2, b: 3, label: "Make a 2 : 3 mix" },
        { a: 4, b: 6, label: "Make 10 cups in the ratio 2 : 3" },
        { a: 3, b: 1, label: "Make a 3 : 1 mix" },
        { a: 3, b: 6, label: "Make 9 cups in the ratio 1 : 2" },
      ],
    },
  ),
  game("m6-balance-equations", "Balance the Equation", "Solve equations on a 3D balance: remove cubes and split groups, keeping both sides level.", ["Equations"], { engine: "balance" }),
  // 5 · Triangles, squares, constructions
  sim(
    "m6-triangle-lab",
    "Triangle Builder",
    "Set three sides and watch a 3D triangle form, with live angles, type and perimeter.",
    ["Triangles and squares", "Geometrical constructions"],
    ["Set the three side lengths with the sliders.", "See the angles (always 180° in total) and the triangle's type.", "Build every triangle in the list."],
    { engine: "triangle", mode: "sim" },
  ),
  game("m6-triangle-challenge", "Triangle Challenge", "Build triangles to order: equilateral, isosceles, right-angled, scalene and obtuse.", ["Triangles and squares", "Geometrical constructions"], { engine: "triangle", mode: "game" }),
  // 6 · Profit, loss, percentage
  sim(
    "m6-shop-stall",
    "Market Stall",
    "Run a 3D market stall: set cost and selling prices and see profit, loss and percentages.",
    ["Profit and loss", "Percentage"],
    ["Set the cost price and the selling price.", "Watch the profit or loss and its percentage change.", "Finish every shop task in the list."],
    { engine: "shop", mode: "sim" },
  ),
  game("m6-shop-challenge", "Shopkeeper Challenge", "Price items for a target profit, loss or discount, or work back to the cost price.", ["Profit and loss", "Percentage"], { engine: "shop", mode: "game" }),
  // 7 · Perimeter, area, Pythagoras
  sim(
    "m6-area-builder",
    "Area and Perimeter Builder",
    "Lay 3D tiles and watch the fence count the perimeter.",
    ["Perimeter and area"],
    ["Tap squares to lay tiles.", "Area counts the tiles; perimeter counts the fence pieces.", "Make every shape in the list."],
    { engine: "area", targets: [{ area: 12, perimeter: 14 }, { area: 18, perimeter: 18 }, { area: 16, perimeter: 16 }] },
  ),
  game("m6-ladder-pythagoras", "Ladder to the Window", "Use Baudhayana–Pythagoras to set a ladder that reaches a window exactly.", ["Baudhayana–Pythagoras theorem"], { engine: "ladder" }),
  // 8 · Banking, data, magical mathematics 2
  sim(
    "m6-data-graph",
    "School Fair Data",
    "Count items at a 3D fair stall and build a bar graph.",
    ["Data representation"],
    ["Count each kind of item.", "Use + and − to set each bar.", "When all bars are right, answer the question."],
    {
      engine: "graph",
      title: "School fair sales",
      categories: [
        { label: "Books", model: "book", count: 9 },
        { label: "Cars", model: "car", count: 4 },
        { label: "Mangoes", model: "mango", count: 7 },
        { label: "Stars", model: "star", count: 5 },
      ],
      question: { prompt: "What is the total number of items?", options: ["25", "23", "21"], answer: "25" },
    },
  ),
  game("m6-interest-vault", "Interest Vault", "Set the years or the rate so a deposit grows to the goal with simple interest.", ["Bank and simple interest"], { engine: "interest" }),
];
