import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const ROLES = ["ADMIN", "TEACHER", "STUDENT", "PARENT"] as const;
export type Role = (typeof ROLES)[number];

const BadgeSchema = new Schema(
  {
    key: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    awardedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const UserSchema = new Schema(
  {
    role: { type: String, enum: ROLES, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // Required for every role except PARENT (parents sign in with a username).
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      required: function (this: { role: Role }) {
        return this.role !== "PARENT";
      },
    },
    username: { type: String, trim: true, lowercase: true, maxlength: 40 },
    phone: { type: String, trim: true, default: "" },
    passwordHash: { type: String, required: true, select: false },
    learnerId: { type: String, trim: true, uppercase: true },
    mustChangePassword: { type: Boolean, default: false },
    // Incremented on password change/reset to invalidate existing sessions.
    sessionVersion: { type: Number, default: 0 },
    parentOf: [{ type: Schema.Types.ObjectId, ref: "User" }],
    isActive: { type: Boolean, default: true, index: true },
    avatarUrl: { type: String, default: "" },
    bio: { type: String, default: "", maxlength: 1000 },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    streak: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastActiveDate: { type: String, default: "" }, // YYYY-MM-DD in Asia/Kolkata
    },
    badges: { type: [BadgeSchema], default: [] },
    lastLoginAt: { type: Date },
    lastActiveAt: { type: Date },
  },
  { timestamps: true },
);

UserSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
UserSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: "string" } } });
UserSchema.index({ learnerId: 1 }, { unique: true, partialFilterExpression: { learnerId: { $type: "string" } } });
UserSchema.index({ parentOf: 1 });
UserSchema.index({ name: "text", email: "text", learnerId: "text" });

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: Types.ObjectId };

export const User: Model<UserDoc> = (models.User as Model<UserDoc>) ?? model<UserDoc>("User", UserSchema);
