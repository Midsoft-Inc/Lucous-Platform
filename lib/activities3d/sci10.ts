/** 3D activities for "Class 10 – Science" (8 chapters). */
import { game, sim } from "./types";

export const SCI10_ACTIVITIES = [
  // 1 · Gravitation and periodic table
  sim(
    "s10-gravity-lab",
    "Gravity Lab",
    "Drop a ball and a feather on Earth, the Moon, Mars and Jupiter, then watch planets obey Kepler's third law.",
    ["Gravitation"],
    ["In Free fall, choose a world and drop the ball and feather.", "Change the mass and drop again.", "In Planets and Kepler, compare T² and r³ and place a new planet."],
    { engine: "gravity", tabs: ["fall", "kepler"] },
  ),
  game("s10-periodic-table", "Build the Periodic Table", "Fill each atom's electron shells and watch it take its place in a 3D periodic table.", ["Periodic classification of elements"], { engine: "periodic" }),
  // 2 · Chemical reactions and effects of electric current
  sim(
    "s10-current-lab",
    "Electric Current Lab",
    "Use Ohm's law and connect resistors in series and parallel on a 3D circuit board.",
    ["Effects of electric current"],
    ["In Ohm's law, change the voltage and resistance and watch the current.", "In Series and parallel, change the wiring and remove a bulb.", "Finish every task in the list."],
    { engine: "circuit", mode: "sim", tabs: ["ohm", "series"] },
  ),
  game("s10-equation-balancer", "Equation Balancer", "Balance chemical equations on a 3D atom balance so no atom appears or disappears.", ["Chemical reactions and equations"], { engine: "reaction" }),
  // 3 · Heat, refraction and lenses
  sim(
    "s10-heat-lab",
    "Heat Lab",
    "Heat water and metals to compare specific heat, melt ice and boil water to discover latent heat, and see expansion.",
    ["Heat"],
    ["In Specific heat, give water and a metal the same heat.", "In Latent heat, heat the ice and watch the graph flatten.", "In Expansion, heat and cool the ball."],
    { engine: "heat", tabs: ["specific", "latent", "expansion"] },
  ),
  game("s10-focus-lens", "Focus the Lens", "Slide the screen until the candle's image is sharp, using the lens formula.", ["Lenses", "Refraction of light"], { engine: "optics", mode: "game" }),
  // 4 · Metallurgy, carbon compounds and space missions
  sim(
    "s10-satellite-launch",
    "Satellite Launch Lab",
    "Launch satellites from different heights and find the speeds for a crash, a circular orbit and an escape.",
    ["Space missions"],
    ["Set the launch height and speed.", "Press Launch and watch the path.", "Find a crash, a circular orbit and an escape."],
    { engine: "gravity", tabs: ["orbit"] },
  ),
  game("s10-metals-carbon", "Metals and Carbon Reactions", "Balance the equations of roasting, reduction, the thermite reaction and carbon compound reactions.", ["Metallurgy", "Carbon compounds"], {
    engine: "reaction",
    set: "metals",
  }),
  // 5 · Heredity, evolution and life processes
  sim(
    "s10-heredity-lab",
    "Mendel's Garden",
    "Cross pea plants and use Punnett squares to discover Mendel's 3 : 1 ratio.",
    ["Heredity and evolution"],
    ["Choose the genes of each parent plant.", "Press Breed and look at the children and the Punnett square.", "Finish every cross in the list."],
    { engine: "genetics", mode: "sim" },
  ),
  game("s10-plant-breeder", "Plant Breeder", "Choose parent plants that give exactly the children the breeder wants.", ["Heredity and evolution"], { engine: "genetics", mode: "game" }),
  // 6 · Environmental management and green energy
  sim(
    "s10-green-grid",
    "Green Power Grid",
    "Run a town for 24 hours on solar, wind, hydro and coal and watch the lights and the CO₂.",
    ["Towards green energy", "Environmental management"],
    ["Choose the number of solar farms, wind turbines, dams and coal units.", "Press Run the day and watch supply meet demand.", "Finish every task in the list."],
    { engine: "power", mode: "sim" },
  ),
  game("s10-power-challenge", "Power the Town", "Sunny, calm, cloudy and festival days: keep the lights on and meet the clean-energy target.", ["Towards green energy", "Environmental management"], {
    engine: "power",
    mode: "game",
  }),
  // 7 · Animal classification and microbiology
  sim(
    "s10-microbe-outbreak",
    "Microbe Outbreak",
    "Watch microbes spread a disease through a town of 120 people, then stop it with vaccination and hygiene.",
    ["Introduction to microbiology"],
    ["Set how many people are vaccinated and whether people use masks and hand-washing.", "Start the outbreak and watch the graph of ill people.", "Finish every task in the list."],
    { engine: "disease" },
  ),
  game("s10-animal-safari", "Animal Classification Safari", "Photograph arthropods, molluscs, amphibians, reptiles, birds and mammals on a 3D nature trail.", ["Animal classification"], {
    engine: "safari",
    theme: "forest",
    rounds: [
      { prompt: "Photograph the arthropods: jointed legs and a hard exoskeleton", good: ["ant", "butterfly", "spider", "crab", "bee"], bad: ["earthworm", "snail", "fish"], why: "Arthropods are the largest phylum: insects, spiders and crabs." },
      { prompt: "Photograph the annelid: a body made of ring-like segments", good: ["earthworm"], bad: ["snake", "snail", "ant"], why: "Annelids such as earthworms have a segmented body." },
      { prompt: "Photograph the mollusc: a soft body, often inside a shell", good: ["snail"], bad: ["crab", "turtle", "earthworm"], why: "Snails are molluscs; a crab's shell is an arthropod exoskeleton." },
      { prompt: "Photograph the amphibian: lives on land and in water, with moist skin", good: ["frog"], bad: ["lizard", "fish", "turtle"], why: "Frogs start life in water as tadpoles." },
      { prompt: "Photograph the reptiles: dry scaly skin, eggs laid on land", good: ["snake", "lizard", "turtle"], bad: ["frog", "fish", "earthworm"], why: "Reptiles are cold-blooded and have dry scales." },
      { prompt: "Photograph the birds: feathers, beaks and hollow bones", good: ["sparrow", "parrot", "eagle", "penguin", "hen"], bad: ["bat", "butterfly", "bee"], why: "Only birds have feathers; bats and insects fly without them." },
      { prompt: "Photograph the mammals: hair, and they feed their young on milk", good: ["cow", "bat", "rabbit", "elephant", "monkey"], bad: ["penguin", "hen", "turtle"], why: "Mammals have hair and mammary glands." },
      { prompt: "Photograph the flying mammal", good: ["bat"], bad: ["eagle", "sparrow", "butterfly"], why: "The bat is a mammal: it has fur and feeds its young on milk." },
      { prompt: "Photograph the invertebrates: no backbone", good: ["ant", "earthworm", "snail", "spider", "crab"], bad: ["fish", "frog", "snake"], why: "Most animals are invertebrates." },
      { prompt: "Photograph the cold-blooded vertebrates", good: ["fish", "frog", "snake", "lizard"], bad: ["cow", "sparrow", "dog"], why: "Fish, amphibians and reptiles cannot keep their body temperature constant." },
    ],
  }),
  // 8 · Cell biology, social health and disaster management
  sim(
    "s10-cell-explorer",
    "Cell Explorer",
    "Explore 3D plant and animal cells organelle by organelle.",
    ["Cell biology and biotechnology"],
    ["Pick a plant or an animal cell.", "Tap each part (or its button) to learn what it does. Drag to turn the cell.", "Find every part of both cells."],
    { engine: "cell", cells: ["plant", "animal"] },
  ),
  game("s10-disaster-drill", "Disaster Response Drill", "Earthquake, fire, flood, lightning and cyclone: reach safety before the hazard spreads.", ["Disaster management", "Social health"], {
    engine: "rescue",
    scenarios: ["earthquake", "fire", "flood", "lightning", "cyclone"],
  }),
];
