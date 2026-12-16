import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

const AssignmentSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    module: { type: Schema.Types.ObjectId, ref: "Module" },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson" },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    instructions: { type: String, default: "", maxlength: 10_000 },
    pdfUrl: { type: String, default: "" },
    pdfStorageKey: { type: String },
    // Assignments have no deadline: students can submit any time. Kept only for old records.
    dueDate: { type: Date, default: null },
    maxMarks: { type: Number, required: true, min: 1 },
    topics: { type: [String], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

AssignmentSchema.index({ course: 1, createdAt: -1 });
AssignmentSchema.index({ lesson: 1 });

export type AssignmentDoc = InferSchemaType<typeof AssignmentSchema> & { _id: Types.ObjectId };

export const Assignment: Model<AssignmentDoc> =
  (models.Assignment as Model<AssignmentDoc>) ?? model<AssignmentDoc>("Assignment", AssignmentSchema);
