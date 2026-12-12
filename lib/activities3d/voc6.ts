/** 3D activities for "Class 6 – Vocational Education" (3 projects). */
import { game, shuffled, sim, type StackRound } from "./types";

export const VOC6_ACTIVITIES = [
  // 1 · Work with life forms: kitchen garden and biodiversity register
  sim(
    "v6-kitchen-garden",
    "School Kitchen Garden",
    "Sow seeds, water, add compost and manage sunlight in a 3D garden bed, day by day, until harvest.",
    ["School kitchen garden"],
    ["Pick seeds and tap a bed to sow them. Use the watering can and compost.", "Press Next day to let time pass. Plants need water every day, but not too much.", "Grow, harvest and finish every task in the list."],
    { engine: "garden" },
  ),
  game("v6-biodiversity-register", "Biodiversity Survey", "Survey a 3D school campus and photograph the living things your register needs.", ["Biodiversity register"], {
    engine: "safari",
    theme: "forest",
    rounds: [
      { prompt: "Record the pollinators that visit flowers", good: ["bee", "butterfly"], bad: ["snail", "earthworm", "spider", "lizard"], why: "Bees and butterflies carry pollen from flower to flower." },
      { prompt: "Record the decomposers that recycle dead matter", good: ["mushroom", "mould", "earthworm"], bad: ["sparrow", "cow", "flower", "parrot"], why: "Fungi and earthworms break down dead leaves into rich soil." },
      { prompt: "Record the birds on campus", good: ["sparrow", "parrot", "eagle", "hen"], bad: ["bat", "butterfly", "monkey", "rabbit"], why: "Bats and butterflies fly, but only birds have feathers." },
      { prompt: "Record the trees for the tree census", good: ["tree", "pine"], bad: ["fern", "grass", "moss", "cactus"], why: "Ferns, grass and moss are small plants, not trees." },
      { prompt: "Record the creatures with eight legs", good: ["spider"], bad: ["ant", "bee", "butterfly", "crab"], why: "Spiders have eight legs; insects have six; crabs have ten." },
      { prompt: "Record the animals that help farmers by eating pests", good: ["frog", "lizard", "sparrow", "snake"], bad: ["cow", "camel", "rabbit"], why: "Frogs, lizards, birds and snakes eat insects and rats that damage crops." },
      { prompt: "Record the plants that grow in damp, shady places", good: ["fern", "moss", "mushroom"], bad: ["cactus", "grass", "flower"], why: "Cactus and grass love the sun; mosses and ferns need damp shade." },
      { prompt: "Record the animals with a hard shell", good: ["snail", "turtle", "crab"], bad: ["earthworm", "frog", "snake", "ant"], why: "Snails, turtles and crabs carry a hard shell for protection." },
    ],
  }),
  // 2 · Work with machines and materials: makers skills, animation and games
  sim(
    "v6-animation-studio",
    "Animation Studio",
    "Make a frame-by-frame animation of a bouncing ball, use onion skinning and change the frames per second.",
    ["Animation and games"],
    ["Tap the stage to place the ball for the current frame.", "Add frames, moving the ball a little each time. The faint ball shows the frame before.", "Play it at different speeds and finish every task."],
    { engine: "animator" },
  ),
  game("v6-maker-materials", "Maker's Material Lab", "Pick the right material for each part of things makers build, and test them.", ["Makers skills"], {
    engine: "materials",
    objects: ["pan", "wire", "window", "raincoat", "bucket", "bottle", "tyre", "screwdriver", "shirt"],
  }),
  // 3 · Work in human services: school museum and fireless cooking
  sim(
    "v6-fireless-meal",
    "Fireless Cooking Planner",
    "Plan a tasty, healthy meal that needs no fire, and check its nutrients on a 3D thali.",
    ["Fireless cooking"],
    ["Tap foods to add them to the thali. Foods that need a stove won't count.", "Watch the nutrient bars as you build the meal.", "Finish every task in the list."],
    {
      engine: "plate",
      mode: "sim",
      goals: [
        { check: "fireless", label: "Choose only foods that need no fire" },
        { check: "protein", label: "Make it rich in protein" },
        { check: "vitC", label: "Add a source of vitamin C" },
        { check: "nojunk", label: "Keep out junk food" },
      ],
    },
  ),
  game("v6-museum-and-kitchen", "Museum and Kitchen Steps", "Put the steps of fireless recipes, kitchen hygiene and setting up a school museum in the right order.", ["School artifact museum", "Fireless cooking"], {
    engine: "stacker",
    rounds: (): StackRound[] =>
      shuffled<StackRound>([
        { prompt: "Make sprout chaat", sequence: ["Wash hands", "Soak moong", "Let it sprout", "Add veggies", "Serve"] },
        { prompt: "Make a fruit salad", sequence: ["Wash hands", "Wash fruit", "Chop fruit", "Add lemon", "Serve"] },
        { prompt: "Make dahi poha", sequence: ["Rinse poha", "Soften it", "Add curd", "Add salt", "Serve"] },
        { prompt: "Kitchen hygiene first", sequence: ["Tie hair", "Wash hands", "Clean counter", "Cover food"] },
        { prompt: "Add an artifact to the museum", sequence: ["Collect", "Clean", "Label", "Display"] },
        { prompt: "Register a museum object", sequence: ["Give number", "Measure", "Describe", "Photograph", "Enter in register"] },
        { prompt: "Set up the museum display", sequence: ["Pick theme", "Arrange", "Add cards", "Invite visitors"] },
        { prompt: "Make a lemon sherbet", sequence: ["Wash hands", "Squeeze lemon", "Add water", "Add jaggery", "Stir and serve"] },
        { prompt: "Clean up after cooking", sequence: ["Collect waste", "Compost peels", "Wash utensils", "Wipe counter"] },
        { prompt: "Make a bhel", sequence: ["Wash hands", "Take puffed rice", "Add veggies", "Add chutney", "Serve"] },
      ]),
  }),
];
