import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const SUBMISSION_STATUSES = ["SUBMITTED", "GRADED"] as const;

/** Every upload is a new attempt, so the full submission history is kept. */
const SubmissionSchema = new Schema(
  {
    assignment: { type: Schema.Types.ObjectId, ref: "Assignment", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    attempt: { type: Number, default: 1 },
    fileUrl: { type: String, required: true },
    fileStorageKey: { type: String },
    fileName: { type: String, default: "" },
    mimeType: { type: String, required: true },
    note: { type: String, default: "", maxlength: 2000 },
    submittedAt: { type: Date, default: Date.now },
    isLate: { type: Boolean, default: false },
    status: { type: String, enum: SUBMISSION_STATUSES, default: "SUBMITTED", index: true },
    marks: { type: Number, min: 0 },
    feedback: { type: String, default: "", maxlength: 5000 },
    gradedAt: { type: Date },
    gradedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

SubmissionSchema.index({ assignment: 1, user: 1, attempt: -1 });
SubmissionSchema.index({ user: 1, course: 1 });
SubmissionSchema.index({ course: 1, status: 1, submittedAt: -1 });

export type SubmissionDoc = InferSchemaType<typeof SubmissionSchema> & { _id: Types.ObjectId };

export const Submission: Model<SubmissionDoc> =
  (models.Submission as Model<SubmissionDoc>) ?? model<SubmissionDoc>("Submission", SubmissionSchema);
