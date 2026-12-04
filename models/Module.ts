import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

/** A module (a.k.a. level) groups lessons inside a course. */
const ModuleSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: "", maxlength: 2000 },
    order: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

ModuleSchema.index({ course: 1, order: 1 });

export type ModuleDoc = InferSchemaType<typeof ModuleSchema> & { _id: Types.ObjectId };

export const CourseModule: Model<ModuleDoc> =
  (models.Module as Model<ModuleDoc>) ?? model<ModuleDoc>("Module", ModuleSchema);
