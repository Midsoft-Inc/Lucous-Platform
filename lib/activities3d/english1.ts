/** 3D activities for "Class 1 – English" (5 chapters). */
import { choose, game, makeRounds, pickOne, shuffled, sim, type Round } from "./types";

const LOWER = "abcdefghijklmnopqrstuvwxyz".split("");
const UPPER = LOWER.map((l) => l.toUpperCase());
const VOWELS = ["A", "E", "I", "O", "U"];
const CONSONANTS = UPPER.filter((l) => !VOWELS.includes(l));

function alphabetRounds(): Round[] {
  return makeRounds(10, (i) => {
    const kind = i % 4;
    if (kind === 0) return choose("Pop the vowel!", pickOne(VOWELS), CONSONANTS, 4);
    if (kind === 1) {
      const k = Math.floor(Math.random() * 26);
      return choose(`Pop the small letter for ${UPPER[k]}`, LOWER[k]!, LOWER, 4);
    }
    if (kind === 2) {
      const k = 1 + Math.floor(Math.random() * 24);
      return choose(`Which letter comes after ${UPPER[k]}?`, UPPER[k + 1]!, [UPPER[k - 1]!, UPPER[k]!, UPPER[(k + 5) % 26]!, UPPER[(k + 9) % 26]!], 4);
    }
    const k = Math.floor(Math.random() * 26);
    return choose(`Pop the capital letter for ${LOWER[k]}`, UPPER[k]!, UPPER, 4);
  });
}

const SPELL = [
  ["CAT", "a pet that says meow"],
  ["DOG", "a pet that barks"],
  ["SUN", "it shines in the sky"],
  ["PEN", "we write with it"],
  ["BUS", "it takes us to school"],
  ["HEN", "it lays eggs"],
  ["CUP", "we drink from it"],
  ["HAT", "we wear it on our head"],
  ["RUN", "an action word: move fast"],
  ["SIT", "an action word: take a seat"],
  ["FAN", "it keeps us cool"],
  ["BAT", "we hit a ball with it"],
  ["UP", "opposite of down"],
  ["IN", "opposite of out"],
] as const;

export const ENGLISH1_ACTIVITIES = [
  // 1 · Alphabet
  sim(
    "e1-alphabet-cubes",
    "Alphabet Cube Lab",
    "Spin 26 letter cubes in 3D: capital and small letters, vowels and consonants.",
    ["Capital and small letters", "Vowels and consonants"],
    [
      "Tap any letter cube to bring it to the front.",
      "Press Flip to see its small letter, and listen to its word.",
      "Find all five vowels (orange cubes) and open 8 cubes to finish.",
    ],
    { engine: "letters", mode: "alphabet" },
  ),
  game("e1-letter-balloons", "Letter Balloon Pop", "Pop the balloon with the right letter: vowels, small letters, capitals and letter order.", ["Capital and small letters", "Vowels and consonants", "A–Z order"], {
    engine: "shooter",
    theme: "balloons",
    rounds: alphabetRounds,
  }),
  // 2 · Words
  sim(
    "e1-word-workshop",
    "Word Workshop",
    "Build two- and three-letter words from floating letter blocks.",
    ["Two-letter words", "Three-letter words", "Naming and action words"],
    ["Read the clue for the word.", "Tap the letter blocks in order to build the word on the shelf.", "Build 4 words to finish. Press Next word for more."],
    {
      engine: "letters",
      mode: "words",
      words: [
        { word: "CAT", hint: "A naming word: a pet that says meow" },
        { word: "SUN", hint: "A naming word: it shines in the sky" },
        { word: "RUN", hint: "An action word: move very fast" },
        { word: "UP", hint: "A two-letter word: the opposite of down" },
        { word: "BUS", hint: "A naming word: it takes us to school" },
        { word: "SIT", hint: "An action word: take a seat" },
        { word: "PEN", hint: "A naming word: we write with it" },
        { word: "GO", hint: "A two-letter word: the opposite of stop" },
      ],
    },
  ),
  game("e1-spell-builder", "Spell Builder", "Tap letter blocks in order to spell words. Watch out for the extra letter!", ["Two-letter words", "Three-letter words"], {
    engine: "stacker",
    rounds: () =>
      shuffled(SPELL).map(([w, hint]) => ({
        prompt: `Spell ${w} (${hint})`,
        sequence: w.split(""),
        extras: [pickOne(CONSONANTS.filter((c) => !w.includes(c)))],
      })),
  }),
  // 3 · Grammar
  sim(
    "e1-plural-machine",
    "One-to-Many Machine",
    "Feed a word into the machine and watch it come out as many: cat → cats, box → boxes.",
    ["One and many", "Singular and plural"],
    ["Tap a word card to drop it into the machine.", "Watch the gears turn and read the new word that comes out.", "Feed 5 words to finish. Listen to each pair."],
    {
      engine: "machine",
      name: "One-to-Many Machine",
      rule: "One → Many",
      pairs: [
        ["cat", "cats"],
        ["box", "boxes"],
        ["bus", "buses"],
        ["apple", "apples"],
        ["fox", "foxes"],
        ["baby", "babies"],
        ["man", "men"],
        ["tree", "trees"],
      ],
    },
  ),
  game("e1-a-or-an", "A or An Sorter", "Send each word into the 'a' bin or the 'an' bin.", ["A, An, The"], {
    engine: "sorter",
    prompt: "Does it take 'a' or 'an'? Sort each word.",
    bins: ["a", "an"],
    items: [
      { label: "apple", bin: "an" },
      { label: "ball", bin: "a" },
      { label: "egg", bin: "an" },
      { label: "umbrella", bin: "an" },
      { label: "dog", bin: "a" },
      { label: "owl", bin: "an" },
      { label: "cup", bin: "a" },
      { label: "elephant", bin: "an" },
      { label: "tree", bin: "a" },
      { label: "orange", bin: "an" },
      { label: "kite", bin: "a" },
      { label: "ice cream", bin: "an" },
    ],
  }),
  // 4 · Sentences
  sim(
    "e1-where-is-the-ball",
    "Where Is the Ball?",
    "Move a ball in, on, under, behind, beside and between boxes and read the sentence.",
    ["Prepositions"],
    ["Tap a position word to move the ball.", "Read the sentence that appears.", "Try every word, then answer 3 'Where is the ball?' questions."],
    { engine: "prepositions" },
  ),
  game("e1-sentence-runner", "Sentence Runner", "Run through the gate with the word that completes the sentence.", ["This, That, These, Those", "He, She, It, They", "Describing words"], {
    engine: "runner",
    theme: "road",
    rounds: [
      { prompt: "___ is my book. (one book, near me)", options: ["This", "These", "Those"], answer: "This" },
      { prompt: "___ are my shoes. (many, near me)", options: ["These", "This", "That"], answer: "These" },
      { prompt: "___ is a kite in the sky. (one, far away)", options: ["That", "These", "Those"], answer: "That" },
      { prompt: "___ are birds on the tree. (many, far away)", options: ["Those", "This", "That"], answer: "Those" },
      { prompt: "Ravi is a boy. ___ is tall.", options: ["He", "She", "It"], answer: "He" },
      { prompt: "Meena is a girl. ___ sings well.", options: ["She", "He", "They"], answer: "She" },
      { prompt: "The puppy is hungry. ___ wants milk.", options: ["It", "She", "They"], answer: "It" },
      { prompt: "Ravi and Meena are friends. ___ play together.", options: ["They", "He", "It"], answer: "They" },
      { prompt: "The elephant is very ___.", options: ["big", "run", "under"], answer: "big" },
      { prompt: "The sky is ___.", options: ["blue", "jump", "on"], answer: "blue" },
      { prompt: "The cat is ___ the box. (inside it)", options: ["in", "on", "big"], answer: "in" },
      { prompt: "Sugar is ___.", options: ["sweet", "sing", "they"], answer: "sweet" },
    ],
  }),
  // 5 · Read and speak
  sim(
    "e1-picture-park",
    "Picture Talk Park",
    "Explore a 3D park and describe each thing you find in a simple sentence.",
    ["Picture description", "Simple sentences", "Reading practice"],
    ["Drag to turn the park. Tap any glowing thing to visit it.", "Read the sentence aloud, or press the speaker to hear it.", "Visit everything in the park to finish."],
    {
      engine: "explore",
      scene: "park",
      hotspots: [
        { model: "tree", label: "Tree", info: "This is a tall green tree. Birds sit on it." },
        { model: "slide", label: "Slide", info: "This is a yellow slide. Children slide down it." },
        { model: "swing", label: "Swing", info: "This is a red swing. I swing high and low." },
        { model: "dog", label: "Dog", info: "This is a brown dog. It wags its tail." },
        { model: "ball", label: "Ball", info: "This is a red ball. It is round." },
        { model: "kite", label: "Kite", info: "This is a pink kite. It flies in the sky." },
        { model: "bench", label: "Bench", info: "This is a wooden bench. Grandpa sits on it." },
      ],
    },
  ),
  game("e1-rhyme-catch", "Rhyme and Opposite Catch", "Catch the falling fruit with the rhyming word or the opposite.", ["Rhyming words", "Opposite words"], {
    engine: "catch",
    rounds: [
      { prompt: "Catch the word that rhymes with CAT", options: ["hat", "dog", "sun"], answer: "hat" },
      { prompt: "Catch the word that rhymes with SUN", options: ["fun", "pen", "cup"], answer: "fun" },
      { prompt: "Catch the word that rhymes with BALL", options: ["tall", "bell", "bat"], answer: "tall" },
      { prompt: "Catch the word that rhymes with STAR", options: ["car", "sun", "stop"], answer: "car" },
      { prompt: "Catch the word that rhymes with BED", options: ["red", "bad", "bud"], answer: "red" },
      { prompt: "Catch the opposite of BIG", options: ["small", "tall", "fat"], answer: "small" },
      { prompt: "Catch the opposite of HOT", options: ["cold", "warm", "sun"], answer: "cold" },
      { prompt: "Catch the opposite of UP", options: ["down", "on", "top"], answer: "down" },
      { prompt: "Catch the opposite of DAY", options: ["night", "sun", "play"], answer: "night" },
      { prompt: "Catch the opposite of HAPPY", options: ["sad", "glad", "funny"], answer: "sad" },
      { prompt: "Catch the opposite of OPEN", options: ["close", "door", "push"], answer: "close" },
      { prompt: "Catch the word that rhymes with CAKE", options: ["lake", "cook", "kite"], answer: "lake" },
    ],
  }),
];
