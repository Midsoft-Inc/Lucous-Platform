/** 3D activities for "Class 9 – Maths" (8 chapters: 4 algebra, 4 geometry). */
import { game, sim } from "./types";

export const MATHS9_ACTIVITIES = [
  // 1 · Sets and real numbers
  sim(
    "m9-real-number-line",
    "Real Number Line",
    "Place rational numbers on the number line and mark irrational numbers like √2, √5 and √8 exactly with a compass.",
    ["Real numbers"],
    ["In Rational numbers, split each unit into equal parts and mark each number.", "In Irrational numbers, build a right triangle and swing its hypotenuse onto the line.", "Finish every task in the list."],
    { engine: "numberline", tabs: ["rational", "irrational"], rationals: [[-5, 3], [7, 4], [3, 8], [-11, 6]], roots: [2, 5, 8] },
  ),
  game("m9-venn-sorter", "Venn Diagram Sorter", "Place numbers in A only, B only, A ∩ B or outside both sets on a live Venn diagram.", ["Sets"], { engine: "venn" }),
  // 2 · Polynomials
  sim(
    "m9-polynomial-graphs",
    "Polynomial Graph Lab",
    "Change the coefficients of a quadratic and watch its zeros appear and disappear on the graph.",
    ["Polynomials"],
    ["Change a, b and c with the sliders.", "Watch where the graph meets the x-axis: these are the zeros.", "Make parabolas with two, one and no real zeros."],
    { engine: "grapher", mode: "sim", tabs: ["quadratic"] },
  ),
  game("m9-factor-tiles", "Factorise with Tiles", "Factorise and expand quadratic polynomials by building their rectangles from algebra tiles.", ["Polynomials"], { engine: "algebra", mode: "game", kinds: ["factor", "expand"] }),
  // 3 · Ratio, proportion, linear equations in two variables
  sim(
    "m9-simultaneous-lines",
    "Two Lines, One Solution",
    "Draw two linear equations as lines and see when they have one solution, none or infinitely many.",
    ["Linear equations in two variables", "Ratio and proportion"],
    ["Set the slope and intercept of each line.", "Watch where they cross: that point solves both equations.", "Make lines with one solution, no solution and infinitely many solutions."],
    { engine: "grapher", mode: "sim", tabs: ["linear"] },
  ),
  game("m9-graph-challenge", "Graph Challenge", "Draw lines through given points and find where two lines meet to solve equations.", ["Linear equations in two variables"], { engine: "grapher", mode: "game", kinds: ["line", "solve"] }),
  // 4 · Financial planning and statistics
  sim(
    "m9-data-lab",
    "Statistics Lab",
    "Find the mean, median and mode by levelling, sorting and counting cube stacks, and draw a joint bar graph.",
    ["Statistics"],
    ["In Mean, median, mode, use the buttons on the cube stacks.", "In Joint bar graph, set each bar from the table.", "Finish every task in the list."],
    { engine: "stats", mode: "sim", tabs: ["average", "jointbar"] },
  ),
  game("m9-money-planner", "Money Planner", "Plan with money: compound growth of savings, discounts and GST on a bill.", ["Financial planning"], { engine: "money", kinds: ["ci", "discount", "gst"] }),
  // 5 · Basic geometry and parallel lines
  sim(
    "m9-parallel-lines",
    "Parallel Lines Lab",
    "Turn a transversal across parallel lines, compare every angle pair, then tilt a line to break the rules.",
    ["Parallel lines", "Basic concepts in geometry"],
    ["Pick an angle pair and turn the transversal.", "Tilt the lower line to see what changes.", "Finish every task in the list."],
    { engine: "geomlab", tabs: ["transversal"] },
  ),
  game("m9-angle-launcher", "Angle Launcher", "Aim a cannon on a 3D protractor at complements, supplements and vertically opposite angles.", ["Basic concepts in geometry"], { engine: "angles" }),
  // 6 · Triangles and constructions
  sim(
    "m9-constructions",
    "Construction Kit",
    "Construct bisectors, perpendiculars, a 60° angle and a triangle from its three sides with a virtual compass.",
    ["Constructions of triangles", "Triangles"],
    ["Pick a construction.", "Set the compass width, tap where the needle goes, and rule the lines.", "Finish every construction in the list."],
    { engine: "construct", items: ["perp_bisector", "angle_bisector", "angle60", "perp_at_point", "triangle_sss"] },
  ),
  game("m9-triangle-challenge", "Triangle Challenge", "Build triangles to order by their sides and angles, and test the triangle inequality.", ["Triangles"], { engine: "triangle", mode: "game" }),
  // 7 · Quadrilaterals, circles, coordinate geometry
  sim(
    "m9-coordinate-lab",
    "Coordinate Geometry Lab",
    "Move two points on the plane and see their quadrants, the distance between them and their midpoint.",
    ["Co-ordinate geometry", "Circle"],
    ["Move P and Q with the sliders.", "Read the distance, the midpoint and the quadrants.", "Finish every task in the list."],
    { engine: "grapher", mode: "sim", tabs: ["coords"] },
  ),
  game("m9-quad-builder", "Quadrilateral Builder", "Move corners on a grid to build squares, rhombuses, kites, parallelograms and trapeziums.", ["Quadrilaterals"], { engine: "quad" }),
  // 8 · Trigonometry and mensuration
  sim(
    "m9-trig-lab",
    "Trigonometry Lab",
    "Change the angle of a right triangle to see sine, cosine and tangent, then measure a tower with an angle of elevation.",
    ["Trigonometry"],
    ["In Trigonometric ratios, change the angle and the size of the triangle.", "In Heights and distances, set the angle and distance to find the tower's height.", "Finish every task in the list."],
    { engine: "trig", mode: "sim", tabs: ["ratios", "heights"] },
  ),
  game("m9-heights-game", "Heights and Distances", "Use tan 30°, 45° and 60° to set heights, distances and angles so the line of sight hits the top.", ["Trigonometry", "Surface area and volume"], { engine: "trig", mode: "game" }),
];
