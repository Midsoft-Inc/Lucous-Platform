import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

/**
 * One row per learner per Play Zone activity: the activity's save data (adventure
 * progress, flashcard boxes, lab challenges) plus best score and today's XP.
 */
const PlayStateSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    key: { type: String, required: true, trim: true, maxlength: 80 },
    data: { type: Schema.Types.Mixed, default: {} },
    best: { type: Number, default: 0, min: 0, max: 100 },
    plays: { type: Number, default: 0, min: 0 },
    // XP earned today (Asia/Kolkata), so replaying can't farm XP.
    xpDate: { type: String, default: "" },
    xpToday: { type: Number, default: 0, min: 0 },
    xpTotal: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, minimize: false },
);

PlayStateSchema.index({ user: 1, key: 1 }, { unique: true });
PlayStateSchema.index({ user: 1, xpDate: 1 });

export type PlayStateDoc = InferSchemaType<typeof PlayStateSchema> & { _id: Types.ObjectId };

export const PlayState: Model<PlayStateDoc> = (models.PlayState as Model<PlayStateDoc>) ?? model<PlayStateDoc>("PlayState", PlayStateSchema);
