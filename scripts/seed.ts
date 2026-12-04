/**
 * Lucous seed script.
 *   npm run seed        → idempotent: creates whatever is missing
 *   npm run seed:fresh  → wipes all Lucous collections first, then seeds
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { readFileSync } from "fs";
import path from "path";
import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { generateLearnerId } from "@/lib/learner-id";
import { DEFAULT_PRIVACY, DEFAULT_REFUND, DEFAULT_TERMS } from "@/lib/legal-defaults";
import { storage } from "@/lib/storage";
import { makeWorksheetPdf } from "./lib/simple-pdf";
import { seedClass1Maths } from "./lib/class1-maths";
import { COURSES_3D } from "./lib/courses";
import { seedCourse as seedCourseDef } from "./lib/seed-course";
import { SIMULATION_TEMPLATE_HTML } from "@/lib/templates/simulation-template";
import { awardXp, evaluateBadges } from "@/services/gamification";
import { recomputeCourseProgress } from "@/services/progress";
import {
  Assignment,
  AuditLog,
  CalendarEvent,
  Counter,
  Course,
  CourseModule,
  Enrollment,
  GameScore,
  Lesson,
  LessonProgress,
  Otp,
  Payment,
  RateLimit,
  Settings,
  Quiz,
  Submission,
  User,
  type Role,
} from "@/models";

const FRESH = process.argv.includes("--fresh");
const DAY = 24 * 60 * 60 * 1000;
// Official YouTube IFrame API sample video — safe to embed for demos.
const DEMO_VIDEO = "M7lc1UVf-VE";

type SeedUser = {
  key: string;
  role: Role;
  name: string;
  email?: string;
  username?: string;
  phone: string;
  password: string;
  mustChangePassword?: boolean;
  bio?: string;
};

const USERS: SeedUser[] = [
  { key: "admin", role: "ADMIN", name: "Lucous Admin", email: "admin@lucous.in", phone: "+919800000001", password: "Admin@12345" },
  {
    key: "teacher",
    role: "TEACHER",
    name: "Ananya Rao",
    email: "ananya.rao@lucous.in",
    phone: "+919800000002",
    password: "Teacher@12345",
    bio: "Maths educator with 10 years of classroom experience. Loves turning tricky ideas into games.",
  },
  { key: "student1", role: "STUDENT", name: "Rahul Verma", email: "rahul.verma@example.com", phone: "+919800000003", password: "Student@12345" },
  {
    key: "student2",
    role: "STUDENT",
    name: "Priya Nair",
    email: "priya.nair@example.com",
    phone: "+919800000004",
    password: "Priya@48213",
    mustChangePassword: true,
  },
  { key: "parent", role: "PARENT", name: "Sunita Verma", username: "verma.parent", phone: "+919800000005", password: "Parent@12345" },
];

type SeedLesson = {
  title: string;
  type: "video" | "assignment";
  minutes: number;
  topics: string[];
  preview?: boolean;
  assignment?: { title: string; instructions: string; dueInDays: number; maxMarks: number };
};

type SeedCourse = {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  discountPrice: number | null;
  category: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  featured: boolean;
  whatYoullLearn: string[];
  requirements: string[];
  modules: { title: string; description: string; lessons: SeedLesson[] }[];
};

const COURSES: SeedCourse[] = [
  {
    title: "Maths Made Playful",
    slug: "maths-made-playful",
    shortDescription: "Build rock-solid number sense through short videos, puzzles and mini-games.",
    description:
      "Maths Made Playful turns fractions, ratios and mental maths into something learners look forward to. Each level mixes bite-sized explanations with practice games and a short assignment, so concepts stick and progress is visible every week.",
    price: 2999,
    discountPrice: 1499,
    category: "Mathematics",
    level: "BEGINNER",
    featured: true,
    whatYoullLearn: [
      "Mental maths shortcuts for everyday calculations",
      "Fractions, decimals and percentages — and how they connect",
      "Ratios and proportions with real-life examples",
      "Confident word-problem solving",
    ],
    requirements: ["Comfort with basic addition and multiplication", "Curiosity!"],
    modules: [
      {
        title: "Level 1 · Number sense",
        description: "Warm up with place value and mental maths.",
        lessons: [
          { title: "Why numbers behave the way they do", type: "video", minutes: 8, topics: ["Place value"], preview: true },
          { title: "Mental maths tricks", type: "video", minutes: 12, topics: ["Mental maths"] },
          {
            title: "Number sense worksheet",
            type: "assignment",
            minutes: 20,
            topics: ["Place value", "Mental maths"],
            assignment: {
              title: "Number sense worksheet",
              instructions: "Solve all 10 questions. Show your working for questions 6–10, then upload a photo or PDF.",
              dueInDays: 7,
              maxMarks: 20,
            },
          },
        ],
      },
      {
        title: "Level 2 · Fractions & percentages",
        description: "See fractions everywhere — pizzas, cricket scores and discounts.",
        lessons: [
          { title: "Fractions you can see", type: "video", minutes: 10, topics: ["Fractions"] },
          { title: "From fractions to percentages", type: "video", minutes: 11, topics: ["Fractions", "Percentages"] },
          {
            title: "Shopping discounts challenge",
            type: "assignment",
            minutes: 25,
            topics: ["Percentages"],
            assignment: {
              title: "Shopping discounts challenge",
              instructions: "Compare three real sale offers and work out which is the best deal. Explain your reasoning.",
              dueInDays: 14,
              maxMarks: 25,
            },
          },
        ],
      },
    ],
  },
  {
    title: "Creative Coding for Young Minds",
    slug: "creative-coding-for-young-minds",
    shortDescription: "Think like a programmer: logic, loops and building your first interactive projects.",
    description:
      "A friendly introduction to programming concepts through visual examples and small projects. Learners build logic step by step — sequences, loops, conditions and variables — and finish with a mini project they can share.",
    price: 3999,
    discountPrice: 2499,
    category: "Coding",
    level: "INTERMEDIATE",
    featured: true,
    whatYoullLearn: [
      "Break problems into clear steps (algorithms)",
      "Use loops, conditions and variables",
      "Debug with confidence",
      "Plan and build a small interactive project",
    ],
    requirements: ["A laptop or desktop computer", "No prior coding experience needed"],
    modules: [
      {
        title: "Level 1 · Thinking in steps",
        description: "Algorithms and sequencing.",
        lessons: [
          { title: "What is an algorithm?", type: "video", minutes: 9, topics: ["Algorithms"], preview: true },
          { title: "Loops: doing things again and again", type: "video", minutes: 13, topics: ["Loops"] },
        ],
      },
      {
        title: "Level 2 · Making decisions",
        description: "Conditions, variables and your first project.",
        lessons: [
          { title: "If this, then that", type: "video", minutes: 12, topics: ["Conditions"] },
          { title: "Variables are labelled boxes", type: "video", minutes: 10, topics: ["Variables"] },
          {
            title: "Mini project plan",
            type: "assignment",
            minutes: 30,
            topics: ["Algorithms", "Conditions", "Variables"],
            assignment: {
              title: "Mini project plan",
              instructions: "Sketch a simple game idea and write its rules as step-by-step instructions using at least one loop and one condition.",
              dueInDays: 10,
              maxMarks: 30,
            },
          },
        ],
      },
    ],
  },
];


async function wipe() {
  const collections = [
    User, Course, CourseModule, Lesson, Enrollment, Payment, LessonProgress, GameScore,
    Assignment, Submission, CalendarEvent, AuditLog, Settings, Counter, Otp, RateLimit, Quiz,
  ] as const;
  for (const model of collections) {
    await (model as unknown as mongoose.Model<unknown>).deleteMany({});
  }
  console.log("✓ Wiped all Lucous collections");
}

async function upsertUser(u: SeedUser): Promise<Types.ObjectId> {
  const query = u.email ? { email: u.email } : { username: u.username };
  const existing = await User.findOne(query).select("_id").lean();
  if (existing) {
    console.log(`• ${u.role.padEnd(7)} ${u.email ?? u.username} (exists)`);
    return existing._id;
  }
  const created = await User.create({
    role: u.role,
    name: u.name,
    email: u.email,
    username: u.username,
    phone: u.phone,
    passwordHash: await hashPassword(u.password),
    mustChangePassword: u.mustChangePassword ?? false,
    learnerId: u.role === "STUDENT" ? await generateLearnerId() : undefined,
    bio: u.bio ?? "",
  });
  console.log(`✓ ${u.role.padEnd(7)} ${u.email ?? u.username}  /  ${u.password}${created.learnerId ? `  (${created.learnerId})` : ""}`);
  return created._id;
}

async function seedCourse(c: SeedCourse, teacherId: Types.ObjectId): Promise<Types.ObjectId> {
  const existing = await Course.findOne({ slug: c.slug }).select("_id").lean();
  if (existing) {
    console.log(`• Course "${c.title}" (exists)`);
    return existing._id;
  }

  const course = await Course.create({
    title: c.title,
    slug: c.slug,
    shortDescription: c.shortDescription,
    description: c.description,
    price: c.price,
    discountPrice: c.discountPrice,
    category: c.category,
    level: c.level,
    featured: c.featured,
    whatYoullLearn: c.whatYoullLearn,
    requirements: c.requirements,
    teacher: teacherId,
    status: "PUBLISHED",
  });

  let lessonCount = 0;
  let minutes = 0;
  for (const [mi, m] of c.modules.entries()) {
    const mod = await CourseModule.create({ course: course._id, title: m.title, description: m.description, order: mi });
    for (const [li, l] of m.lessons.entries()) {
      const lesson = await Lesson.create({
        course: course._id,
        module: mod._id,
        title: l.title,
        type: l.type,
        order: li,
        durationMinutes: l.minutes,
        topics: l.topics,
        isPreview: Boolean(l.preview),
        youtubeId: l.type === "video" ? DEMO_VIDEO : undefined,
        xpReward: l.type === "assignment" ? 25 : 10,
      });
      if (l.assignment) {
        const assignment = await Assignment.create({
          course: course._id,
          module: mod._id,
          lesson: lesson._id,
          title: l.assignment.title,
          instructions: l.assignment.instructions,
          dueDate: new Date(Date.now() + l.assignment.dueInDays * DAY),
          maxMarks: l.assignment.maxMarks,
          topics: l.topics,
          createdBy: teacherId,
        });
        lesson.assignment = assignment._id;
        await lesson.save();
      }
      lessonCount += 1;
      minutes += l.minutes;
    }
  }

  course.lessonCount = lessonCount;
  course.durationMinutes = minutes;
  await course.save();

  const start = new Date(Date.now() + 3 * DAY);
  start.setHours(17, 0, 0, 0);
  await CalendarEvent.create({
    course: course._id,
    title: `Live doubt-clearing · ${c.title}`,
    description: "Bring your questions! We'll solve them together.",
    type: "CLASS",
    start,
    end: new Date(start.getTime() + 60 * 60 * 1000),
    createdBy: teacherId,
  });

  console.log(`✓ Course "${c.title}" — ${lessonCount} lessons, ${minutes} min`);
  return course._id;
}

async function enroll(userId: Types.ObjectId, courseId: Types.ObjectId) {
  const res = await Enrollment.updateOne(
    { user: userId, course: courseId },
    { $setOnInsert: { user: userId, course: courseId, status: "ACTIVE", source: "SEED" } },
    { upsert: true },
  );
  if (res.upsertedCount) await Course.updateOne({ _id: courseId }, { $inc: { enrollmentCount: 1 } });
}

/** Sample games per course, added to the first level if the course has no game yet. */
const SAMPLE_GAMES: Record<string, { title: string; mode: "maths" | "sequence"; subtitle: string; topics: string[] }> = {
  "maths-made-playful": {
    title: "Mental maths sprint",
    mode: "maths",
    subtitle: "Answer 10 quick sums before the timer runs out.",
    topics: ["Mental maths"],
  },
  "creative-coding-for-young-minds": {
    title: "Pattern sprint",
    mode: "sequence",
    subtitle: "Spot the rule and find the next number in each sequence.",
    topics: ["Algorithms", "Loops"],
  },
};

const WORKSHEET_QUESTIONS = [
  "Explain the idea from this level in your own words.",
  "Solve the first practice problem and show each step.",
  "Solve the second practice problem and check your answer.",
  "Write one real-life example where you would use this.",
  "What did you find tricky? How would you explain it to a friend?",
];

/** Idempotently adds sample games and worksheet PDFs (safe to run on an existing database). */
async function ensureSampleContent() {
  const template = readFileSync(path.join(__dirname, "sample-games", "sprint.html"), "utf8");

  for (const [slug, game] of Object.entries(SAMPLE_GAMES)) {
    const course = await Course.findOne({ slug });
    if (!course) continue;
    let lesson = await Lesson.findOne({ course: course._id, type: "game" });
    if (!lesson) {
      const firstModule = await CourseModule.findOne({ course: course._id }).sort({ order: 1 });
      if (!firstModule) continue;
      const order = await Lesson.countDocuments({ module: firstModule._id });
      lesson = await Lesson.create({
        course: course._id,
        module: firstModule._id,
        title: game.title,
        summary: game.subtitle,
        type: "game",
        order,
        durationMinutes: 5,
        topics: game.topics,
        gameMaxScore: 10,
        xpReward: 20,
      });
    }
    // Upload (or repair a previous failed upload of) the game file.
    if (!lesson.gameStorageKey) {
      const prefix = `games/${String(lesson._id)}/v1`;
      const html = template.replaceAll("__TITLE__", game.title).replaceAll("__SUBTITLE__", game.subtitle).replaceAll("__MODE__", game.mode);
      await storage.put(`${prefix}/index.html`, Buffer.from(html, "utf8"), "private");
      lesson.gameStorageKey = prefix;
      lesson.gameEntry = "index.html";
      lesson.gameFileUrl = `/games/play/${String(lesson._id)}/`;
      await lesson.save();
      const totals = await Lesson.aggregate<{ n: number; m: number }>([
        { $match: { course: course._id } },
        { $group: { _id: null, n: { $sum: 1 }, m: { $sum: "$durationMinutes" } } },
      ]);
      course.lessonCount = totals[0]?.n ?? course.lessonCount;
      course.durationMinutes = totals[0]?.m ?? course.durationMinutes;
      await course.save();
      console.log(`✓ Game "${game.title}" added to ${course.title}`);
    }
  }

  const missingPdf = await Assignment.find({ $or: [{ pdfStorageKey: { $exists: false } }, { pdfStorageKey: "" }] }).populate<{
    course: { title: string };
  }>("course", "title");
  for (const a of missingPdf) {
    const key = `assignments/${String(a._id)}/worksheet.pdf`;
    const pdf = makeWorksheetPdf(a.title, `${a.course.title} · Max marks ${a.maxMarks}`, a.instructions ?? "", WORKSHEET_QUESTIONS);
    await storage.put(key, pdf, "private");
    await Assignment.updateOne({ _id: a._id }, { $set: { pdfStorageKey: key, pdfUrl: `/api/files/assignments/${String(a._id)}` } });
  }
  if (missingPdf.length) console.log(`✓ Worksheet PDFs for ${missingPdf.length} assignment(s)`);
}

/**
 * Demo learning history for Rahul so performance charts, weak topics and the
 * parent portal have data. Runs once (skipped if Rahul already has game scores).
 */
async function ensureDemoActivity(studentId: Types.ObjectId) {
  if (await GameScore.exists({ user: studentId })) return;
  const courses = await Course.find({ slug: { $in: Object.keys(SAMPLE_GAMES) } }).select("_id slug").lean();
  const daysAgo = (d: number) => new Date(Date.now() - d * DAY);

  for (const course of courses) {
    const lessons = await Lesson.find({ course: course._id }).sort({ order: 1 }).lean();
    // Complete the first two videos, spread over recent weeks.
    const videos = lessons.filter((l) => l.type === "video").slice(0, 2);
    for (const [i, v] of videos.entries()) {
      const at = daysAgo(20 - i * 6);
      await LessonProgress.updateOne(
        { user: studentId, lesson: v._id },
        { $set: { course: course._id, completed: true, completedAt: at, xpAwarded: true, percentWatched: 100 } },
        { upsert: true },
      );
    }
    // Game attempts: improving in maths, weaker in coding (feeds Weak Topics).
    const game = lessons.find((l) => l.type === "game");
    const attempts = course.slug === "maths-made-playful" ? [[5, 24], [7, 12], [9, 3]] : [[4, 15], [5, 4]];
    if (game) {
      for (const [score, ago] of attempts) {
        const doc = await GameScore.create({
          user: studentId, course: course._id, lesson: game._id, score, maxScore: 10,
          percent: score * 10, topics: game.topics ?? [], xpAwarded: 0,
        });
        await GameScore.collection.updateOne({ _id: doc._id }, { $set: { createdAt: daysAgo(ago) } });
      }
      if (attempts.some(([score]) => score! >= 6)) {
        await LessonProgress.updateOne(
          { user: studentId, lesson: game._id },
          { $set: { course: course._id, completed: true, completedAt: daysAgo(3), xpAwarded: true } },
          { upsert: true },
        );
      }
    }
    // One graded submission in the maths course.
    const assignment = course.slug === "maths-made-playful" ? await Assignment.findOne({ course: course._id }).sort({ dueDate: 1 }) : null;
    if (assignment?.pdfStorageKey) {
      const file = await storage.get(assignment.pdfStorageKey, "private");
      if (file) {
        const key = `submissions/${String(studentId)}/${String(assignment._id)}/1-demo.pdf`;
        await storage.put(key, file, "private");
        await Submission.create({
          assignment: assignment._id, user: studentId, course: course._id, attempt: 1,
          fileUrl: "/api/files/submissions/demo", fileStorageKey: key, fileName: "my-worksheet.pdf", mimeType: "application/pdf",
          submittedAt: daysAgo(6), isLate: false, status: "GRADED", marks: Math.round(assignment.maxMarks * 0.7),
          feedback: "Good method! Double-check your place-value answers in Q3.", gradedAt: daysAgo(4),
        });
        if (assignment.lesson) {
          await LessonProgress.updateOne(
            { user: studentId, lesson: assignment.lesson },
            { $set: { course: course._id, completed: true, completedAt: daysAgo(6), xpAwarded: true } },
            { upsert: true },
          );
        }
      }
    }
    await recomputeCourseProgress(studentId, course._id);
  }
  await User.updateOne({ _id: studentId }, { $set: { streak: { current: 4, longest: 6, lastActiveDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()) } } });
  await awardXp(studentId, 260);
  const badges = await evaluateBadges(studentId);
  console.log(`✓ Demo activity for Rahul (${badges.length} badges)`);
}

type SeedQuestion = {
  type: "single" | "multiple" | "true_false" | "short_text" | "numeric";
  text: string;
  options?: string[];
  correct?: number[];
  accepted?: string[];
  numeric?: number;
  tolerance?: number;
  marks?: number;
  explanation?: string;
  topics: string[];
};

/** Sample quizzes/exams per course (added to the last level if the course has none). */
const SAMPLE_TESTS: Record<string, { kind: "quiz" | "exam"; title: string; minutes: number; questions: SeedQuestion[] }[]> = {
  "maths-made-playful": [
    {
      kind: "quiz",
      title: "Quick check: fractions & percentages",
      minutes: 0,
      questions: [
        { type: "single", text: "What is 1/4 written as a percentage?", options: ["14%", "25%", "40%", "4%"], correct: [1], explanation: "1/4 = 25/100 = 25%.", topics: ["Percentages"] },
        { type: "single", text: "Which fraction is the largest?", options: ["2/5", "3/8", "1/2", "4/9"], correct: [2], explanation: "1/2 = 0.5 is bigger than 0.4, 0.375 and 0.44.", topics: ["Fractions"] },
        { type: "true_false", text: "0.75 is the same as 3/4.", options: ["True", "False"], correct: [0], explanation: "3 ÷ 4 = 0.75.", topics: ["Fractions"] },
        { type: "numeric", text: "A ₹800 bag is 20% off. What is the sale price in rupees?", numeric: 640, explanation: "20% of 800 is 160, so 800 − 160 = 640.", topics: ["Percentages"] },
        { type: "multiple", text: "Select every fraction equal to 1/2.", options: ["2/4", "3/5", "5/10", "4/8"], correct: [0, 2, 3], explanation: "2/4, 5/10 and 4/8 all simplify to 1/2.", topics: ["Fractions"] },
      ],
    },
    {
      kind: "exam",
      title: "Level test: number sense",
      minutes: 15,
      questions: [
        { type: "single", text: "What is the place value of 7 in 4,732?", options: ["7", "70", "700", "7,000"], correct: [2], marks: 2, topics: ["Place value"] },
        { type: "numeric", text: "Work out 48 × 25 (tip: × 100 ÷ 4).", numeric: 1200, marks: 2, explanation: "48 × 100 = 4,800 and 4,800 ÷ 4 = 1,200.", topics: ["Mental maths"] },
        { type: "short_text", text: "What do we call a number that has exactly two factors, 1 and itself?", accepted: ["prime", "prime number", "a prime number"], marks: 2, topics: ["Place value"] },
        { type: "numeric", text: "Round 6.48 to one decimal place.", numeric: 6.5, marks: 2, topics: ["Mental maths"] },
        { type: "single", text: "Which is the best estimate for 398 + 205?", options: ["500", "600", "700", "800"], correct: [1], marks: 2, topics: ["Mental maths"] },
      ],
    },
  ],
  "creative-coding-for-young-minds": [
    {
      kind: "quiz",
      title: "Quick check: loops & conditions",
      minutes: 0,
      questions: [
        { type: "single", text: "A loop that repeats 'jump' 3 times runs the jump instruction how many times?", options: ["1", "2", "3", "Forever"], correct: [2], topics: ["Loops"] },
        { type: "true_false", text: "An 'if' block always runs its instructions.", options: ["True", "False"], correct: [1], explanation: "It only runs when its condition is true.", topics: ["Conditions"] },
        { type: "short_text", text: "What do we call a named box that stores a value, like score?", accepted: ["variable", "a variable"], topics: ["Variables"] },
      ],
    },
  ],
};

/** Idempotently adds sample tests and a simulation to the seeded courses. */
async function ensureSampleAssessments(teacherId: Types.ObjectId) {
  for (const [slug, tests] of Object.entries(SAMPLE_TESTS)) {
    const course = await Course.findOne({ slug });
    if (!course) continue;
    if (await Lesson.exists({ course: course._id, type: { $in: ["quiz", "exam"] } })) continue;
    const lastModule = await CourseModule.findOne({ course: course._id }).sort({ order: -1 });
    if (!lastModule) continue;
    for (const t of tests) {
      const order = await Lesson.countDocuments({ module: lastModule._id });
      const lesson = await Lesson.create({
        course: course._id,
        module: lastModule._id,
        title: t.title,
        type: t.kind,
        order,
        durationMinutes: t.minutes || 10,
        topics: [...new Set(t.questions.flatMap((q) => q.topics))],
        xpReward: t.kind === "exam" ? 40 : 20,
      });
      const questions = t.questions.map((q) => {
        const options = (q.options ?? []).map((text) => ({ _id: new mongoose.Types.ObjectId(), text }));
        return {
          _id: new mongoose.Types.ObjectId(),
          type: q.type,
          text: q.text,
          options,
          correctOptionIds: (q.correct ?? []).map((i) => options[i]!._id),
          acceptedAnswers: q.accepted ?? [],
          numericAnswer: q.numeric,
          tolerance: q.tolerance ?? 0,
          marks: q.marks ?? 1,
          explanation: q.explanation ?? "",
          topics: q.topics,
        };
      });
      const quiz = await Quiz.create({
        course: course._id,
        lesson: lesson._id,
        kind: t.kind,
        title: t.title,
        instructions:
          t.kind === "exam"
            ? "You have 15 minutes. Wrong answers lose 0.5 marks, so skip questions you're unsure about. The test submits automatically when time runs out."
            : "Answer each question, then submit to see explanations.",
        timeLimitMinutes: t.minutes,
        attemptsAllowed: t.kind === "exam" ? 2 : 0,
        passPercent: t.kind === "exam" ? 50 : 60,
        negativeMarks: t.kind === "exam" ? 0.5 : 0,
        shuffleOptions: t.kind === "exam",
        showAnswers: "after_submit",
        dueDate: t.kind === "exam" ? new Date(Date.now() + 10 * DAY) : undefined,
        questions,
        createdBy: teacherId,
      });
      lesson.quiz = quiz._id;
      await lesson.save();
      console.log(`✓ ${t.kind === "exam" ? "Test" : "Quiz"} "${t.title}" added to ${course.title}`);
    }
  }

  // A simulation lesson for the coding course, built from the starter template.
  const coding = await Course.findOne({ slug: "creative-coding-for-young-minds" });
  if (coding) {
    let lesson = await Lesson.findOne({ course: coding._id, type: "simulation" });
    const mod = await CourseModule.findOne({ course: coding._id }).sort({ order: 1 });
    if (!lesson && mod) {
      lesson = await Lesson.create({
        course: coding._id,
        module: mod._id,
        title: "Projectile lab (simulation)",
        summary: "Change the angle, speed and gravity, then launch. Can you hit the flag three times?",
        type: "simulation",
        order: await Lesson.countDocuments({ module: mod._id }),
        durationMinutes: 8,
        topics: ["Algorithms"],
        xpReward: 15,
      });
    }
    if (lesson && !lesson.gameStorageKey) {
      const prefix = `games/${String(lesson._id)}/v1`;
      await storage.put(`${prefix}/index.html`, Buffer.from(SIMULATION_TEMPLATE_HTML, "utf8"), "private");
      lesson.gameStorageKey = prefix;
      lesson.gameEntry = "index.html";
      lesson.gameFileUrl = `/games/play/${String(lesson._id)}/`;
      await lesson.save();
      console.log("✓ Simulation added to Creative Coding");
    }
  }

  for (const slug of Object.keys(SAMPLE_TESTS)) {
    const course = await Course.findOne({ slug }).select("_id").lean();
    if (!course) continue;
    const [agg] = await Lesson.aggregate<{ n: number; m: number }>([
      { $match: { course: course._id } },
      { $group: { _id: null, n: { $sum: 1 }, m: { $sum: "$durationMinutes" } } },
    ]);
    await Course.updateOne({ _id: course._id }, { $set: { lessonCount: agg?.n ?? 0, durationMinutes: agg?.m ?? 0 } });
  }
}

async function main() {
  await connectDB();
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
  if (FRESH) await wipe();

  // Build indexes up-front so unique constraints are enforced from the first write.
  await Promise.all(
    [User, Course, CourseModule, Lesson, Enrollment, Payment, LessonProgress, GameScore, Assignment, Submission, CalendarEvent, AuditLog, Settings, Otp, RateLimit].map(
      (m) => (m as unknown as mongoose.Model<unknown>).syncIndexes(),
    ),
  );

  await Settings.updateOne(
    { key: "global" },
    {
      $setOnInsert: {
        key: "global",
        siteName: "Lucous",
        contactEmail: "hello@lucous.in",
        contactPhone: "+91 98765 43210",
        address: "Bengaluru, Karnataka, India",
        termsText: DEFAULT_TERMS,
        privacyText: DEFAULT_PRIVACY,
        refundText: DEFAULT_REFUND,
        weakTopicThreshold: 60,
      },
    },
    { upsert: true },
  );
  console.log("✓ Site settings");

  const ids: Record<string, Types.ObjectId> = {};
  for (const u of USERS) ids[u.key] = await upsertUser(u);

  await User.updateOne({ _id: ids.parent }, { $addToSet: { parentOf: ids.student1 } });
  console.log("✓ Linked parent verma.parent → Rahul Verma");

  const courseIds: Types.ObjectId[] = [];
  for (const c of COURSES) courseIds.push(await seedCourse(c, ids.teacher!));
  await seedClass1Maths(ids.teacher!);
  for (const def of COURSES_3D) await seedCourseDef(def, ids.teacher!);
  await ensureSampleContent();
  await ensureSampleAssessments(ids.teacher!);

  await enroll(ids.student1!, courseIds[0]!);
  await enroll(ids.student1!, courseIds[1]!);
  await enroll(ids.student2!, courseIds[0]!);
  console.log("✓ Enrolments");
  await ensureDemoActivity(ids.student1!);

  const rahul = await User.findById(ids.student1).select("learnerId").lean();
  console.log("\nDone. Parent login: username verma.parent / Parent@12345 / Learner ID", rahul?.learnerId);
}

main()
  .then(() => mongoose.disconnect())
  .catch(async (err) => {
    console.error("Seed failed:", err);
    await mongoose.disconnect();
    process.exit(1);
  });
