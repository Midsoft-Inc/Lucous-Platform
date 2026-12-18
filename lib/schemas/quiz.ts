import { z } from "zod";

// Shared by the teacher editor (client) and the API (server) — keep free of server imports.

const objectId = z.string().regex(/^[a-f\d]{24}$/i);

export const questionInputSchema = z
  .object({
    id: objectId.optional(),
    type: z.enum(["single", "multiple", "true_false", "short_text", "numeric"]),
    text: z.string().trim().min(1, "Every question needs text").max(5000),
    imageUrl: z.union([z.string().url().regex(/^https:\/\//, "Use an https image link"), z.literal("")]).default(""),
    options: z.array(z.object({ id: objectId.optional(), text: z.string().trim().min(1, "Options can't be empty").max(1000) })).max(10).default([]),
    /** Indexes into `options` that are correct (choice questions). */
    correct: z.array(z.number().int().min(0)).default([]),
    acceptedAnswers: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
    numericAnswer: z.number().finite().nullable().optional(),
    tolerance: z.number().min(0).default(0),
    marks: z.number().min(0).max(100).default(1),
    explanation: z.string().trim().max(5000).default(""),
    topics: z.array(z.string().trim().min(1).max(100, "Each topic tag can be up to 100 characters")).max(10).default([]),
  })
  .superRefine((q, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ["text"] });
    const choice = q.type === "single" || q.type === "multiple" || q.type === "true_false";
    if (choice) {
      if (q.options.length < 2) issue("Choice questions need at least 2 options");
      if (q.correct.some((i) => i >= q.options.length)) issue("A correct answer points to a missing option");
      if (q.type === "true_false" && q.options.length !== 2) issue("True/False questions have exactly 2 options");
      if ((q.type === "single" || q.type === "true_false") && q.correct.length !== 1) issue("Pick exactly one correct option");
      if (q.type === "multiple" && q.correct.length < 1) issue("Pick at least one correct option");
    }
    if (q.type === "short_text" && q.acceptedAnswers.length < 1) issue("Add at least one accepted answer");
    if (q.type === "numeric" && (q.numericAnswer == null || !Number.isFinite(q.numericAnswer))) issue("Enter the correct number");
  });

export const quizSettingsSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    instructions: z.string().trim().max(10_000).default(""),
    timeLimitMinutes: z.number().int().min(0).max(600).default(0),
    attemptsAllowed: z.number().int().min(0).max(50).default(0),
    passPercent: z.number().min(0).max(100).default(60),
    negativeMarks: z.number().min(0).max(10).default(0),
    shuffleQuestions: z.boolean().default(false),
    shuffleOptions: z.boolean().default(false),
    showAnswers: z.enum(["immediately", "after_submit", "after_due", "never"]).default("after_submit"),
    availableFrom: z.coerce.date().nullable().default(null),
    dueDate: z.coerce.date().nullable().default(null),
  })
  .refine((v) => !v.availableFrom || !v.dueDate || v.dueDate > v.availableFrom, { message: "Due date must be after the start date", path: ["dueDate"] });

export const quizSaveSchema = z.object({
  settings: quizSettingsSchema,
  questions: z.array(questionInputSchema).max(300),
});

export type QuestionInput = z.input<typeof questionInputSchema>;
export type QuizSettingsInput = z.input<typeof quizSettingsSchema>;

/** Learner answer payload for autosave/submit. */
export const answersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: objectId,
        optionIds: z.array(objectId).max(10).default([]),
        text: z.string().max(2000).default(""),
      }),
    )
    .max(300),
  flagged: z.array(objectId).max(300).default([]),
});
