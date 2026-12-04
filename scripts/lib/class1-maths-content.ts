/**
 * Content for the "Class 1 – Maths" course: 8 chapters (Video → Simulation →
 * Game → Quiz → Assignment) and a final "Class 1 Maths Test".
 */
import type { ActivityKey } from "@/lib/activities";

/** [question, options, index of the correct option, explanation] */
export type Mcq = [string, string[], number, string];

export type Chapter = {
  title: string;
  description: string;
  covers: string[];
  topics: string[];
  video: { title: string; summary: string; minutes: number };
  simulation: { key: ActivityKey; title: string; summary: string };
  game: { key: ActivityKey; title: string; summary: string };
  quiz: Mcq[];
  worksheet: { title: string; instructions: string; questions: string[] };
};

export const CLASS1_COURSE = {
  slug: "class-1-maths",
  title: "Class 1 – Maths",
  shortDescription:
    "The complete Class 1 maths journey in 8 playful chapters: numbers to 99, addition and subtraction, shapes, patterns, time, money and more, learnt through videos, games and simulations.",
  description: `Class 1 – Maths turns the full first-grade maths syllabus into an adventure your child will look forward to every day. All 29 textbook chapters are grouped into 8 easy chapters, and every chapter follows the same simple learning path:

1. **Watch** – a short, friendly video explains the idea with everyday examples.
2. **Explore** – a hands-on simulation lets your child move, build and test the idea themselves (drag a puppy around a park, roll objects down a ramp, bundle sticks into tens, set a clock…).
3. **Play** – an educational game with 10 rounds, stars, sounds and read-aloud instructions turns practice into fun.
4. **Check** – a short multiple-choice quiz shows what has been understood. Answers and explanations appear right after submitting.
5. **Practise on paper** – a printable PDF worksheet builds writing and problem-solving skills. Upload a photo of the completed sheet for the teacher to grade.

The course ends with the **Class 1 Maths Test**, a 20-question final assessment covering every chapter, with a detailed result and weak-topic report.

**What makes it special**
- Built for 5–7 year olds: big buttons, colourful pictures, and every instruction can be read aloud.
- Learning by doing: 8 simulations and 8 games that teach rather than just test.
- Parents see progress, scores, weak topics and worksheet feedback in the parent portal.
- XP, levels, streaks and badges keep children motivated.

**Chapters**
1. Understanding Our Surroundings
2. Shapes Around Us
3. Learning Numbers 0–10
4. Introduction to Addition and Subtraction
5. Understanding Numbers 11–20
6. Number Comparison and Counting Skills
7. Exploring Numbers and Patterns
8. Everyday Mathematics`,
  price: 1999,
  discountPrice: 999,
  category: "Mathematics",
  level: "BEGINNER" as const,
  whatYoullLearn: [
    "Use position words: near/far, above/below, inside/outside, before/after",
    "Recognise circles, squares, triangles and rectangles, and know what rolls or slides",
    "Read, write, count and compare numbers from 0 to 99",
    "Add and subtract within 18 using pictures, number lines and counting on/back",
    "Put numbers in ascending and descending order and read simple picture graphs",
    "Spot and continue shape and number patterns",
    "Tell the time in hours, use Indian coins and notes, measure and share equally",
  ],
  requirements: [
    "No prior maths knowledge needed, suitable for ages 5 to 7",
    "A tablet, laptop or computer with sound (instructions can be read aloud)",
    "A printer or notebook for the worksheets (optional)",
    "A parent nearby for the first few lessons is helpful",
  ],
};

export const CLASS1_CHAPTERS: Chapter[] = [
  {
    title: "Chapter 1 · Understanding Our Surroundings",
    description: "My Village, Where is a Cock?, Before–After and Near–Far: describing where things are and the order things happen in.",
    covers: ["My Village", "Where is a Cock?", "Before–After", "Near–Far"],
    topics: ["Near and far", "Above and below", "Before and after"],
    video: {
      title: "Video: Understanding Our Surroundings",
      summary: "A walk through a village to learn position words: near and far, above and below, inside and outside, and what happens before and after.",
      minutes: 10,
    },
    simulation: { key: "position-playground", title: "Simulation: Position Playground", summary: "Drag the puppy around the park and watch the position words change." },
    game: { key: "village-detective", title: "Game: Village Detective", summary: "Find the right picture: which is near, far, above, below, before or after?" },
    quiz: [
      ["A bird is sitting on top of a tree. The bird is ___ the tree.", ["below", "above", "inside", "behind"], 1, "Something on top of the tree is above it."],
      ["Riya's house is 2 steps from school. Aman's house is 200 steps away. Whose house is NEAR the school?", ["Aman's", "Riya's", "Both", "Neither"], 1, "2 steps is a short distance, so Riya's house is near."],
      ["What do we do BEFORE eating food?", ["Sleep", "Wash our hands", "Go to school", "Play cricket"], 1, "We always wash our hands before eating."],
      ["A cat is hiding under the table. The cat is ___ the table.", ["above", "on", "below", "far"], 2, "Under the table means below the table."],
      ["Which comes AFTER the chick hatches from the egg?", ["The egg is laid", "The chick grows into a hen", "The egg is cooked", "Nothing"], 1, "First the egg, then the chick hatches, after that it grows into a hen."],
    ],
    worksheet: {
      title: "Worksheet 1: Where Is It?",
      instructions: "Read each question with an adult. Write or draw your answer in the space given. Look around your home to help you!",
      questions: [
        "Draw a bird ABOVE a tree and a dog BELOW the tree.",
        "Name one thing that is NEAR your bed and one thing that is FAR from your bed.",
        "Write 'before' or 'after': We brush our teeth ______ we go to bed.",
        "Write 'before' or 'after': We wear shoes ______ we wear socks.",
        "Draw a ball INSIDE a box and a cat OUTSIDE the box.",
        "Look out of your window. Name two things you can see that are far away.",
      ],
    },
  },
  {
    title: "Chapter 2 · Shapes Around Us",
    description: "My Shape and Rolling–Sliding: spotting circles, squares, triangles and rectangles around us, and discovering which objects roll or slide.",
    covers: ["My Shape", "Rolling–Sliding"],
    topics: ["Shapes", "Rolling and sliding"],
    video: {
      title: "Video: Shapes Around Us",
      summary: "Find circles, squares, triangles and rectangles at home and in the market, then test which objects roll and which slide.",
      minutes: 10,
    },
    simulation: { key: "roll-or-slide", title: "Simulation: Roll or Slide Ramp", summary: "Guess, then let go! See which objects roll and which slide down the ramp." },
    game: { key: "shape-sorter", title: "Game: Shape Sorter", summary: "Sort everyday objects into the right shape basket." },
    quiz: [
      ["What shape is a one-rupee coin?", ["Triangle", "Square", "Circle", "Rectangle"], 2, "A coin is round, so it is a circle."],
      ["A slice of pizza looks like a ___.", ["circle", "triangle", "square", "rectangle"], 1, "A pizza slice has 3 sides and 3 corners: a triangle."],
      ["Which of these will ROLL down a slope?", ["A book", "A brick", "A ball", "A box"], 2, "A ball is round all over, so it rolls."],
      ["A door is shaped like a ___.", ["rectangle", "circle", "triangle", "square"], 0, "A door has 4 sides: 2 long and 2 short. That is a rectangle."],
      ["How many corners does a square have?", ["3", "4", "5", "0"], 1, "A square has 4 equal sides and 4 corners."],
    ],
    worksheet: {
      title: "Worksheet 2: Shape Hunt",
      instructions: "Go on a shape hunt at home with an adult. Draw or write your answers.",
      questions: [
        "Draw a circle, a square, a triangle and a rectangle.",
        "Name 2 things at home that are shaped like a circle.",
        "Name 2 things at home that are shaped like a rectangle.",
        "How many sides does a triangle have? ______",
        "Write ROLL or SLIDE: a ball ______, a book ______, a bangle ______.",
        "Draw a house using only triangles, squares and rectangles.",
      ],
    },
  },
  {
    title: "Chapter 3 · Learning Numbers 0–10",
    description: "Introducing 1 to 9, Introducing 0 and Introducing 10: counting objects, reading and writing numerals and number names.",
    covers: ["Introducing 1 to 9", "Introducing 0", "Introducing 10"],
    topics: ["Numbers 0 to 10", "Counting"],
    video: {
      title: "Video: Learning Numbers 0–10",
      summary: "Count fruits, fingers and friends from 1 to 10, learn that zero means nothing at all, and write each number and its name.",
      minutes: 12,
    },
    simulation: { key: "ten-frame", title: "Simulation: Ten Frame Builder", summary: "Add and remove counters to build every number from 0 to 10." },
    game: { key: "count-and-catch", title: "Game: Count & Catch", summary: "Count the animals and catch the bubble with the right number." },
    quiz: [
      ["How many fingers are there on one hand?", ["4", "5", "6", "10"], 1, "One hand has 5 fingers."],
      ["An empty plate has ___ laddoos on it.", ["1", "10", "0", "2"], 2, "Nothing at all is zero (0)."],
      ["Which number comes just after 9?", ["8", "10", "11", "7"], 1, "When we count 8, 9, 10, the number after 9 is 10."],
      ["How do we write the number 'seven'?", ["6", "9", "7", "1"], 2, "Seven is written as 7."],
      ["There are 3 apples and 3 bananas. Which is true?", ["There are more apples", "There are more bananas", "They are equal", "There are no fruits"], 2, "3 and 3 are the same number, so they are equal."],
    ],
    worksheet: {
      title: "Worksheet 3: Count and Write",
      instructions: "Count carefully. Write the numbers neatly in the space given.",
      questions: [
        "Write the numbers from 0 to 10.",
        "Draw 6 balloons. Write the number name: ______",
        "Write the number for: four ___, eight ___, zero ___, ten ___.",
        "Count the legs on a chair at home. How many? ______",
        "Draw 2 stars and 5 circles. Which group has more?",
        "Fill in: 3, 4, ___, 6, ___, 8, ___, 10.",
      ],
    },
  },
  {
    title: "Chapter 4 · Introduction to Addition and Subtraction",
    description: "Addition (up to 9) and Subtraction: putting together and taking away with pictures, fingers and the number line.",
    covers: ["Addition (Up to 9)", "Subtraction"],
    topics: ["Addition", "Subtraction"],
    video: {
      title: "Video: Introduction to Addition and Subtraction",
      summary: "Learn to add by putting groups together and to subtract by taking away, using stories, pictures and a number line.",
      minutes: 12,
    },
    simulation: { key: "number-line-hop", title: "Simulation: Frog Number Line", summary: "Hop forward to add and backward to take away." },
    game: { key: "balloon-pop", title: "Game: Balloon Pop Sums", summary: "Solve the sum and pop the balloon with the answer." },
    quiz: [
      ["3 + 2 = ?", ["4", "5", "6", "1"], 1, "Start at 3 and count on 2 more: 4, 5."],
      ["You have 6 sweets and eat 2. How many are left?", ["8", "3", "4", "2"], 2, "6 take away 2 leaves 4."],
      ["4 + 4 = ?", ["8", "7", "9", "0"], 0, "4 and 4 more make 8."],
      ["9 − 3 = ?", ["5", "6", "7", "12"], 1, "Count back 3 from 9: 8, 7, 6."],
      ["5 + 0 = ?", ["0", "1", "5", "50"], 2, "Adding zero does not change the number."],
    ],
    worksheet: {
      title: "Worksheet 4: Add and Take Away",
      instructions: "Use pictures, fingers or a number line to help you. Show your working where you can.",
      questions: [
        "2 + 3 = ___    4 + 5 = ___    1 + 6 = ___",
        "7 - 2 = ___    9 - 4 = ___    5 - 5 = ___",
        "Draw 4 apples and 3 more apples. How many apples in all?",
        "There are 8 birds on a wire. 3 fly away. How many are left?",
        "Meena has 5 pencils. Ravi gives her 2 more. How many pencils does Meena have now?",
        "Make up your own adding story and draw it.",
      ],
    },
  },
  {
    title: "Chapter 5 · Understanding Numbers 11–20",
    description: "Introducing 11 to 20; Number After, Before and Middle; Smaller and Bigger Numbers: tens and ones, number neighbours and comparing.",
    covers: ["Introducing 11 to 20", "Number After, Before and Middle", "Smaller and Bigger Numbers"],
    topics: ["Numbers 11 to 20", "Tens and ones", "Before, after and between", "Bigger and smaller"],
    video: {
      title: "Video: Understanding Numbers 11–20",
      summary: "Bundle sticks into a ten to make 11 to 20, find the number before, after and between, and compare bigger and smaller numbers.",
      minutes: 12,
    },
    simulation: { key: "tens-and-ones", title: "Simulation: Tens & Ones Workshop", summary: "Bundle sticks into tens and build numbers from 11 to 20." },
    game: { key: "number-train", title: "Game: Number Train", summary: "Fill the missing carriage and pick the bigger or smaller number." },
    quiz: [
      ["1 ten and 4 ones make ___.", ["5", "14", "41", "104"], 1, "1 ten is 10, and 10 + 4 = 14."],
      ["Which number comes just BEFORE 16?", ["17", "15", "14", "6"], 1, "Counting 14, 15, 16: the number before 16 is 15."],
      ["Which number is BETWEEN 18 and 20?", ["17", "21", "19", "10"], 2, "18, 19, 20: 19 is in the middle."],
      ["Which is the BIGGER number: 12 or 17?", ["12", "17", "They are equal", "Neither"], 1, "17 comes later when we count, so it is bigger."],
      ["How do we write 'twenty'?", ["12", "2", "20", "22"], 2, "Twenty is 2 tens and 0 ones: 20."],
    ],
    worksheet: {
      title: "Worksheet 5: Numbers 11 to 20",
      instructions: "Think about tens and ones. Write your answers neatly.",
      questions: [
        "Write the numbers from 11 to 20.",
        "1 ten and 3 ones = ___    1 ten and 8 ones = ___    2 tens = ___",
        "Write the number just after: 12 ___, 15 ___, 19 ___",
        "Write the number just before: 14 ___, 17 ___, 20 ___",
        "Write the number in between: 11 ___ 13,  16 ___ 18",
        "Circle the bigger number: (13, 31)  (19, 15)  (20, 12)",
      ],
    },
  },
  {
    title: "Chapter 6 · Number Comparison and Counting Skills",
    description: "Ascending–Descending Order, Handling Data, Addition by Counting Forward and Subtraction by Counting Backward.",
    covers: ["Ascending–Descending Order", "Handling Data", "Addition by Counting Forward", "Subtraction by Counting Backward"],
    topics: ["Ascending and descending order", "Handling data", "Counting forward and backward"],
    video: {
      title: "Video: Number Comparison and Counting Skills",
      summary: "Arrange numbers from smallest to biggest and back, read a picture graph, and add or subtract by counting forward and backward.",
      minutes: 12,
    },
    simulation: { key: "pictograph-maker", title: "Simulation: Fruit Pictograph", summary: "Collect fruits and read the picture graph you build." },
    game: { key: "order-rocket", title: "Game: Order Rocket", summary: "Put numbers in order and count forward or backward to launch the rocket." },
    quiz: [
      ["Which numbers are in ASCENDING order (small to big)?", ["9, 5, 2", "2, 5, 9", "5, 2, 9", "9, 2, 5"], 1, "Ascending means going up: 2, then 5, then 9."],
      ["Which numbers are in DESCENDING order (big to small)?", ["15, 11, 8", "8, 11, 15", "11, 8, 15", "8, 15, 11"], 0, "Descending means going down: 15, 11, 8."],
      ["Start at 7 and count 3 forward. Where do you land?", ["4", "9", "10", "11"], 2, "7 → 8, 9, 10."],
      ["Start at 12 and count 2 backward. Where do you land?", ["10", "14", "11", "9"], 0, "12 → 11, 10."],
      ["A picture graph shows 4 apples, 6 mangoes and 2 bananas. Which fruit is the most?", ["Apples", "Mangoes", "Bananas", "All the same"], 1, "6 is the biggest number, so there are the most mangoes."],
    ],
    worksheet: {
      title: "Worksheet 6: Order, Count and Graph",
      instructions: "Read each question carefully. Use counting forward and backward to help.",
      questions: [
        "Write in ascending order (small to big): 8, 3, 12, 6",
        "Write in descending order (big to small): 14, 9, 17, 11",
        "Count forward: 6 + 3 = ___    11 + 4 = ___",
        "Count backward: 10 - 3 = ___    15 - 2 = ___",
        "Count the people in your family. Make tally marks for how many are children and how many are adults.",
        "Draw a picture graph: 3 cats, 5 dogs and 2 cows. Which animal is the most?",
      ],
    },
  },
  {
    title: "Chapter 7 · Exploring Numbers and Patterns",
    description: "Introducing 21 to 30, Introducing 31 to 99, Number Song and Pattern: tens and ones to 99, skip counting and patterns.",
    covers: ["Introducing 21 to 30", "Introducing 31 to 99", "Number Song", "Pattern"],
    topics: ["Numbers 21 to 99", "Tens and ones", "Patterns"],
    video: {
      title: "Video: Exploring Numbers and Patterns",
      summary: "Count all the way to 99 with tens and ones, sing a number song, skip count in 2s, 5s and 10s, and find what comes next in a pattern.",
      minutes: 14,
    },
    simulation: { key: "hundred-chart", title: "Simulation: Number Chart Explorer", summary: "Tap numbers to see tens and ones and light up counting patterns." },
    game: { key: "pattern-party", title: "Game: Pattern Party", summary: "Finish shape and number patterns and build numbers from tens and ones." },
    quiz: [
      ["3 tens and 5 ones make ___.", ["53", "35", "8", "305"], 1, "3 tens = 30, and 30 + 5 = 35."],
      ["What comes next: 10, 20, 30, ___?", ["31", "40", "50", "35"], 1, "We are counting in tens, so 40 comes next."],
      ["What comes next: red, blue, red, blue, red, ___?", ["Red", "Blue", "Yellow", "Green"], 1, "The pattern is red, blue, red, blue… so blue comes next."],
      ["Which number comes just after 49?", ["40", "48", "50", "59"], 2, "49 + 1 = 50."],
      ["How many tens are there in 72?", ["2", "7", "9", "72"], 1, "72 is 7 tens and 2 ones."],
    ],
    worksheet: {
      title: "Worksheet 7: Numbers to 99 and Patterns",
      instructions: "Use tens and ones to help you. Look for the rule in each pattern.",
      questions: [
        "Write the numbers from 21 to 30.",
        "4 tens and 6 ones = ___    8 tens and 1 one = ___    5 tens = ___",
        "How many tens and ones? 27 = ___ tens ___ ones,  64 = ___ tens ___ ones",
        "Complete: 2, 4, 6, ___, ___, 12",
        "Complete: 5, 10, 15, ___, ___, 30",
        "Draw your own pattern using two shapes, then colour it.",
      ],
    },
  },
  {
    title: "Chapter 8 · Everyday Mathematics",
    description: "Measurement, Time, Addition (up to 18), Coins and Notes, Multiplication Preparation, Equal Sharing and Equal Groups, and Mathematical Puzzles.",
    covers: [
      "Measurement",
      "Measurement of Time",
      "Addition (Up to 18)",
      "Coins and Currency Notes",
      "Multiplication Preparation",
      "Equal Sharing and Equal Groups",
      "Mathematical Puzzles",
    ],
    topics: ["Measurement", "Time", "Money", "Addition", "Equal sharing"],
    video: {
      title: "Video: Everyday Mathematics",
      summary: "Measure with hand spans and cubes, read the clock, add up to 18, shop with Indian coins and notes, make equal groups and solve fun maths puzzles.",
      minutes: 15,
    },
    simulation: { key: "clock-and-coins", title: "Simulation: Clock & Coins Lab", summary: "Set the clock hands and fill a piggy bank with coins and notes." },
    game: { key: "mini-market", title: "Game: Mini Market", summary: "Pay with coins, read the clock, measure and share equally." },
    quiz: [
      ["The short hand is on 3 and the long hand is on 12. What time is it?", ["12 o'clock", "3 o'clock", "Half past 3", "6 o'clock"], 1, "The short hand shows the hour (3); the long hand on 12 means o'clock."],
      ["A pencil costs ₹7. You give a ₹5 coin and a ₹2 coin. Is that the right amount?", ["Yes, exactly ₹7", "No, it's too little", "No, it's too much", "Can't tell"], 0, "₹5 + ₹2 = ₹7."],
      ["8 + 6 = ?", ["13", "14", "15", "12"], 1, "Make a ten: 8 + 2 = 10, then 4 more makes 14."],
      ["Share 10 laddoos equally between 2 friends. How many does each get?", ["2", "4", "5", "8"], 2, "10 shared into 2 equal groups is 5 each."],
      ["Which is LONGER?", ["A pencil", "A school bus", "An eraser", "A coin"], 1, "A school bus is much longer than the other things."],
    ],
    worksheet: {
      title: "Worksheet 8: Everyday Maths",
      instructions: "These questions are about real life. Ask an adult to help you find things at home.",
      questions: [
        "Draw a clock showing 7 o'clock.",
        "9 + 5 = ___    7 + 8 = ___    9 + 9 = ___",
        "Which coins can make Rs 10? Draw two different ways.",
        "Share 12 biscuits equally among 3 friends. How many does each friend get?",
        "Measure your table using your hand span. It is ___ hand spans long.",
        "Puzzle: I am a number. 5 + me = 12. Who am I? ______",
      ],
    },
  },
];

/** "Class 1 Maths Test": 20 questions across all chapters. */
export const CLASS1_FINAL_TEST: { mcq: Mcq; topic: string }[] = [
  { mcq: ["A kite is flying high over the house. The kite is ___ the house.", ["below", "above", "inside", "under"], 1, "High over the house means above it."], topic: "Above and below" },
  { mcq: ["What do we do AFTER waking up in the morning?", ["Go to sleep", "Brush our teeth", "Eat dinner", "Watch the moon"], 1, "After waking up, we brush our teeth."], topic: "Before and after" },
  { mcq: ["Which object has the shape of a triangle?", ["Coin", "Door", "Pizza slice", "Book"], 2, "A pizza slice has 3 sides."], topic: "Shapes" },
  { mcq: ["Which of these SLIDES and does not roll?", ["Ball", "Orange", "Box", "Bangle"], 2, "A box has flat faces, so it slides."], topic: "Rolling and sliding" },
  { mcq: ["How many sides does a rectangle have?", ["3", "4", "5", "6"], 1, "A rectangle has 4 sides."], topic: "Shapes" },
  { mcq: ["Which number is 'nine'?", ["6", "9", "19", "90"], 1, "Nine is written 9."], topic: "Numbers 0 to 10" },
  { mcq: ["How many wheels does a bicycle have?", ["1", "2", "3", "4"], 1, "A bicycle has 2 wheels."], topic: "Counting" },
  { mcq: ["2 + 5 = ?", ["6", "7", "8", "3"], 1, "2 and 5 more make 7."], topic: "Addition" },
  { mcq: ["8 − 5 = ?", ["3", "4", "13", "2"], 0, "8 take away 5 leaves 3."], topic: "Subtraction" },
  { mcq: ["1 ten and 7 ones make ___.", ["71", "8", "17", "107"], 2, "10 + 7 = 17."], topic: "Tens and ones" },
  { mcq: ["Which number comes between 13 and 15?", ["12", "14", "16", "11"], 1, "13, 14, 15."], topic: "Before, after and between" },
  { mcq: ["Which is the SMALLEST number?", ["18", "11", "20", "15"], 1, "11 comes first when we count."], topic: "Bigger and smaller" },
  { mcq: ["Which numbers are in ascending order?", ["4, 9, 13", "13, 9, 4", "9, 4, 13", "4, 13, 9"], 0, "Small to big: 4, 9, 13."], topic: "Ascending and descending order" },
  { mcq: ["Start at 15 and count 3 backward. Where do you land?", ["18", "12", "13", "11"], 1, "15 → 14, 13, 12."], topic: "Counting forward and backward" },
  { mcq: ["6 tens and 4 ones make ___.", ["46", "10", "64", "604"], 2, "60 + 4 = 64."], topic: "Numbers 21 to 99" },
  { mcq: ["What comes next: 5, 10, 15, 20, ___?", ["21", "25", "30", "22"], 1, "Counting in 5s: 25 comes next."], topic: "Patterns" },
  { mcq: ["The short hand is on 8 and the long hand is on 12. What time is it?", ["12 o'clock", "8 o'clock", "Half past 8", "4 o'clock"], 1, "Short hand on 8, long hand on 12: 8 o'clock."], topic: "Time" },
  { mcq: ["You have one ₹10 note and one ₹5 coin. How much money do you have?", ["₹5", "₹10", "₹15", "₹105"], 2, "₹10 + ₹5 = ₹15."], topic: "Money" },
  { mcq: ["7 + 9 = ?", ["15", "16", "17", "14"], 1, "Make a ten: 7 + 3 = 10, then 6 more is 16."], topic: "Addition" },
  { mcq: ["There are 3 plates with 2 idlis on each plate. How many idlis in all?", ["5", "6", "9", "4"], 1, "3 equal groups of 2: 2, 4, 6."], topic: "Equal sharing" },
];
