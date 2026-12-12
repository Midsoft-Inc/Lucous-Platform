/** 3D activities for "Class 10 – Maths" (7 chapters: 3 algebra, 4 geometry). */
import { game, sim } from "./types";

export const MATHS10_ACTIVITIES = [
  // 1 · Linear and quadratic equations
  sim(
    "m10-equation-graphs",
    "Equation Graph Lab",
    "Solve pairs of linear equations by moving lines, and see how the discriminant decides a quadratic's roots.",
    ["Linear equations in two variables", "Quadratic equations"],
    ["In Two straight lines, set each line's slope and intercept.", "In Quadratic graph, change a, b and c and watch the roots.", "Finish every task in the list."],
    { engine: "grapher", mode: "sim", tabs: ["linear", "quadratic"] },
  ),
  game("m10-graph-challenge", "Graph Challenge", "Draw lines through points and find where two lines meet to solve simultaneous equations.", ["Linear equations in two variables"], { engine: "grapher", mode: "game", kinds: ["line", "solve"] }),
  // 2 · Arithmetic progression and financial planning
  sim(
    "m10-ap-stairs",
    "Arithmetic Progression Stairs",
    "Build APs as 3D staircases, find any term, and use a double staircase to prove the sum formula.",
    ["Arithmetic progression"],
    ["Set the first term, the common difference and the number of terms.", "Read the nth term and the sum.", "Add an upside-down copy to see why Sₙ = n(a + l)/2."],
    { engine: "ap", mode: "sim" },
  ),
  game("m10-gst-shares", "GST and Shares", "Work out GST bills, share investments and dividends.", ["Financial planning"], { engine: "money", kinds: ["gst", "shares"] }),
  // 3 · Probability and statistics
  sim(
    "m10-probability-lab",
    "Probability Lab",
    "Toss coins and roll dice hundreds of times and watch experimental probability approach theory.",
    ["Probability", "Statistics"],
    ["Toss the coin once, 10 or 100 times.", "Roll the die and watch the frequency bars.", "Finish every task in the list."],
    { engine: "probability", mode: "sim" },
  ),
  game("m10-probability-puzzles", "Probability Puzzles", "Fill bags of balls and count favourable outcomes with dice, coins and cards.", ["Probability"], { engine: "probability", mode: "game" }),
  // 4 · Similarity and Pythagoras
  sim(
    "m10-similar-triangles",
    "Similar Triangles Lab",
    "Scale a triangle and see that sides and perimeters scale by k but areas by k².",
    ["Similarity"],
    ["Change the scale factor.", "Compare the ratios of sides, perimeters and areas.", "Finish the task in the list."],
    { engine: "geomlab", tabs: ["similar"] },
  ),
  game("m10-pythagoras-ladder", "Pythagoras Ladder Rescue", "Use Pythagoras' theorem to set a ladder that reaches the window exactly.", ["Pythagoras theorem"], { engine: "ladder" }),
  // 5 · Circles and constructions
  sim(
    "m10-constructions",
    "Construction Kit",
    "Construct bisectors, perpendiculars, a 60° angle and a triangle from its sides, step by step with a compass.",
    ["Geometric constructions"],
    ["Pick a construction.", "Set the compass width, tap where the needle goes, and rule the lines.", "Finish every construction in the list."],
    { engine: "construct", items: ["perp_bisector", "angle_bisector", "angle60", "perp_at_point", "triangle_sss"] },
  ),
  game("m10-circle-theorems", "Circle Theorems", "Use the inscribed angle, cyclic quadrilateral, tangent and alternate segment theorems to find unknown angles.", ["Circle"], { engine: "circlegame" }),
  // 6 · Coordinate geometry and trigonometry
  sim(
    "m10-coordinate-lab",
    "Coordinate Geometry Lab",
    "Move two points to see the distance formula, the midpoint and the quadrants.",
    ["Co-ordinate geometry"],
    ["Move P and Q with the sliders.", "Read the distance and the midpoint.", "Finish every task in the list."],
    { engine: "grapher", mode: "sim", tabs: ["coords"] },
  ),
  game("m10-heights", "Heights and Distances", "Use tan 30°, 45° and 60° to find heights, distances and angles of elevation.", ["Trigonometry"], { engine: "trig", mode: "game" }),
  // 7 · Mensuration
  sim(
    "m10-solids-lab",
    "Cylinders, Cones and Spheres",
    "Unroll a cylinder, fill it with three conefuls, and fit a sphere inside its cylinder.",
    ["Mensuration"],
    ["In Cylinder, unroll the curved surface.", "In Cone, pour three conefuls into the cylinder.", "In Sphere, compare it with the cylinder around it."],
    { engine: "solids", tabs: ["cylinder", "cone", "sphere"] },
  ),
  game("m10-recast", "Melt and Recast", "Melt solids and recast them into others: the volume stays the same.", ["Mensuration"], { engine: "recast" }),
];
