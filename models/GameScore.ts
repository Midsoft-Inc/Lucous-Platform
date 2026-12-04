import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

/** One row per game attempt; full history is kept for performance analytics. */
const GameScoreSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, required: true, min: 1 },
    percent: { type: Number, required: true, min: 0, max: 100 },
    // Copied from the lesson at attempt time so analytics survive tag edits.
    topics: { type: [String], default: [] },
    xpAwarded: { type: Number, default: 0 },
  },
  { timestamps: true },
);

GameScoreSchema.index({ user: 1, lesson: 1, createdAt: -1 });
GameScoreSchema.index({ user: 1, course: 1 });
GameScoreSchema.index({ course: 1, topics: 1 });

export type GameScoreDoc = InferSchemaType<typeof GameScoreSchema> & { _id: Types.ObjectId };

export const GameScore: Model<GameScoreDoc> =
  (models.GameScore as Model<GameScoreDoc>) ?? model<GameScoreDoc>("GameScore", GameScoreSchema);
