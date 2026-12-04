import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const QUESTION_TYPES = ["single", "multiple", "true_false", "short_text", "numeric"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export const QUIZ_KINDS = ["quiz", "exam"] as const;
export const SHOW_ANSWERS = ["immediately", "after_submit", "after_due", "never"] as const;

const OptionSchema = new Schema({ text: { type: String, required: true, maxlength: 1000 } }, { _id: true });

/**
 * A question. Correct answers live only on the server:
 * - single / true_false: `correctOptionIds` has one id
 * - multiple: `correctOptionIds` has one or more ids (all-or-nothing)
 * - short_text: `acceptedAnswers` (case/whitespace-insensitive match)
 * - numeric: `numericAnswer` ± `tolerance`
 */
const QuestionSchema = new Schema(
  {
    type: { type: String, enum: QUESTION_TYPES, required: true },
    text: { type: String, required: true, maxlength: 5000 },
    imageUrl: { type: String, default: "" },
    options: { type: [OptionSchema], default: [] },
    correctOptionIds: { type: [Schema.Types.ObjectId], default: [] },
    acceptedAnswers: { type: [String], default: [] },
    numericAnswer: { type: Number },
    tolerance: { type: Number, default: 0, min: 0 },
    marks: { type: Number, default: 1, min: 0 },
    explanation: { type: String, default: "", maxlength: 5000 },
    topics: { type: [String], default: [] },
  },
  { _id: true },
);

const QuizSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true, unique: true },
    kind: { type: String, enum: QUIZ_KINDS, default: "quiz" },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    instructions: { type: String, default: "", maxlength: 10_000 },
    /** 0 = untimed. */
    timeLimitMinutes: { type: Number, default: 0, min: 0, max: 600 },
    /** 0 = unlimited. */
    attemptsAllowed: { type: Number, default: 0, min: 0, max: 50 },
    passPercent: { type: Number, default: 60, min: 0, max: 100 },
    /** Marks deducted per wrong (answered) objective question. */
    negativeMarks: { type: Number, default: 0, min: 0 },
    shuffleQuestions: { type: Boolean, default: false },
    shuffleOptions: { type: Boolean, default: false },
    showAnswers: { type: String, enum: SHOW_ANSWERS, default: "after_submit" },
    availableFrom: { type: Date },
    dueDate: { type: Date },
    questions: { type: [QuestionSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

QuizSchema.index({ course: 1, dueDate: 1 });

export type QuizDoc = InferSchemaType<typeof QuizSchema> & { _id: Types.ObjectId };
export type QuestionDoc = QuizDoc["questions"][number] & { _id: Types.ObjectId };

export const Quiz: Model<QuizDoc> = (models.Quiz as Model<QuizDoc>) ?? model<QuizDoc>("Quiz", QuizSchema);
