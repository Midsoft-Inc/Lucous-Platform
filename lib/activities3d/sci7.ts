/** 3D activities for "Class 7 – Science" (7 chapters). */
import { game, sim, type SafariRound } from "./types";

const ADAPTATION_ROUNDS: SafariRound[] = [
  { prompt: "Photograph the animals adapted to hot deserts", good: ["camel", "lizard", "snake"], bad: ["penguin", "fish", "frog", "deer"], why: "Desert animals survive heat and little water; penguins, fish and frogs need water or cold." },
  { prompt: "Photograph the plant adapted to the desert", good: ["cactus"], bad: ["lotus", "fern", "moss", "flower"], why: "A cactus stores water in its thick stem; its leaves are spines to save water." },
  { prompt: "Photograph the animals that live in water", good: ["fish", "crab"], bad: ["camel", "sparrow", "ant", "rabbit"], why: "Fish breathe with gills and have fins; crabs live in water and on shores." },
  { prompt: "Photograph the plants adapted to water", good: ["lotus", "algae"], bad: ["cactus", "pine", "grass"], why: "Lotus leaves float with air-filled stems; algae live in ponds." },
  { prompt: "Photograph the animal adapted to icy polar regions", good: ["penguin"], bad: ["camel", "lizard", "snake", "frog"], why: "Penguins have thick fat and tightly packed feathers to stay warm." },
  { prompt: "Photograph the animals whose wings help them fly", good: ["sparrow", "eagle", "bat", "butterfly", "bee"], bad: ["penguin", "rabbit", "frog"], why: "Penguins have wings but use them as flippers for swimming, not flying." },
  { prompt: "Photograph the animals adapted to life in trees", good: ["monkey", "parrot"], bad: ["camel", "fish", "turtle", "earthworm"], why: "Monkeys grip with long limbs and tails; parrots have strong toes for perching." },
  { prompt: "Photograph the tree with needle-shaped leaves for cold, snowy places", good: ["pine"], bad: ["lotus", "flower", "grass", "tree"], why: "Needle leaves and a cone shape let snow slide off pine trees." },
  { prompt: "Photograph the invertebrates (no backbone)", good: ["ant", "spider", "earthworm", "snail", "bee"], bad: ["fish", "frog", "sparrow", "lizard"], why: "Fish, frogs, birds and reptiles are vertebrates." },
  { prompt: "Photograph the mammals", good: ["cow", "elephant", "monkey", "bat", "camel", "rabbit"], bad: ["hen", "frog", "snake", "penguin"], why: "Mammals have hair or fur and feed their young on milk." },
];

export const SCI7_ACTIVITIES = [
  // 1 · Living world and plants
  sim(
    "s7-plant-lab",
    "Plant and Photosynthesis Lab",
    "Explore the parts of a 3D plant, then change sunlight, water and carbon dioxide to control photosynthesis.",
    ["Plants: structure and function", "The living world"],
    ["In Parts of a plant, tap each part to learn its job.", "In Photosynthesis, change the three ingredients and watch the oxygen bubbles.", "Finish every task in the list."],
    { engine: "plantlab" },
  ),
  game("s7-adaptation-safari", "Adaptation Safari", "Photograph living things adapted to deserts, water, trees and polar ice, and sort vertebrates from invertebrates.", ["The living world: adaptations and classification"], {
    engine: "safari",
    theme: "forest",
    rounds: ADAPTATION_ROUNDS,
  }),
  // 2 · Nutrition, food safety, human body
  sim(
    "s7-body-lab",
    "Digestion and Muscles Lab",
    "Follow a bite of food through a 3D digestive system, and bend an arm to see muscles working in pairs.",
    ["The muscular system and digestive system", "Nutrition in living organisms"],
    ["In Digestive system, tap each organ and swallow a bite of food to follow its journey.", "In Muscles, bend and straighten the elbow and watch the biceps and triceps.", "Finish every task in the list."],
    { engine: "body", tabs: ["digestive", "muscles"] },
  ),
  game("s7-nutrition-plate", "Nutrition Doctor", "Plan meals that treat or prevent deficiency diseases and give the right nutrients.", ["Nutrition in living organisms", "Food safety"], {
    engine: "plate",
    mode: "game",
    rounds: [
      { prompt: "A girl feels tired and looks pale (anaemia). Plan her meal.", check: ["iron", "nojunk"] },
      { prompt: "A boy can't see well in dim light (night blindness). Plan his meal.", check: ["vitA"] },
      { prompt: "Grandma's bones are weak. Plan a meal to strengthen them.", check: ["calcium"] },
      { prompt: "An athlete needs lots of energy for a race.", check: ["energy", "nojunk"] },
      { prompt: "A growing teenager needs body-building food.", check: ["protein"] },
      { prompt: "Someone has bleeding gums (scurvy). Plan their meal.", check: ["vitC"] },
      { prompt: "Plan a balanced school lunch.", check: ["balanced"] },
      { prompt: "Someone needs more roughage for good digestion.", check: ["fibre"] },
      { prompt: "Plan a healthy picnic meal that needs no cooking.", check: ["fireless", "nojunk"] },
      { prompt: "Plan a balanced dinner for the whole family.", check: ["balanced"] },
    ],
  }),
  // 3 · Natural resources and materials
  sim(
    "s7-water-cycle",
    "Water Cycle Lab",
    "Turn up the Sun to drive evaporation, condensation, rain and rivers in a 3D landscape.",
    ["Natural resources", "Properties of natural resources"],
    ["Turn up the Sun's heat and watch water vapour rise from the sea.", "Wait for clouds to form and drift over the mountains.", "Watch the rain fall and flow back to the sea."],
    { engine: "cycle" },
  ),
  game("s7-material-workshop", "Materials We Use", "Choose natural and man-made materials for everyday objects by their properties, then test them.", ["Materials we use"], {
    engine: "materials",
    objects: ["pan", "wire", "window", "raincoat", "bucket", "bottle", "shirt", "tyre", "screwdriver"],
  }),
  // 4 · Measurement, motion, force, work
  sim(
    "s7-motion-lab",
    "Motion and Force Lab",
    "Push blocks against friction, then apply forces to a cart on a frictionless track to discover F = ma.",
    ["Motion, force and work", "Measurement of physical quantities"],
    ["In Push and friction, set the surface, mass and force, then push.", "In Force and acceleration, run the cart with different forces and masses.", "Finish every task in the list."],
    { engine: "forces", tabs: ["push", "newton"] },
  ),
  game("s7-puck-slide", "Friction Puck Slide", "Push pucks of different masses on different surfaces so friction stops them on the target.", ["Motion, force and work"], { engine: "curling" }),
  // 5 · Static electricity, heat, light
  sim(
    "s7-heat-lab",
    "Heat Lab",
    "Race heat along rods of different materials, watch convection currents in water, and see a metal ball expand.",
    ["Heat"],
    ["In Conduction, pick a rod and heat one end. Watch the wax pins drop.", "In Convection, heat one side of the beaker.", "In Expansion, heat and cool the ball and try to push it through the ring."],
    { engine: "heat", tabs: ["conduction", "convection", "expansion"] },
  ),
  game("s7-laser-maze", "Laser Mirror Maze 2", "Harder mirror puzzles: turn the mirrors to bounce a laser onto its target.", ["Effects of light"], { engine: "laser", level: 2 }),
  // 6 · Cells, changes, elements
  sim(
    "s7-cell-explorer",
    "Cell Explorer",
    "Turn 3D plant and animal cells around and find every organelle, from the nucleus to the chloroplasts.",
    ["Cell structure and micro-organisms"],
    ["Pick a plant or an animal cell.", "Tap each part (or its button) to learn what it does. Drag to turn the cell.", "Find every part of both cells."],
    { engine: "cell", cells: ["plant", "animal"] },
  ),
  game("s7-molecule-builder", "Molecule Builder", "Build elements and compounds atom by atom: oxygen, water, carbon dioxide, salt and more.", ["Elements, compounds and mixtures", "Changes: physical and chemical"], { engine: "molecule", level: 1 }),
  // 7 · Disaster, sound, magnetism, stars
  sim(
    "s7-magnet-lab",
    "Magnetic Field Lab",
    "See iron filings trace a magnet's field, move a compass around it, and make two magnets attract and repel.",
    ["Properties of a magnetic field"],
    ["Move the compass with the buttons or tap the paper. Its needle follows the field.", "Bring a second magnet close, first one way round, then the other.", "Finish every task in the list."],
    { engine: "magnet" },
  ),
  game("s7-disaster-rescue", "Disaster Rescue Drill", "Earthquake, fire, flood, lightning and cyclone: reach safety before the hazard spreads.", ["Disaster management"], {
    engine: "rescue",
    scenarios: ["earthquake", "fire", "flood", "lightning", "cyclone"],
  }),
];
