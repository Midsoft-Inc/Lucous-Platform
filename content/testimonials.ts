/**
 * SAMPLE testimonials shown on the home page.
 * Replace these with real, consented quotes from your learners and parents before launch.
 */
export type Testimonial = { quote: string; name: string; role: string };

export const TESTIMONIALS: Testimonial[] = [
  {
    quote: "My daughter actually asks to do maths now. The games make practice feel like play, and I can see exactly where she needs help.",
    name: "Parent of a Class 6 learner",
    role: "Pune",
  },
  {
    quote: "Short videos, then a game, then an assignment — the rhythm just works. I finished my first course in three weeks.",
    name: "Class 8 learner",
    role: "Bengaluru",
  },
  {
    quote: "The weak-topics view saves me hours. I know which concepts to revisit with each student before the next live class.",
    name: "Lucous teacher",
    role: "Mathematics",
  },
];
