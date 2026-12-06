/** 3D activities for "Class 5 – Play, Do, Learn" (3 chapters). */
import { game, shuffled, sim, type StackRound } from "./types";

export const PDL5_ACTIVITIES = [
  // 1 · Health, games and physical activities
  sim(
    "p5-play-park",
    "Healthy Play Park",
    "Explore a 3D playground to learn movements, games, exercises and healthy habits.",
    ["Health", "Various movements", "Various games", "Exercises"],
    ["Drag to look around the park. Tap each thing with a marker.", "Read or listen to the movement, game or healthy habit.", "Visit everything to finish."],
    {
      engine: "explore",
      scene: "park",
      hotspots: [
        { model: "ball", label: "Ball games", info: "Football, kho-kho and throwball build speed, aim and team spirit. Warm up before you play." },
        { model: "swing", label: "Swing", info: "Swinging builds balance. Hold the chains firmly and wait for your turn." },
        { model: "slide", label: "Slide", info: "Climb the ladder step by step and slide down feet first. Never climb up the slide." },
        { model: "tree", label: "Yoga corner", info: "Try tree pose (vrikshasana): stand on one leg and join your hands. It builds balance and focus." },
        { model: "bench", label: "Rest and water", info: "Rest after exercise and drink water. Your body needs it to cool down." },
        { model: "kite", label: "Outdoor fun", info: "Running, skipping and flying kites in fresh air keep your heart and lungs strong." },
        { model: "dog", label: "Movements", info: "Walk, run, hop, skip, jump and crawl. Each movement uses different muscles." },
      ],
    },
  ),
  game("p5-health-runner", "Healthy Habit Runner", "Run through the gate with the healthy choice or the right movement.", ["Health", "Various movements", "Exercises", "Various games"], {
    engine: "runner",
    theme: "road",
    rounds: [
      { prompt: "Before a game you should…", options: ["Warm up", "Eat a big meal", "Sleep"], answer: "Warm up" },
      { prompt: "After exercise, drink…", options: ["Water", "Cola", "Nothing"], answer: "Water" },
      { prompt: "Jumping on one leg is called…", options: ["Hopping", "Crawling", "Rolling"], answer: "Hopping" },
      { prompt: "Kho-kho is a…", options: ["Team game", "Board game", "Water sport"], answer: "Team game" },
      { prompt: "How many hours should children sleep?", options: ["9 to 11", "4 to 5", "15 to 16"], answer: "9 to 11" },
      { prompt: "Which is a healthy snack?", options: ["Fruit", "Chips", "Candy"], answer: "Fruit" },
      { prompt: "Vrikshasana (tree pose) improves…", options: ["Balance", "Hearing", "Taste"], answer: "Balance" },
      { prompt: "Wash your hands before…", options: ["Eating", "Sleeping", "Reading"], answer: "Eating" },
      { prompt: "Skipping with a rope makes your…", options: ["Heart strong", "Eyes weak", "Teeth white"], answer: "Heart strong" },
      { prompt: "In a relay race, you pass the…", options: ["Baton", "Bat", "Net"], answer: "Baton" },
      { prompt: "Good posture means sitting…", options: ["Straight", "Bent over", "Lying down"], answer: "Straight" },
    ],
  }),
  // 2 · Work education and practical activities
  sim(
    "p5-work-town",
    "Productive Work Town",
    "Meet the people of a 3D town and learn need-based, interest and productive activities.",
    ["Need-based activities", "Activities of interest", "Skill-based activities", "Productive fields of work"],
    ["Drag to look around the town. Tap each person.", "Learn the activity and the skill it builds.", "Meet everyone to finish."],
    {
      engine: "explore",
      scene: "town",
      hotspots: [
        { model: "farmer", label: "Gardening", info: "A productive field of work. Grow vegetables and flowers; it builds patience and care." },
        { model: "tailor", label: "Stitching", info: "A need-based skill: sew on a button or mend a tear in your clothes." },
        { model: "potter", label: "Clay work", info: "An activity of interest: shape clay into pots, diyas and toys." },
        { model: "carpenter", label: "Woodwork", info: "A skill-based activity: measure, cut and join wood safely with an adult." },
        { model: "cobbler", label: "Recycling", info: "Reuse old shoes, boxes and bottles to make useful things." },
        { model: "teacher", label: "Paper craft", info: "Make paper bags, envelopes and greeting cards. Paper bags reduce plastic use." },
        { model: "doctor", label: "First aid", info: "A need-based skill: clean a small cut, cover it and tell an adult." },
      ],
    },
  ),
  game("p5-steps-builder", "Do It Step by Step", "Put the steps of practical activities in the right order.", ["Need-based activities", "Skill-based activities", "Productive fields of work"], {
    engine: "stacker",
    rounds: (): StackRound[] =>
      shuffled<StackRound>([
        { prompt: "Make a paper bag", sequence: ["Fold paper", "Glue sides", "Fold base", "Add handle"] },
        { prompt: "Sew on a button", sequence: ["Thread needle", "Place button", "Stitch", "Knot"] },
        { prompt: "Grow a plant", sequence: ["Fill soil", "Sow seed", "Water", "Sunlight"] },
        { prompt: "Make lemonade", sequence: ["Squeeze lemon", "Add water", "Add sugar", "Stir"] },
        { prompt: "Wash your plate", sequence: ["Scrape food", "Soap", "Rinse", "Dry"] },
        { prompt: "Make a greeting card", sequence: ["Fold card", "Draw", "Colour", "Write"] },
        { prompt: "Make a clay diya", sequence: ["Knead clay", "Shape", "Dry", "Paint"] },
        { prompt: "Pack a school bag", sequence: ["Timetable", "Books", "Pencil box", "Water bottle"] },
        { prompt: "Make compost", sequence: ["Collect peels", "Pit", "Cover soil", "Wait"] },
        { prompt: "Clean your room", sequence: ["Pick up", "Dust", "Sweep", "Mop"] },
      ]),
  }),
  // 3 · Art, music, dance and drama
  sim(
    "p5-rangoli-studio",
    "Rangoli Mirror Studio",
    "Design a rangoli-style pattern on tiles and watch the mirror make it symmetrical.",
    ["Picture", "Sculpture"],
    ["Pick a colour and tap tiles to paint your design.", "The mirror copies every tile, just like a rangoli. Try a sideways mirror too.", "Finish a mirror challenge without the mirror."],
    { engine: "symmetry" },
  ),
  game("p5-instrument-sorter", "Music Instrument Sorter", "Sort each Indian instrument into string, wind or percussion.", ["Instrumental music", "Singing"], {
    engine: "sorter",
    prompt: "How is this instrument played?",
    bins: ["String", "Wind", "Percussion"],
    items: [
      { label: "sitar", bin: "String" },
      { label: "veena", bin: "String" },
      { label: "violin", bin: "String" },
      { label: "sarangi", bin: "String" },
      { label: "flute (bansuri)", bin: "Wind" },
      { label: "shehnai", bin: "Wind" },
      { label: "trumpet", bin: "Wind" },
      { label: "tabla", bin: "Percussion" },
      { label: "dholak", bin: "Percussion" },
      { label: "mridangam", bin: "Percussion" },
      { label: "manjira", bin: "Percussion" },
      { label: "guitar", bin: "String" },
    ],
  }),
];
