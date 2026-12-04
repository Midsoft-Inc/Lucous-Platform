import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const OTP_PURPOSES = ["ENROLL", "RESET_PASSWORD"] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

const OtpSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    verifiedAt: { type: Date },
    // Hash of the one-time verification token returned after a successful verify.
    verificationTokenHash: { type: String },
    verificationTokenExpiresAt: { type: Date },
    consumedAt: { type: Date },
    // TTL: MongoDB deletes the document once this date passes.
    purgeAt: { type: Date, required: true },
  },
  { timestamps: true },
);

OtpSchema.index({ email: 1, purpose: 1 }, { unique: true });
OtpSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export type OtpDoc = InferSchemaType<typeof OtpSchema> & { _id: Types.ObjectId };

export const Otp: Model<OtpDoc> = (models.Otp as Model<OtpDoc>) ?? model<OtpDoc>("Otp", OtpSchema);
