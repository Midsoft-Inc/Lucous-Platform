/** 3D activities for "Class 8 – Science" (7 chapters). */
import { game, sim } from "./types";

export const SCI8_ACTIVITIES = [
  // 1 · Microbes and health
  sim(
    "s8-outbreak-lab",
    "Outbreak Lab",
    "Watch a disease spread through a town of 120 people, then stop it with vaccination and hygiene.",
    ["Health and diseases", "Living world and classification of microbes"],
    ["Set how many people are vaccinated and whether people use masks and hand-washing.", "Start the outbreak and watch the graph of ill people.", "Finish every task in the list."],
    { engine: "disease" },
  ),
  game("s8-microbe-safari", "Microscope Hunt", "Look down a 3D microscope and find bacteria, viruses, fungi, protozoa and algae.", ["Living world and classification of microbes"], {
    engine: "safari",
    theme: "microscope",
    rounds: [
      { prompt: "Find the bacteria", good: ["bacteria"], bad: ["virus", "amoeba", "yeast", "algae"], why: "Bacteria are tiny single cells with no nucleus, often rod- or ball-shaped." },
      { prompt: "Find the virus", good: ["virus"], bad: ["bacteria", "paramecium", "yeast"], why: "Viruses are not cells; they are much smaller and can only multiply inside living cells." },
      { prompt: "Find the fungi", good: ["yeast", "mould", "mushroom"], bad: ["bacteria", "amoeba", "algae"], why: "Yeast, moulds and mushrooms are fungi." },
      { prompt: "Find the protozoa", good: ["amoeba", "paramecium"], bad: ["bacteria", "virus", "yeast", "algae"], why: "Protozoa like Amoeba and Paramecium are single-celled animal-like organisms." },
      { prompt: "Find the algae", good: ["algae"], bad: ["mould", "amoeba", "virus"], why: "Algae such as Spirogyra are green and make their own food." },
      { prompt: "Find the single-celled organisms", good: ["bacteria", "amoeba", "paramecium", "yeast"], bad: ["mushroom", "mould"], why: "Mushrooms and bread mould are made of many cells (threads)." },
      { prompt: "Find the microbe used to make bread rise", good: ["yeast"], bad: ["bacteria", "virus", "amoeba"], why: "Yeast ferments sugar and releases carbon dioxide, which makes dough rise." },
      { prompt: "Find the microbe that turns milk into curd", good: ["bacteria"], bad: ["yeast", "virus", "mould"], why: "Lactobacillus bacteria turn milk into curd." },
    ],
  }),
  // 2 · Force, electricity and magnetism
  sim(
    "s8-circuit-lab",
    "Electric Circuit Lab",
    "Test which materials conduct electricity, then connect bulbs in series and in parallel and remove one.",
    ["Current electricity and magnetism", "Force and pressure"],
    ["In Conductors and insulators, put a material in the gap and switch on.", "In Series and parallel, change the wiring and remove a bulb.", "Finish every task in the list."],
    { engine: "circuit", mode: "sim", tabs: ["materials", "series"] },
  ),
  game("s8-circuit-challenge", "Circuit Challenge", "Set the voltage or resistance so exactly the right current flows, using V = I × R.", ["Current electricity and magnetism"], { engine: "circuit", mode: "game", level: 1 }),
  // 3 · Atoms and matter
  sim(
    "s8-atom-builder",
    "Atom Builder",
    "Add protons, neutrons and electrons to build atoms, ions and isotopes, and see their electron shells.",
    ["Inside the atom"],
    ["Use + and − to add protons, neutrons and electrons.", "Watch the element, mass number, electronic configuration and valency change.", "Build every atom and ion in the list."],
    { engine: "atom" },
  ),
  game("s8-molecule-builder", "Molecule Builder", "Build elements and compounds atom by atom and learn their formulae.", ["Composition of matter"], { engine: "molecule", level: 1 }),
  // 4 · Metals, acids and bases, chemical change
  sim(
    "s8-acid-base-lab",
    "Acid and Base Lab",
    "Test household solutions with litmus, phenolphthalein, turmeric and universal indicator, then neutralise an acid drop by drop.",
    ["Introduction to acid and base", "Chemical change and chemical bond"],
    ["In Testing, pick a solution and an indicator.", "In Neutralisation, add base drop by drop until the pH is 7.", "Finish every task in the list."],
    { engine: "ph" },
  ),
  game("s8-equation-balancer", "Equation Balancer", "Balance chemical equations so no atom appears or disappears, on a 3D atom balance.", ["Chemical change and chemical bond", "Metals and nonmetals"], { engine: "reaction" }),
  // 5 · Cells, human body, ecosystems
  sim(
    "s8-ecosystem-lab",
    "Ecosystem Lab",
    "Watch grass, deer and tigers balance each other, remove the tigers to see what happens, and explore the energy pyramid.",
    ["Ecosystems"],
    ["Watch the populations and the graph settle into balance.", "Remove the tigers and watch the deer and grass.", "Open the pyramid of energy."],
    { engine: "ecosystem", mode: "sim" },
  ),
  game("s8-food-chains", "Food Chain Builder", "Build food chains link by link, from the producer to the top predator.", ["Ecosystems", "Cell and cell organelles", "Human body and organ system"], { engine: "ecosystem", mode: "game" }),
  // 6 · Heat, sound and light
  sim(
    "s8-sound-lab",
    "Sound Lab",
    "Change frequency and amplitude and hear the difference, bounce echoes off a wall, and race sound through air, water and steel.",
    ["Sound", "Measurement and effects of heat"],
    ["In Pitch and loudness, change the sliders and play the sound.", "In Echo, set the distance to the wall and clap.", "In Speed of sound, send a sound through three materials."],
    { engine: "sound", tabs: ["wave", "echo", "media"] },
  ),
  game("s8-laser-maze", "Reflection Maze", "The hardest mirror puzzles: bounce a laser off many mirrors onto its target.", ["Reflection of light"], { engine: "laser", level: 3 }),
  // 7 · Environment, materials, disasters, stars
  sim(
    "s8-star-life",
    "Life of a Star",
    "Follow a Sun-like star and a massive star from nebula to white dwarf or black hole.",
    ["Life cycle of stars"],
    ["Pick a Sun-like star or a massive star.", "Move through each stage of its life with the slider.", "Follow both stars to the end."],
    { engine: "space", tabs: ["stars", "solar"] },
  ),
  game("s8-disaster-rescue", "Disaster Rescue Drill", "Earthquake, fire, flood, lightning and cyclone: reach safety before the hazard spreads.", ["Disaster management", "Pollution", "Man-made materials"], {
    engine: "rescue",
    scenarios: ["earthquake", "fire", "flood", "lightning", "cyclone"],
  }),
];
