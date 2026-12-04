import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const ATTEMPT_STATUSES = ["in_progress", "submitted"] as const;

const AnswerSchema = new Schema(
  {
    question: { type: Schema.Types.ObjectId, required: true },
    /** Option ids for choice questions. */
    optionIds: { type: [Schema.Types.ObjectId], default: [] },
    /** Free text for short_text / numeric. */
    text: { type: String, default: "", maxlength: 2000 },
  },
  { _id: false },
);

const ResultSchema = new Schema(
  {
    question: { type: Schema.Types.ObjectId, required: true },
    answered: { type: Boolean, default: false },
    correct: { type: Boolean, default: false },
    marksAwarded: { type: Number, default: 0 },
    maxMarks: { type: Number, default: 0 },
    topics: { type: [String], default: [] },
  },
  { _id: false },
);

const QuizAttemptSchema = new Schema(
  {
    quiz: { type: Schema.Types.ObjectId, ref: "Quiz", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    attemptNumber: { type: Number, required: true },
    status: { type: String, enum: ATTEMPT_STATUSES, default: "in_progress", index: true },
    startedAt: { type: Date, default: Date.now },
    /** Server-authoritative deadline (null when untimed). */
    deadlineAt: { type: Date },
    submittedAt: { type: Date },
    autoSubmitted: { type: Boolean, default: false },
    /** Question and option order shown to this learner. */
    questionOrder: { type: [Schema.Types.ObjectId], default: [] },
    optionOrder: { type: Schema.Types.Mixed, default: {} },
    answers: { type: [AnswerSchema], default: [] },
    /** Questions the learner marked for review. */
    flagged: { type: [Schema.Types.ObjectId], default: [] },
    results: { type: [ResultSchema], default: [] },
    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    percent: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    xpAwarded: { type: Number, default: 0 },
  },
  { timestamps: true },
);

QuizAttemptSchema.index({ quiz: 1, user: 1, attemptNumber: 1 }, { unique: true });
QuizAttemptSchema.index({ user: 1, course: 1, status: 1 });
QuizAttemptSchema.index({ quiz: 1, status: 1, submittedAt: -1 });

export type QuizAttemptDoc = InferSchemaType<typeof QuizAttemptSchema> & { _id: Types.ObjectId };

export const QuizAttempt: Model<QuizAttemptDoc> =
  (models.QuizAttempt as Model<QuizAttemptDoc>) ?? model<QuizAttemptDoc>("QuizAttempt", QuizAttemptSchema);
