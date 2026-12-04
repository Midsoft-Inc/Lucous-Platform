import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

const LessonProgressSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date },
    // Video tracking
    watchedSeconds: { type: Number, default: 0 },
    lastPositionSeconds: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    percentWatched: { type: Number, default: 0, min: 0, max: 100 },
    xpAwarded: { type: Boolean, default: false },
    /** Learner flagged this lesson to come back to. */
    markedForReview: { type: Boolean, default: false },
    markedAt: { type: Date },
  },
  { timestamps: true },
);

LessonProgressSchema.index({ user: 1, lesson: 1 }, { unique: true });
LessonProgressSchema.index({ user: 1, course: 1 });
LessonProgressSchema.index({ course: 1, updatedAt: -1 });

export type LessonProgressDoc = InferSchemaType<typeof LessonProgressSchema> & { _id: Types.ObjectId };

export const LessonProgress: Model<LessonProgressDoc> =
  (models.LessonProgress as Model<LessonProgressDoc>) ??
  model<LessonProgressDoc>("LessonProgress", LessonProgressSchema);
