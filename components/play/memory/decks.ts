import { CLASS_DECKS } from "./class-decks";

/** Built-in flashcard decks used by every memory game. A card is a term and its meaning. */
export type Card = { front: string; back: string };
/** `grades` is the inclusive class range a built-in deck suits; custom decks have none. */
export type Deck = { id: string; title: string; subject: string; color: string; cards: Card[]; custom?: boolean; grades?: [number, number] };

const tables = (from: number, to: number): Card[] => {
  const out: Card[] = [];
  for (let a = from; a <= to; a++) for (const b of [3, 4, 6, 7, 8, 9]) out.push({ front: `${a} × ${b}`, back: String(a * b) });
  return out;
};

export const BUILTIN_DECKS: Deck[] = [
  ...CLASS_DECKS,
  { id: "tables-6-9", grades: [3, 5], title: "Times tables 6 to 9", subject: "Maths", color: "#F97316", cards: tables(6, 9) },
  {
    id: "maths-words", grades: [4, 7],
    title: "Maths words",
    subject: "Maths",
    color: "#EA580C",
    cards: [
      { front: "Perimeter", back: "Distance around a shape" },
      { front: "Area", back: "Space inside a flat shape" },
      { front: "Prime number", back: "Has exactly two factors: 1 and itself" },
      { front: "Factor", back: "A number that divides another exactly" },
      { front: "Multiple", back: "Result of multiplying a number by a whole number" },
      { front: "Fraction", back: "A part of a whole, like 3/4" },
      { front: "Numerator", back: "Top number of a fraction" },
      { front: "Denominator", back: "Bottom number of a fraction" },
      { front: "Right angle", back: "An angle of exactly 90°" },
      { front: "Radius", back: "Centre of a circle to its edge" },
      { front: "Diameter", back: "Straight line across a circle through the centre" },
      { front: "Average", back: "Sum of values ÷ number of values" },
      { front: "Equation", back: "A statement that two expressions are equal" },
      { front: "Parallel lines", back: "Lines that never meet" },
    ],
  },
  {
    id: "science-words", grades: [4, 7],
    title: "Science words",
    subject: "Science",
    color: "#16A34A",
    cards: [
      { front: "Photosynthesis", back: "Plants making food using sunlight" },
      { front: "Evaporation", back: "Liquid turning into vapour" },
      { front: "Condensation", back: "Vapour turning into liquid" },
      { front: "Herbivore", back: "Animal that eats only plants" },
      { front: "Carnivore", back: "Animal that eats only other animals" },
      { front: "Omnivore", back: "Animal that eats plants and animals" },
      { front: "Gravity", back: "Force that pulls objects towards Earth" },
      { front: "Friction", back: "Force that opposes motion between surfaces" },
      { front: "Conductor", back: "Material that lets electricity pass" },
      { front: "Insulator", back: "Material that blocks electricity or heat" },
      { front: "Habitat", back: "Natural home of a living thing" },
      { front: "Germination", back: "A seed starting to grow" },
      { front: "Mixture", back: "Substances mixed but not chemically joined" },
      { front: "Fossil", back: "Remains of ancient life preserved in rock" },
    ],
  },
  {
    id: "human-body", grades: [5, 8],
    title: "Human body",
    subject: "Science",
    color: "#DC2626",
    cards: [
      { front: "Heart", back: "Pumps blood around the body" },
      { front: "Lungs", back: "Take in oxygen, give out carbon dioxide" },
      { front: "Brain", back: "Controls thinking and the whole body" },
      { front: "Stomach", back: "Breaks down food with acid" },
      { front: "Kidneys", back: "Filter waste from the blood" },
      { front: "Liver", back: "Makes bile and cleans the blood" },
      { front: "Skeleton", back: "Supports and protects the body" },
      { front: "Small intestine", back: "Absorbs nutrients from food" },
      { front: "Skin", back: "Largest organ; protects the body" },
      { front: "Red blood cells", back: "Carry oxygen" },
      { front: "White blood cells", back: "Fight germs" },
      { front: "Platelets", back: "Help blood clot" },
    ],
  },
  {
    id: "elements", grades: [8, 10],
    title: "Elements 1 to 20",
    subject: "Science",
    color: "#7C3AED",
    cards: [
      ["H", "Hydrogen"], ["He", "Helium"], ["Li", "Lithium"], ["Be", "Beryllium"], ["B", "Boron"],
      ["C", "Carbon"], ["N", "Nitrogen"], ["O", "Oxygen"], ["F", "Fluorine"], ["Ne", "Neon"],
      ["Na", "Sodium"], ["Mg", "Magnesium"], ["Al", "Aluminium"], ["Si", "Silicon"], ["P", "Phosphorus"],
      ["S", "Sulphur"], ["Cl", "Chlorine"], ["Ar", "Argon"], ["K", "Potassium"], ["Ca", "Calcium"],
    ].map(([front, back]) => ({ front, back })),
  },
  {
    id: "solar-system", grades: [3, 6],
    title: "Solar system",
    subject: "Science",
    color: "#0EA5E9",
    cards: [
      { front: "Mercury", back: "Closest planet to the Sun" },
      { front: "Venus", back: "Hottest planet" },
      { front: "Earth", back: "The only planet known to have life" },
      { front: "Mars", back: "The Red Planet" },
      { front: "Jupiter", back: "Largest planet" },
      { front: "Saturn", back: "Planet famous for bright rings" },
      { front: "Uranus", back: "Planet that spins on its side" },
      { front: "Neptune", back: "Farthest planet from the Sun" },
      { front: "Moon", back: "Earth's natural satellite" },
      { front: "Sun", back: "The star at the centre of our solar system" },
      { front: "Asteroid belt", back: "Rocky ring between Mars and Jupiter" },
      { front: "Comet", back: "Icy body with a glowing tail" },
    ],
  },
  {
    id: "synonyms", grades: [3, 6],
    title: "Synonyms",
    subject: "English",
    color: "#2563EB",
    cards: [
      ["Happy", "Joyful"], ["Big", "Huge"], ["Quick", "Fast"], ["Begin", "Start"], ["Brave", "Courageous"],
      ["Smart", "Clever"], ["Angry", "Furious"], ["Tiny", "Minute"], ["Ancient", "Old"], ["Silent", "Quiet"],
      ["Gift", "Present"], ["Shout", "Yell"], ["Close", "Near"], ["Rich", "Wealthy"],
    ].map(([front, back]) => ({ front, back })),
  },
  {
    id: "antonyms", grades: [3, 6],
    title: "Antonyms",
    subject: "English",
    color: "#4F46E5",
    cards: [
      ["Hot", "Cold"], ["Early", "Late"], ["Generous", "Selfish"], ["Victory", "Defeat"], ["Ancient", "Modern"],
      ["Brave", "Cowardly"], ["Arrive", "Depart"], ["Accept", "Refuse"], ["Hollow", "Solid"], ["Increase", "Decrease"],
      ["Friend", "Enemy"], ["Expand", "Shrink"], ["Rough", "Smooth"], ["Visible", "Invisible"],
    ].map(([front, back]) => ({ front, back })),
  },
  {
    id: "hindi-words", grades: [1, 4],
    title: "Hindi ↔ English",
    subject: "Languages",
    color: "#DB2777",
    cards: [
      ["पानी", "Water"], ["किताब", "Book"], ["घर", "House"], ["सूरज", "Sun"], ["चाँद", "Moon"],
      ["पेड़", "Tree"], ["फूल", "Flower"], ["दोस्त", "Friend"], ["स्कूल", "School"], ["खाना", "Food"],
      ["आसमान", "Sky"], ["नदी", "River"],
    ].map(([front, back]) => ({ front, back })),
  },
  {
    id: "india-capitals", grades: [4, 8],
    title: "States & capitals of India",
    subject: "Social studies",
    color: "#CA8A04",
    cards: [
      ["Maharashtra", "Mumbai"], ["Karnataka", "Bengaluru"], ["Tamil Nadu", "Chennai"], ["West Bengal", "Kolkata"],
      ["Rajasthan", "Jaipur"], ["Uttar Pradesh", "Lucknow"], ["Gujarat", "Gandhinagar"], ["Kerala", "Thiruvananthapuram"],
      ["Bihar", "Patna"], ["Madhya Pradesh", "Bhopal"], ["Telangana", "Hyderabad"], ["Punjab", "Chandigarh"],
      ["Odisha", "Bhubaneswar"], ["Assam", "Dispur"],
    ].map(([front, back]) => ({ front, back })),
  },
  {
    id: "world-capitals", grades: [5, 10],
    title: "World capitals",
    subject: "Social studies",
    color: "#B45309",
    cards: [
      ["Japan", "Tokyo"], ["France", "Paris"], ["Australia", "Canberra"], ["Brazil", "Brasília"], ["Egypt", "Cairo"],
      ["Canada", "Ottawa"], ["Germany", "Berlin"], ["Nepal", "Kathmandu"], ["Kenya", "Nairobi"], ["Russia", "Moscow"],
      ["Italy", "Rome"], ["China", "Beijing"],
    ].map(([front, back]) => ({ front, back })),
  },
  {
    id: "computer-terms", grades: [3, 8],
    title: "Computer basics",
    subject: "Computers",
    color: "#0F766E",
    cards: [
      { front: "CPU", back: "The brain of the computer" },
      { front: "RAM", back: "Short-term working memory" },
      { front: "Keyboard", back: "Input device for typing" },
      { front: "Monitor", back: "Output device that shows pictures" },
      { front: "Algorithm", back: "Step-by-step instructions to solve a problem" },
      { front: "Bug", back: "A mistake in a program" },
      { front: "Loop", back: "Repeating instructions" },
      { front: "Internet", back: "A worldwide network of computers" },
      { front: "Browser", back: "App used to visit websites" },
      { front: "Password", back: "Secret word that protects an account" },
      { front: "Byte", back: "8 bits of data" },
      { front: "Software", back: "Programs that run on a computer" },
    ],
  },
];
