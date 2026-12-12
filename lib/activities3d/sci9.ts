/** 3D activities for "Class 9 – Science" (7 chapters). */
import { game, sim } from "./types";

export const SCI9_ACTIVITIES = [
  // 1 · Laws of motion, work and energy
  sim(
    "s9-energy-ramp",
    "Energy Ramp Lab",
    "Release a ball on a 3D half-pipe and watch potential and kinetic energy swap, then add friction.",
    ["Work and energy", "Laws of motion"],
    ["Set the release height and mass, then release the ball.", "Watch the potential, kinetic and total energy bars.", "Turn on friction and watch where the energy goes."],
    { engine: "energy" },
  ),
  game("s9-force-puck", "Momentum Puck Slide", "Give pucks of different masses just the right push so friction stops them on the target.", ["Laws of motion"], { engine: "curling" }),
  // 2 · Current electricity and measurement of matter
  sim(
    "s9-ohm-lab",
    "Ohm's Law Lab",
    "Change voltage and resistance and read the ammeter, then compare series and parallel circuits.",
    ["Current electricity"],
    ["In Ohm's law, change the voltage and resistance and watch the current.", "In Series and parallel, change the wiring and remove a bulb.", "Finish every task in the list."],
    { engine: "circuit", mode: "sim", tabs: ["ohm", "series"] },
  ),
  game("s9-circuit-challenge", "Resistor Challenge", "Use Ohm's law and series and parallel combinations to hit target currents and resistances.", ["Current electricity", "Measurement of matter"], { engine: "circuit", mode: "game", level: 2 }),
  // 3 · Acids, bases, salts and carbon
  sim(
    "s9-acid-base-lab",
    "Acids, Bases and Salts Lab",
    "Test solutions with indicators and neutralise an acid with a base to make a salt.",
    ["Acids, bases and salts", "Substances in common use"],
    ["In Testing, pick a solution and an indicator.", "In Neutralisation, add base drop by drop until the pH is 7.", "Finish every task in the list."],
    { engine: "ph" },
  ),
  game("s9-carbon-builder", "Carbon Compound Builder", "Build methane, ethane, ethene, ethanol, ethanoic acid and more, atom by atom.", ["Carbon: an important element"], { engine: "molecule", level: 2 }),
  // 4 · Classification of plants, ecosystems, environment
  sim(
    "s9-energy-flow",
    "Energy Flow Lab",
    "Run a grass–deer–tiger food chain, see what happens when tigers are hunted, and explore the 10% law.",
    ["Energy flow in an ecosystem", "Environmental management"],
    ["Watch the populations settle into balance.", "Remove the tigers and watch the deer and grass.", "Open the pyramid of energy."],
    { engine: "ecosystem", mode: "sim" },
  ),
  game("s9-plant-kingdom", "Plant Kingdom Safari", "Photograph thallophytes, bryophytes, pteridophytes, gymnosperms and angiosperms on a 3D nature trail.", ["Classification of plants"], {
    engine: "safari",
    theme: "forest",
    rounds: [
      { prompt: "Photograph the thallophyte: no root, stem or leaves", good: ["algae"], bad: ["moss", "fern", "pine", "flower"], why: "Algae such as Spirogyra are thallophytes: their body is a simple thallus." },
      { prompt: "Photograph the bryophyte: the 'amphibian' of the plant kingdom", good: ["moss"], bad: ["fern", "algae", "flower", "pine"], why: "Mosses need water to reproduce, so they live in damp places." },
      { prompt: "Photograph the pteridophyte: with roots, stems and leaves, but no seeds", good: ["fern"], bad: ["moss", "pine", "flower", "grass"], why: "Ferns have vascular tissue but reproduce by spores." },
      { prompt: "Photograph the gymnosperm: naked seeds in cones", good: ["pine"], bad: ["tree", "flower", "grass", "lotus"], why: "Pine seeds are not enclosed in a fruit." },
      { prompt: "Photograph the angiosperms: seeds enclosed in fruits", good: ["tree", "flower", "grass", "lotus", "cactus"], bad: ["pine", "fern", "moss"], why: "Flowering plants make fruits that enclose their seeds." },
      { prompt: "Photograph the cryptogams: no flowers or seeds", good: ["algae", "moss", "fern"], bad: ["flower", "tree", "grass"], why: "Thallophytes, bryophytes and pteridophytes are cryptogams." },
      { prompt: "Photograph the phanerogams: plants that make seeds", good: ["pine", "tree", "flower", "grass"], bad: ["moss", "fern", "algae"], why: "Gymnosperms and angiosperms both bear seeds." },
      { prompt: "Photograph the monocot: parallel veins and fibrous roots", good: ["grass"], bad: ["tree", "cactus", "lotus"], why: "Grasses are monocots; mango, cactus and lotus are dicots." },
      { prompt: "Photograph the fungi: they are not plants at all", good: ["mushroom", "mould"], bad: ["moss", "fern", "algae"], why: "Fungi have no chlorophyll and feed on dead matter." },
    ],
  }),
  // 5 · Microbes and life processes
  sim(
    "s9-life-processes",
    "Life Processes Lab",
    "Follow food through the digestive system and see muscles move the skeleton.",
    ["Life processes in living organisms"],
    ["In Digestive system, tap each organ and swallow a bite of food.", "In Muscles, bend and straighten the arm.", "Finish every task in the list."],
    { engine: "body", tabs: ["digestive", "muscles"] },
  ),
  game("s9-microbe-hunt", "Useful and Harmful Microbes", "Under the microscope, find the microbes that make bread and curd and those that cause disease.", ["Useful and harmful microbes"], {
    engine: "safari",
    theme: "microscope",
    rounds: [
      { prompt: "Find the microbe that makes bread and idli batter rise", good: ["yeast"], bad: ["bacteria", "virus", "amoeba"], why: "Yeast ferments sugars and releases carbon dioxide." },
      { prompt: "Find the microbe that causes the common cold", good: ["virus"], bad: ["bacteria", "yeast", "algae"], why: "Colds and flu are caused by viruses, so antibiotics don't help." },
      { prompt: "Find the protozoan that can cause amoebic dysentery", good: ["amoeba"], bad: ["paramecium", "bacteria", "yeast"], why: "Entamoeba spreads through contaminated food and water." },
      { prompt: "Find the bacteria that turn milk into curd", good: ["bacteria"], bad: ["yeast", "virus", "mould"], why: "Lactobacillus turns milk sugar into lactic acid." },
      { prompt: "Find the fungi", good: ["yeast", "mould", "mushroom"], bad: ["bacteria", "algae", "amoeba"], why: "Yeast, moulds and mushrooms are fungi." },
      { prompt: "Find the green microbe that makes its own food", good: ["algae"], bad: ["mould", "virus", "amoeba"], why: "Algae contain chlorophyll." },
      { prompt: "Find the microbe that spoils bread", good: ["mould"], bad: ["algae", "paramecium", "virus"], why: "Bread mould (Rhizopus) grows on moist bread." },
    ],
  }),
  // 6 · Light, sound and heredity
  sim(
    "s9-heredity-lab",
    "Mendel's Pea Plant Lab",
    "Cross tall and dwarf pea plants, read the Punnett square, and discover Mendel's 3 : 1 ratio.",
    ["Heredity and variation"],
    ["Choose the genes of each parent.", "Press Breed and read the Punnett square and the plants.", "Do every cross in the list."],
    { engine: "genetics", mode: "sim" },
  ),
  game("s9-reflection-maze", "Reflection Maze", "Bounce a laser off mirrors onto its target using the laws of reflection.", ["Reflection of light", "Study of sound"], { engine: "laser", level: 3 }),
  // 7 · ICT, biotechnology and telescopes
  sim(
    "s9-lens-lab",
    "Light and Lens Lab",
    "Bend light through water, glass and diamond, and draw ray diagrams for convex and concave lenses, as used in telescopes.",
    ["Observing space: telescopes", "Introduction to biotechnology", "Information communication technology (ICT)"],
    ["In Refraction, change the angle and the material.", "In Lenses and images, move the object and switch lens types.", "Finish every task in the list."],
    { engine: "optics", mode: "sim", tabs: ["refraction", "lens"] },
  ),
  game("s9-focus-projector", "Focus the Projector", "Slide the screen until the candle's image is sharp, using the lens formula.", ["Observing space: telescopes"], { engine: "optics", mode: "game" }),
];
