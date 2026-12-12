/** 3D activities for "Class 8 – Maths" (6 chapters). */
import { game, sim } from "./types";

export const MATHS8_ACTIVITIES = [
  // 1 · Number systems and indices
  sim(
    "m8-number-line",
    "Rational and Irrational Number Line",
    "Place rational numbers by splitting units into equal parts, and use Pythagoras and a compass to mark √2, √5 and √10 exactly.",
    ["Rational and irrational numbers"],
    ["In Rational numbers, split each unit into equal parts and mark each number.", "In Irrational numbers, set the base and height of a right triangle, then swing its hypotenuse onto the line.", "Finish every task in the list."],
    { engine: "numberline", tabs: ["rational", "irrational"], rationals: [[-7, 4], [8, 3], [2, 5], [-5, 2]], roots: [2, 5, 10] },
  ),
  game("m8-root-builder", "Roots and Powers Builder", "Build squares and cubes from blocks to find square and cube roots, and use the laws of indices.", ["Indices and cube root"], { engine: "powers", mode: "game", level: 2 }),
  // 2 · Geometry: lines, triangles, quadrilaterals
  sim(
    "m8-geometry-lab",
    "Lines and Triangles Lab",
    "Turn a transversal across parallel lines to compare angle pairs, and draw medians and altitudes of any triangle.",
    ["Parallel lines and transversals", "Altitudes and medians of a triangle"],
    ["In Parallel lines, pick an angle pair, turn the transversal, then tilt one line.", "In Medians and altitudes, move corner C and switch on the medians and altitudes.", "Finish every task in the list."],
    { engine: "geomlab", tabs: ["transversal", "medians"] },
  ),
  game("m8-quad-builder", "Quadrilateral Builder", "Move corners on a grid to build squares, rhombuses, kites, trapeziums and more, with exactly the right properties.", ["Quadrilateral: constructions and types", "Congruence of triangles"], { engine: "quad" }),
  // 3 · Algebraic expressions and equations
  sim(
    "m8-algebra-tiles",
    "Expansion Formulae with Tiles",
    "See the expansion formulae as areas: split (a + b)², (a − b)² and (a + b)(a − b) into pieces and check them with numbers.",
    ["Expansion formulae", "Factorisation of algebraic expressions"],
    ["Choose an identity and set a and b.", "Press Split to see each piece of the area.", "Check each formula and try three different pairs of numbers."],
    { engine: "algebra", mode: "sim", identities: ["square_sum", "square_diff", "diff_squares"] },
  ),
  game("m8-factor-tiles", "Factorise with Tiles", "Factorise and expand quadratic expressions by building their rectangles from algebra tiles.", ["Factorisation of algebraic expressions", "Expansion formulae"], { engine: "algebra", mode: "game", kinds: ["factor", "expand"] }),
  // 4 · Variation, discount, interest
  sim(
    "m8-variation-lab",
    "Variation Lab",
    "Explore direct and inverse variation with notebooks and wall-building workers, with live graphs and constants.",
    ["Variation"],
    ["In Direct proportion, change the quantity and the price.", "In Inverse proportion, change the number of workers.", "Finish every task in the list."],
    { engine: "variation", tabs: ["direct", "inverse"] },
  ),
  game("m8-money-maths", "Money Maths", "Work out compound interest, discounts and commission, and watch money grow year by year.", ["Discount and commission", "Compound interest"], { engine: "money", kinds: ["ci", "discount", "commission"] }),
  // 5 · Statistics and mensuration
  sim(
    "m8-solids-lab",
    "Surface Area and Volume Lab",
    "Unfold a cuboid into its net, fill it with unit cubes, and unroll a cylinder's curved surface into a rectangle.",
    ["Area", "Surface area and volume"],
    ["In Cuboid and cube, set the sizes, unfold the net and fill it with cubes.", "In Cylinder, set the radius and height, then unroll the curved surface.", "Finish every task in the list."],
    { engine: "solids", tabs: ["cuboid", "cylinder"] },
  ),
  game("m8-data-detective", "Data Detective", "Change the data so it has a target mean, median, mode or range, with the answers kept hidden.", ["Statistics"], { engine: "stats", mode: "game" }),
  // 6 · Circles and miscellaneous practice
  sim(
    "m8-circle-lab",
    "Chords and Arcs Lab",
    "See the perpendicular from the centre bisect any chord, and compare inscribed and central angles on a 3D circle.",
    ["Circle: chord and arc"],
    ["In Chords and angles, change the chord and move point P.", "In Parts of a circle, revise every part.", "Finish every task in the list."],
    { engine: "circle", mode: "sim", tabs: ["chords", "parts"] },
  ),
  game("m8-equation-balance", "Equation Balance", "Solve equations on a balance by doing the same thing to both sides, as mixed practice.", ["Equations in one variable", "Miscellaneous practice"], { engine: "balance" }),
];
