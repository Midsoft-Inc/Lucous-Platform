import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const LESSON_TYPES = ["video", "game", "simulation", "quiz", "exam", "assignment"] as const;
/** Lesson types whose content is an uploaded, sandboxed HTML package. */
export const HTML_LESSON_TYPES = ["game", "simulation"] as const;
/** Lesson types backed by a Quiz document. */
export const QUIZ_LESSON_TYPES = ["quiz", "exam"] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

const LessonSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    module: { type: Schema.Types.ObjectId, ref: "Module", required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    summary: { type: String, default: "", maxlength: 2000 },
    type: { type: String, enum: LESSON_TYPES, required: true },
    order: { type: Number, required: true, default: 0 },
    durationMinutes: { type: Number, default: 0, min: 0 },
    // video
    youtubeId: { type: String, trim: true },
    // game — files live under gameStorageKey (e.g. "games/<lessonId>/<version>") and are
    // served sandboxed from gameFileUrl ("/games/play/<lessonId>/<entry>").
    gameFileUrl: { type: String },
    gameStorageKey: { type: String },
    gameEntry: { type: String, default: "index.html" },
    gameMaxScore: { type: Number, default: 100 },
    // Built-in React activity (lib/activities.ts) used instead of an uploaded package.
    activityKey: { type: String, trim: true },
    // assignment
    assignment: { type: Schema.Types.ObjectId, ref: "Assignment" },
    // quiz / exam
    quiz: { type: Schema.Types.ObjectId, ref: "Quiz" },
    // Topic tags feed the weak-topic analysis.
    topics: { type: [String], default: [] },
    isPreview: { type: Boolean, default: false },
    xpReward: { type: Number, default: 10 },
  },
  { timestamps: true },
);

LessonSchema.index({ course: 1, module: 1, order: 1 });
LessonSchema.index({ course: 1, topics: 1 });

export type LessonDoc = InferSchemaType<typeof LessonSchema> & { _id: Types.ObjectId };

export const Lesson: Model<LessonDoc> = (models.Lesson as Model<LessonDoc>) ?? model<LessonDoc>("Lesson", LessonSchema);
