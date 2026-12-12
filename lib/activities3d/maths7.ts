/** 3D activities for "Class 7 – Maths" (6 chapters). */
import { game, sim } from "./types";

export const MATHS7_ACTIVITIES = [
  // 1 · Constructions and angles
  sim(
    "m7-construction-kit",
    "Compass and Ruler Constructions",
    "Construct perpendicular bisectors, angle bisectors, a 60° angle, a perpendicular and an SSS triangle, one real step at a time.",
    ["Geometrical constructions"],
    ["Pick a construction from the row of buttons.", "Set the compass width, then tap the point where the compass needle goes to draw each arc. Tap two points to rule a line.", "Finish every construction in the list."],
    { engine: "construct", items: ["perp_bisector", "angle_bisector", "angle60", "perp_at_point", "triangle_sss"] },
  ),
  game("m7-angle-pairs", "Angle Pair Launcher", "Aim a cannon on a 3D protractor at complements, supplements and vertically opposite angles.", ["Angles and pairs of angles"], { engine: "angles" }),
  // 2 · Integers, HCF, LCM, rational numbers
  sim(
    "m7-number-line",
    "Integer and Rational Number Line",
    "Multiply integers as frog hops on a 3D number line, and split units into equal parts to place rational numbers.",
    ["Multiplication and division of integers", "Operations on rational numbers"],
    ["In Multiplying integers, set the hop size and the number of hops; negative hops turn the frog around.", "In Rational numbers, split each unit into equal parts and tap where the number belongs.", "Finish every task in the list."],
    { engine: "numberline", tabs: ["integers", "rational"], rationals: [[-3, 4], [5, 2], [7, 3], [-5, 6]] },
  ),
  game("m7-hcf-lcm", "HCF and LCM Builder", "Find the largest tile that fits a floor exactly (HCF) and where two rows of rods first line up (LCM).", ["HCF and LCM"], { engine: "tiles" }),
  // 3 · Indices and algebra
  sim(
    "m7-algebra-tiles",
    "Algebra Tiles: The Identities",
    "See (a + b)², (a − b)² and (a + b)(a − b) as real areas, split the pieces and check the formulas with numbers.",
    ["Algebraic expressions and operations", "Expansion of squares"],
    ["Choose an identity and set a and b with the sliders.", "Press Split to pull the area apart into its pieces.", "Check each formula and try it with three different pairs of numbers."],
    { engine: "algebra", mode: "sim", identities: ["square_sum", "square_diff", "diff_squares"] },
  ),
  game("m7-index-builder", "Index Law Builder", "Build powers from cubes and use the laws of indices to find the missing index.", ["Indices"], { engine: "powers", mode: "game", level: 1 }),
  // 4 · Proportion, banking and simple interest
  sim(
    "m7-proportion-lab",
    "Direct and Inverse Proportion Lab",
    "Buy notebooks to see direct proportion, and hire workers to build a wall to see inverse proportion, with live graphs.",
    ["Direct proportion and inverse proportion"],
    ["In Direct proportion, change the number of notebooks and their price.", "In Inverse proportion, change the number of workers and watch the days.", "Finish every task in the list."],
    { engine: "variation", tabs: ["direct", "inverse"] },
  ),
  game("m7-interest-vault", "Bank Interest Vault", "Set the years or the rate so a bank deposit grows to the goal with simple interest.", ["Banks and simple interest"], { engine: "interest" }),
  // 5 · Graphs and statistics
  sim(
    "m7-data-lab",
    "Data Lab: Joint Bars and Averages",
    "Draw a joint bar graph from a table, then level, sort and count cube stacks to find the mean, median and mode.",
    ["Joint bar graph", "Statistics"],
    ["In Joint bar graph, tap a bar and set its height from the table.", "In Mean, median, mode, use the buttons to level, sort and count the stacks.", "Finish every task in the list."],
    { engine: "stats", mode: "sim", tabs: ["jointbar", "average"] },
  ),
  game("m7-data-detective", "Data Detective", "Change the data so it has a target mean, median, mode or range, with the averages kept hidden.", ["Statistics"], { engine: "stats", mode: "game" }),
  // 6 · Circle, perimeter, area, Pythagoras
  sim(
    "m7-circle-lab",
    "Circle Lab",
    "Explore the parts of a circle, roll wheels to discover π, and cut a circle into sectors to find its area.",
    ["Circle", "Perimeter and area"],
    ["In Parts of a circle, tap each part to see it drawn.", "In Circumference and π, roll wheels of different sizes.", "In Area, cut the circle into many sectors and rearrange them."],
    { engine: "circle", mode: "sim", tabs: ["parts", "pi", "area"] },
  ),
  game("m7-ladder", "Pythagoras Ladder Rescue", "Use Pythagoras' theorem to set a ladder that reaches the window exactly.", ["Pythagoras' theorem"], { engine: "ladder" }),
];
