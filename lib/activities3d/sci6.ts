/** 3D activities for "Class 6 – Science" (5 chapters). Every activity is hands-on: experiments, puzzles and missions. */
import { game, sim, type SafariRound } from "./types";

export const DIVERSITY_ROUNDS: SafariRound[] = [
  {
    prompt: "Photograph the vertebrates: animals with a backbone",
    good: ["fish", "frog", "snake", "sparrow", "cow", "elephant", "monkey", "deer", "lizard", "turtle"],
    bad: ["ant", "butterfly", "spider", "earthworm", "snail", "bee", "crab"],
    why: "Insects, spiders, worms, snails and crabs have no backbone: they are invertebrates.",
  },
  {
    prompt: "Photograph the invertebrates: animals without a backbone",
    good: ["ant", "butterfly", "spider", "earthworm", "snail", "bee", "crab"],
    bad: ["fish", "frog", "sparrow", "cat", "lizard", "rabbit"],
    why: "Fish, frogs, birds, reptiles and mammals all have a backbone.",
  },
  {
    prompt: "Photograph the insects: six legs and three body parts",
    good: ["ant", "butterfly", "bee"],
    bad: ["spider", "earthworm", "snail", "crab", "sparrow"],
    why: "Insects have six legs. Spiders have eight legs; worms and snails have none.",
  },
  {
    prompt: "Photograph the flowering plants",
    good: ["flower", "tree", "lotus", "cactus", "grass"],
    bad: ["fern", "moss", "pine", "mushroom"],
    why: "Ferns, mosses and pine trees never make flowers, and a mushroom is a fungus, not a plant.",
  },
  {
    prompt: "Photograph the non-flowering plants",
    good: ["fern", "moss", "pine"],
    bad: ["flower", "tree", "lotus", "cactus", "grass"],
    why: "Mango trees, lotus, cactus and even grass make flowers.",
  },
  {
    prompt: "Photograph the birds: feathers and a beak",
    good: ["sparrow", "parrot", "eagle", "hen", "penguin"],
    bad: ["bat", "butterfly", "bee", "rabbit"],
    why: "A bat can fly, but it has fur and feeds its babies milk: it is a mammal.",
  },
  {
    prompt: "Photograph the mammals: hair or fur, and they feed their young on milk",
    good: ["cow", "dog", "cat", "elephant", "monkey", "deer", "bat", "rabbit", "camel"],
    bad: ["hen", "frog", "lizard", "penguin", "snake", "fish"],
    why: "Birds, frogs, reptiles and fish do not feed their young on milk.",
  },
  {
    prompt: "Photograph the reptiles: dry, scaly skin",
    good: ["snake", "lizard", "turtle"],
    bad: ["frog", "fish", "earthworm", "rabbit"],
    why: "A frog has moist skin and lives in water and on land: it is an amphibian.",
  },
  {
    prompt: "Photograph the fungi: they cannot make their own food",
    good: ["mushroom", "mould"],
    bad: ["fern", "moss", "flower", "grass"],
    why: "Green plants make their own food from sunlight. Fungi feed on dead and decaying matter.",
  },
  {
    prompt: "Photograph the animals that live in water and on land",
    good: ["frog", "turtle", "crab"],
    bad: ["fish", "sparrow", "ant", "camel"],
    why: "Fish live only in water; sparrows, ants and camels live on land.",
  },
];

export const SCI6_ACTIVITIES = [
  // 1 · Living organisms and diversity
  sim(
    "s6-life-check",
    "Is It Alive? Lab",
    "Run growth, response, breathing and reproduction tests on six specimens, then decide which are living.",
    ["Characteristics of living organisms"],
    ["Pick a specimen from the row of buttons.", "Run at least three of the four tests and read the result of each.", "Decide: living or non-living? Classify all six to finish."],
    { engine: "lifecheck", specimens: ["seedling", "puppy", "mushroom", "stone", "candle", "robot"] },
  ),
  game("s6-bio-safari", "Biodiversity Photo Safari", "Spot and photograph the right living things on a 3D nature trail: vertebrates, insects, flowering plants and more.", ["Diversity in living organisms"], {
    engine: "safari",
    theme: "forest",
    rounds: DIVERSITY_ROUNDS,
  }),
  // 2 · Measurement and materials
  sim(
    "s6-separation-lab",
    "Separation Lab",
    "Separate pebbles, husk, iron filings, sand and salt using hand-picking, sieving, a magnet, winnowing, filtration and evaporation.",
    ["Let's separate the components", "Properties of substances"],
    ["Look at the mixture in the tray and choose a method.", "Order matters: some methods only work before (or after) water is added.", "Separate every part of the mixture into its own dish."],
    { engine: "separation", mixture: ["pebbles", "husk", "iron", "sand", "salt"] },
  ),
  game("s6-material-workshop", "Materials Workshop", "Choose the right material for every part of everyday objects, then test them in the lab.", ["Properties of substances", "Measurement"], {
    engine: "materials",
    objects: ["pan", "wire", "window", "raincoat", "bucket", "bottle", "shirt", "tyre", "screwdriver"],
  }),
  // 3 · Light, sky and magnets
  sim(
    "s6-sky-lab",
    "Sky and Space Lab",
    "Explore the Sun and its eight planets in 3D, then move the Moon around the Earth to see its phases.",
    ["Beyond the sky"],
    ["In Solar system, tap planets to learn about them. Drag to turn the view.", "In Phases of the Moon, move the day slider and watch the Moon's shape as seen from Earth.", "Complete every task in the list."],
    { engine: "space", tabs: ["solar", "moon"] },
  ),
  game("s6-laser-maze", "Laser Mirror Maze", "Turn mirrors to guide a laser beam onto its target, using the laws of reflection.", ["A journey of light"], { engine: "laser", level: 1 }),
  // 4 · Force, pressure and motion
  sim(
    "s6-force-lab",
    "Force and Pressure Lab",
    "Push a block across ice, wood, carpet and sand to feel friction, then press bricks into sand to see pressure.",
    ["Force and pressure", "Motion and types of motion"],
    ["Choose a surface, set the mass and the push, then press Push.", "Watch the green push arrow and the red friction arrow.", "In Pressure, turn the brick and stack more bricks to change the dent."],
    { engine: "forces", tabs: ["push", "pressure"] },
  ),
  game("s6-puck-slide", "Puck Slide", "Push a puck just hard enough for friction to stop it on the target, on ice, wood, concrete and sand.", ["Force and pressure", "Motion and types of motion"], { engine: "curling" }),
  // 5 · Health, nature and disaster management
  sim(
    "s6-thali-lab",
    "Balanced Thali Lab",
    "Fill a 3D thali with foods and watch the five nutrient bars. Build plates that prevent deficiency diseases.",
    ["From diet to health", "Gifts of nature"],
    ["Tap foods to put them on the thali; tap again to remove.", "Watch carbohydrates, proteins, fats, vitamins and fibre.", "Build a plate for every goal in the list."],
    {
      engine: "plate",
      mode: "sim",
      goals: [
        { check: "balanced", label: "Make a balanced meal" },
        { check: "vitA", label: "Add a food that prevents night blindness" },
        { check: "iron", label: "Add a food that prevents anaemia" },
        { check: "protein", label: "Make a protein-rich plate for growth" },
      ],
    },
  ),
  game("s6-disaster-rescue", "Disaster Rescue Drill", "Earthquake, fire, flood, lightning and cyclone: walk to the safest place before the danger spreads.", ["Disaster management"], {
    engine: "rescue",
    scenarios: ["earthquake", "fire", "flood", "lightning", "cyclone"],
  }),
];
