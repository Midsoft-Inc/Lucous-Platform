import mongoose, { type Types } from "mongoose";
import { storage } from "@/lib/storage";
import { Assignment, Course, CourseModule, Enrollment, Lesson, LessonProgress, Note, Quiz, QuizAttempt, Submission } from "@/models";
import { refreshCourseStats } from "@/services/courses";
import { makeWorksheetPdf } from "./simple-pdf";
import type { Chapter, Mcq } from "./class1-maths-content";

/** Everything needed to build one course: Video → Simulation → Game → Quiz → Assignment per chapter, then a final test. */
export type CourseDef = {
  course: {
    slug: string;
    title: string;
    shortDescription: string;
    description: string;
    price: number;
    discountPrice: number;
    category: string;
    level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    whatYoullLearn: string[];
    requirements: string[];
  };
  chapters: Chapter[];
  finalTest: { title: string; items: { mcq: Mcq; topic: string }[]; minutes: number };
  /** Age-appropriate quiz instructions. */
  quizInstructions?: string;
};

const DAY = 24 * 60 * 60 * 1000;

/** Assignment text shown to learners. With notes, the key points and questions are written out in full. */
function assignmentText(w: Chapter["worksheet"]) {
  if (!w.notes?.length) {
    return `${w.instructions}\n\nDownload the PDF worksheet, print it (or copy the questions into your notebook), complete it, then upload a clear photo or PDF of your work.`;
  }
  return [
    w.instructions,
    "",
    "KEY POINTS TO REVISE",
    ...w.notes.map((n) => `• ${n}`),
    "",
    "QUESTIONS",
    ...w.questions.map((q, i) => `${i + 1}. ${q}`),
    "",
    "HOW TO SUBMIT",
    "Write the answers in your notebook with the question numbers, showing your working. Then upload a clear photo (or a PDF) of your pages. The same questions are in the PDF if you prefer to print them.",
  ].join("\n");
}

function toQuestions(items: { mcq: Mcq; topics: string[] }[]) {
  return items.map(({ mcq: [text, opts, correct, explanation], topics }) => {
    const options = opts.map((t) => ({ _id: new mongoose.Types.ObjectId(), text: t }));
    return {
      _id: new mongoose.Types.ObjectId(),
      type: "single" as const,
      text,
      options,
      correctOptionIds: [options[correct]!._id],
      acceptedAnswers: [],
      tolerance: 0,
      marks: 1,
      explanation,
      topics,
    };
  });
}

/** Deletes the course's content (only when nobody is enrolled). */
async function resetCourse(courseId: Types.ObjectId, title: string) {
  if (await Enrollment.exists({ course: courseId })) {
    throw new Error(`${title} has enrolments, so it can't be reset. Run without --reset to fill in what's missing instead.`);
  }
  const lessons = await Lesson.find({ course: courseId }).select("_id").lean();
  const assignments = await Assignment.find({ course: courseId }).select("_id pdfStorageKey").lean();
  for (const a of assignments) if (a.pdfStorageKey) await storage.remove(a.pdfStorageKey, "private").catch(() => undefined);
  await Promise.all([
    Quiz.deleteMany({ course: courseId }),
    QuizAttempt.deleteMany({ course: courseId }),
    Assignment.deleteMany({ course: courseId }),
    Submission.deleteMany({ course: courseId }),
    LessonProgress.deleteMany({ course: courseId }),
    Note.deleteMany({ course: courseId }),
    Lesson.deleteMany({ course: courseId }),
    CourseModule.deleteMany({ course: courseId }),
  ]);
  await Course.deleteOne({ _id: courseId });
  console.log(`• Reset ${title} (${lessons.length} lessons removed)`);
}

/**
 * Creates a full course: chapters of Video → Simulation → Game → Quiz →
 * Assignment, then a final test. Resumable: existing chapters, lessons, tests and
 * worksheets are reused and only what is missing is created (e.g. after a failed
 * upload). Pass reset to rebuild.
 */
export async function seedCourse(def: CourseDef, teacherId: Types.ObjectId, { reset = false } = {}) {
  const CHAPTERS = def.chapters;
  const found = await Course.findOne({ slug: def.course.slug }).select("_id").lean();
  if (found && reset) await resetCourse(found._id, def.course.title);

  const { slug, title, shortDescription, description, price, discountPrice, category, level, whatYoullLearn, requirements } = def.course;
  const course =
    (await Course.findOne({ slug })) ??
    (await Course.create({
      slug,
      title,
      shortDescription,
      description,
      price,
      discountPrice,
      category,
      level,
      whatYoullLearn,
      requirements,
      language: "English",
      featured: true,
      teacher: teacherId,
      status: "PUBLISHED",
    }));

  let added = 0;
  let pdfFailures = 0;
  const ensureModule = async (order: number, modTitle: string, modDescription: string) =>
    (await CourseModule.findOne({ course: course._id, title: modTitle })) ??
    (await CourseModule.create({ course: course._id, title: modTitle, description: modDescription, order }));

  /** The module's lesson of this type, created if missing. */
  const ensureLesson = async (mod: Types.ObjectId, order: number, data: Record<string, unknown> & { type: string }) => {
    const existing = await Lesson.findOne({ module: mod, type: data.type });
    if (existing) return existing;
    added += 1;
    return Lesson.create({ course: course._id, module: mod, order, ...data });
  };

  /** Links a quiz/test to the lesson, created if missing. */
  const ensureQuiz = async (lesson: Awaited<ReturnType<typeof ensureLesson>>, data: Record<string, unknown>) => {
    if (lesson.quiz && (await Quiz.exists({ _id: lesson.quiz }))) return;
    const quiz = (await Quiz.findOne({ lesson: lesson._id })) ?? (await Quiz.create({ course: course._id, lesson: lesson._id, createdBy: teacherId, ...data }));
    lesson.quiz = quiz._id;
    await lesson.save();
  };

  for (const [i, ch] of CHAPTERS.entries()) {
    const mod = await ensureModule(i, ch.title, ch.description);

    // 1. Video (link added later by the teacher in the course builder)
    await ensureLesson(mod._id, 0, {
      title: ch.video.title,
      summary: `${ch.video.summary}\n\nCovers: ${ch.covers.join(", ")}.`,
      type: "video",
      durationMinutes: ch.video.minutes,
      topics: ch.topics,
      isPreview: i === 0,
      xpReward: 10,
    });

    // 2. Simulation and 3. Game (built-in React activities)
    await ensureLesson(mod._id, 1, {
      title: ch.simulation.title,
      summary: ch.simulation.summary,
      type: "simulation",
      activityKey: ch.simulation.key,
      durationMinutes: 8,
      topics: ch.topics,
      xpReward: 15,
    });
    await ensureLesson(mod._id, 2, {
      title: ch.game.title,
      summary: `${ch.game.summary} Score 6 or more out of 10 to complete the lesson.`,
      type: "game",
      activityKey: ch.game.key,
      gameMaxScore: 10,
      durationMinutes: 10,
      topics: ch.topics,
      xpReward: 20,
    });

    // 4. Quiz (MCQ)
    const quizTitle = `Quiz: ${ch.title.split(" · ")[1]}`;
    const quizLesson = await ensureLesson(mod._id, 3, {
      title: quizTitle,
      summary: "5 quick multiple-choice questions about this chapter. Answers and explanations are shown after you submit.",
      type: "quiz",
      durationMinutes: 8,
      topics: ch.topics,
      xpReward: 20,
    });
    await ensureQuiz(quizLesson, {
      kind: "quiz",
      title: quizTitle,
      instructions:
        def.quizInstructions ??
        "Read each question (ask an adult to read it with you if needed), pick one answer, then press Submit. You can try again as many times as you like.",
      timeLimitMinutes: 0,
      attemptsAllowed: 0,
      passPercent: 60,
      negativeMarks: 0,
      shuffleOptions: true,
      showAnswers: "after_submit",
      questions: toQuestions(ch.quiz.map((mcq, qi) => ({ mcq, topics: [ch.topics[qi % ch.topics.length]!] }))),
    });

    // 5. Assignment with a printable PDF worksheet
    const assignmentLesson = await ensureLesson(mod._id, 4, {
      title: `Assignment: ${ch.worksheet.title}`,
      summary: ch.worksheet.notes?.length
        ? "Read the key points, solve the questions in your notebook and upload a photo or PDF of your work."
        : "Download the worksheet, complete it on paper and upload a photo or PDF of your work.",
      type: "assignment",
      durationMinutes: 20,
      topics: ch.topics,
      xpReward: 25,
    });
    const assignment =
      (await Assignment.findOne({ lesson: assignmentLesson._id })) ??
      (await Assignment.create({
        course: course._id,
        module: mod._id,
        lesson: assignmentLesson._id,
        title: ch.worksheet.title,
        instructions: assignmentText(ch.worksheet),
        dueDate: new Date(Date.now() + (i + 1) * 7 * DAY),
        maxMarks: 10,
        topics: ch.topics,
        createdBy: teacherId,
      }));
    if (String(assignmentLesson.assignment ?? "") !== String(assignment._id)) {
      assignmentLesson.assignment = assignment._id;
      await assignmentLesson.save();
    }
    // Upload (or retry a failed upload of) the worksheet PDF. A storage failure
    // shouldn't stop the rest of the course being built; the next run retries it.
    if (!assignment.pdfStorageKey) {
      const key = `assignments/${String(assignment._id)}/worksheet.pdf`;
      const pdf = makeWorksheetPdf(ch.worksheet.title, `${title.replace("–", "-")}  |  ${ch.title.replace(" · ", ": ")}  |  Max marks 10`, ch.worksheet.instructions, ch.worksheet.questions);
      try {
        await storage.put(key, pdf, "private");
        assignment.pdfStorageKey = key;
        assignment.pdfUrl = `/api/files/assignments/${String(assignment._id)}`;
        await assignment.save();
      } catch (err) {
        pdfFailures += 1;
        if (pdfFailures === 1) console.warn(`  ! Worksheet PDF upload failed (${err instanceof Error ? err.message : (err as { message?: string })?.message ?? String(err)}). Fix storage settings and run again to add the PDFs.`);
      }
    }

    console.log(`  ✓ ${ch.title}`);
  }

  // Final test
  const { finalTest } = def;
  const n = finalTest.items.length;
  const finalMod = await ensureModule(
    CHAPTERS.length,
    `Final Test · ${finalTest.title}`,
    `One test covering all ${CHAPTERS.length} chapters. Finish the chapters first, then show what you have learnt!`,
  );
  const testLesson = await ensureLesson(finalMod._id, 0, {
    title: finalTest.title,
    summary: `${n} multiple-choice questions from every chapter. ${finalTest.minutes} minutes, 2 attempts. You need 50% to pass.`,
    type: "exam",
    durationMinutes: finalTest.minutes,
    topics: [...new Set(finalTest.items.map((q) => q.topic))],
    xpReward: 50,
  });
  await ensureQuiz(testLesson, {
    kind: "exam",
    title: finalTest.title,
    instructions: `This test has ${n} questions from all ${CHAPTERS.length} chapters. You have ${finalTest.minutes} minutes. Each question has one right answer and there is no minus marking, so try every question. Use Mark for review to come back to a question later. The test submits automatically when the time is up.`,
    timeLimitMinutes: finalTest.minutes,
    attemptsAllowed: 2,
    passPercent: 50,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: true,
    showAnswers: "after_submit",
    dueDate: new Date(Date.now() + (CHAPTERS.length + 2) * 7 * DAY),
    questions: toQuestions(finalTest.items.map((q) => ({ mcq: q.mcq, topics: [q.topic] }))),
  });

  // Lesson count, duration and every enrolled learner's progress.
  await refreshCourseStats(course._id);
  const lessonCount = await Lesson.countDocuments({ course: course._id });
  console.log(`✓ Course "${title}": ${CHAPTERS.length} chapters + final test, ${lessonCount} lessons (${added} added now)${pdfFailures ? `, ${pdfFailures} worksheet PDF(s) still missing` : ""}`);
  return course._id;
}
