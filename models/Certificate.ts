import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

/**
 * Certificate of completion: issued once per learner per course when they pass
 * the course's final test. `number` is public and used to verify it.
 */
const CertificateSchema = new Schema(
  {
    number: { type: String, required: true, trim: true, uppercase: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    quiz: { type: Schema.Types.ObjectId, ref: "Quiz" },
    attempt: { type: Schema.Types.ObjectId, ref: "QuizAttempt" },
    // Snapshot at issue time so the certificate never changes if names are edited.
    studentName: { type: String, required: true, trim: true, maxlength: 120 },
    courseTitle: { type: String, required: true, trim: true, maxlength: 160 },
    grade: { type: Number, default: null },
    percent: { type: Number, required: true, min: 0, max: 100 },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

CertificateSchema.index({ number: 1 }, { unique: true });
CertificateSchema.index({ user: 1, course: 1 }, { unique: true });

export type CertificateDoc = InferSchemaType<typeof CertificateSchema> & { _id: Types.ObjectId };

export const Certificate: Model<CertificateDoc> = (models.Certificate as Model<CertificateDoc>) ?? model<CertificateDoc>("Certificate", CertificateSchema);
