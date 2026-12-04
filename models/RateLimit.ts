import { Schema, model, models, type Model } from "mongoose";

/** Fixed-window rate-limit buckets shared across serverless instances. */
type RateLimitDoc = { _id: string; count: number; expiresAt: Date };

const RateLimitSchema = new Schema<RateLimitDoc>(
  {
    _id: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

RateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit: Model<RateLimitDoc> =
  (models.RateLimit as Model<RateLimitDoc>) ?? model<RateLimitDoc>("RateLimit", RateLimitSchema);
