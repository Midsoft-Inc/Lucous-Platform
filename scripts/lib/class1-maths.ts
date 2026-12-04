import mongoose, { type Types } from "mongoose";
import { storage } from "@/lib/storage";
import { Assignment, Course, CourseModule, Enrollment, Lesson, LessonProgress, Note, Quiz, QuizAttempt, Submission } from "@/models";
import { refreshCourseStats } from "@/services/courses";
import { makeWorksheetPdf } from "./simple-pdf";
import { CLASS1_CHAPTERS, CLASS1_COURSE, CLASS1_FINAL_TEST, type Mcq } from "./class1-maths-content";

const DAY = 24 * 60 * 60 * 1000;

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
async function resetCourse(courseId: Types.ObjectId) {
  if (await Enrollment.exists({ course: courseId })) {
    throw new Error("Class 1 – Maths has enrolments, so it can't be reset. Run without --reset to fill in what's missing instead.");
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
  console.log(`• Reset Class 1 – Maths (${lessons.length} lessons removed)`);
}

/**
 * Creates the full "Class 1 – Maths" course: 8 chapters of
 * Video → Simulation → Game → Quiz → Assignment, then the Class 1 Maths Test.
 * Resumable: existing chapters, lessons, tests and worksheets are reused and only
 * what is missing is created (e.g. after a failed upload). Pass reset to rebuild.
 */
export async function seedClass1Maths(teacherId: Types.ObjectId, { reset = false } = {}) {
  const found = await Course.findOne({ slug: CLASS1_COURSE.slug }).select("_id").lean();
  if (found && reset) await resetCourse(found._id);

  const { slug, title, shortDescription, description, price, discountPrice, category, level, whatYoullLearn, requirements } = CLASS1_COURSE;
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

  for (const [i, ch] of CLASS1_CHAPTERS.entries()) {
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
      instructions: "Read each question (ask an adult to read it with you if needed), pick one answer, then press Submit. You can try again as many times as you like.",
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
      summary: "Download the worksheet, complete it on paper and upload a photo or PDF of your work.",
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
        instructions: `${ch.worksheet.instructions}\n\nDownload the PDF worksheet, print it (or copy the questions into your notebook), complete it, then upload a clear photo or PDF of your work.`,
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
      const pdf = makeWorksheetPdf(ch.worksheet.title, `Class 1 - Maths  |  ${ch.title.replace(" · ", ": ")}  |  Max marks 10`, ch.worksheet.instructions, ch.worksheet.questions);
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
  const finalMod = await ensureModule(
    CLASS1_CHAPTERS.length,
    "Final Test · Class 1 Maths Test",
    "One test covering all 8 chapters. Finish the chapters first, then show what you have learnt!",
  );
  const testTitle = "Class 1 Maths Test";
  const testLesson = await ensureLesson(finalMod._id, 0, {
    title: testTitle,
    summary: "20 multiple-choice questions from every chapter. 30 minutes, 2 attempts. You need 50% to pass.",
    type: "exam",
    durationMinutes: 30,
    topics: [...new Set(CLASS1_FINAL_TEST.map((q) => q.topic))],
    xpReward: 50,
  });
  await ensureQuiz(testLesson, {
    kind: "exam",
    title: testTitle,
    instructions:
      "This test has 20 questions from all 8 chapters. You have 30 minutes. Each question has one right answer and there is no minus marking, so try every question. Use Mark for review to come back to a question later. The test submits automatically when the time is up.",
    timeLimitMinutes: 30,
    attemptsAllowed: 2,
    passPercent: 50,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: true,
    showAnswers: "after_submit",
    dueDate: new Date(Date.now() + 70 * DAY),
    questions: toQuestions(CLASS1_FINAL_TEST.map((q) => ({ mcq: q.mcq, topics: [q.topic] }))),
  });

  // Lesson count, duration and every enrolled learner's progress.
  await refreshCourseStats(course._id);
  const lessonCount = await Lesson.countDocuments({ course: course._id });
  console.log(`✓ Course "${title}": ${CLASS1_CHAPTERS.length} chapters + final test, ${lessonCount} lessons (${added} added now)${pdfFailures ? `, ${pdfFailures} worksheet PDF(s) still missing` : ""}`);
  return course._id;
}
