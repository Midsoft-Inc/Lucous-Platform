import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const STUDENT_QUESTION_STATUSES = ["open", "answered"] as const;

/** A student's question to the teacher about a lesson (and optionally one of its topics), with the teacher's answer. */
const QuestionSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    lesson: { type: Schema.Types.ObjectId, ref: "Lesson", required: true },
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    topic: { type: String, trim: true, maxlength: 120, default: "" },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: STUDENT_QUESTION_STATUSES, default: "open" },
    answer: { type: String, trim: true, maxlength: 5000 },
    answeredBy: { type: Schema.Types.ObjectId, ref: "User" },
    answeredAt: { type: Date },
  },
  { timestamps: true },
);

QuestionSchema.index({ course: 1, lesson: 1, createdAt: -1 });
QuestionSchema.index({ course: 1, status: 1, createdAt: 1 });
QuestionSchema.index({ student: 1, course: 1, createdAt: -1 });

export type StudentQuestionDoc = InferSchemaType<typeof QuestionSchema> & { _id: Types.ObjectId };

export const StudentQuestion: Model<StudentQuestionDoc> = (models.StudentQuestion as Model<StudentQuestionDoc>) ?? model<StudentQuestionDoc>("StudentQuestion", QuestionSchema);
