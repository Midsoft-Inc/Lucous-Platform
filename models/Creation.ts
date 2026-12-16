import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const CREATION_KINDS = ["drawing", "comic", "story", "mindmap", "slides", "code", "atom", "deck"] as const;
export type CreationKind = (typeof CREATION_KINDS)[number];

/** Something a learner made in Create & Build (or a custom flashcard deck). */
const CreationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: CREATION_KINDS, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    data: { type: Schema.Types.Mixed, default: {} },
    // Small preview image (data URL) for the gallery.
    thumbnail: { type: String, default: "", maxlength: 300_000 },
  },
  { timestamps: true, minimize: false },
);

CreationSchema.index({ user: 1, kind: 1, updatedAt: -1 });
CreationSchema.index({ user: 1, updatedAt: -1 });

export type CreationDoc = InferSchemaType<typeof CreationSchema> & { _id: Types.ObjectId };

export const Creation: Model<CreationDoc> = (models.Creation as Model<CreationDoc>) ?? model<CreationDoc>("Creation", CreationSchema);
