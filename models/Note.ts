import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const NOTE_COLORS = ["violet", "yellow", "green", "blue", "pink"] as const;

/** A learner's private sticky note on a lesson (optionally pinned to a video timestamp). */
const NoteSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    text: { type: String, required: true, trim: true, maxlength: 5000 },
    videoTime: { type: Number, min: 0 },
    color: { type: String, enum: NOTE_COLORS, default: "violet" },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true },
);

NoteSchema.index({ user: 1, course: 1, lesson: 1, createdAt: -1 });
NoteSchema.index({ user: 1, updatedAt: -1 });

export type NoteDoc = InferSchemaType<typeof NoteSchema> & { _id: Types.ObjectId };

export const Note: Model<NoteDoc> = (models.Note as Model<NoteDoc>) ?? model<NoteDoc>("Note", NoteSchema);
