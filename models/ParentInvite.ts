import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

/** One-time code a student shares with a parent to link their accounts. */
const ParentInviteSchema = new Schema(
  {
    codeHash: { type: String, required: true },
    student: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
    usedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

ParentInviteSchema.index({ codeHash: 1 }, { unique: true });
// Remove a day after expiry.
ParentInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

export type ParentInviteDoc = InferSchemaType<typeof ParentInviteSchema> & { _id: Types.ObjectId };

export const ParentInvite: Model<ParentInviteDoc> =
  (models.ParentInvite as Model<ParentInviteDoc>) ?? model<ParentInviteDoc>("ParentInvite", ParentInviteSchema);
