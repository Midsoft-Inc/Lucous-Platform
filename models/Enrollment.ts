import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const ENROLLMENT_STATUSES = ["ACTIVE", "REVOKED", "REFUND_FLAGGED"] as const;
export const ENROLLMENT_SOURCES = ["PURCHASE", "MANUAL", "SEED"] as const;

const EnrollmentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    status: { type: String, enum: ENROLLMENT_STATUSES, default: "ACTIVE", index: true },
    source: { type: String, enum: ENROLLMENT_SOURCES, default: "PURCHASE" },
    payment: { type: Schema.Types.ObjectId, ref: "Payment" },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    completedAt: { type: Date },
    lastAccessedAt: { type: Date },
    lastLesson: { type: Schema.Types.ObjectId, ref: "Lesson" },
  },
  { timestamps: true },
);

EnrollmentSchema.index({ user: 1, course: 1 }, { unique: true });
EnrollmentSchema.index({ createdAt: -1 });

export type EnrollmentDoc = InferSchemaType<typeof EnrollmentSchema> & { _id: Types.ObjectId };

export const Enrollment: Model<EnrollmentDoc> =
  (models.Enrollment as Model<EnrollmentDoc>) ?? model<EnrollmentDoc>("Enrollment", EnrollmentSchema);
