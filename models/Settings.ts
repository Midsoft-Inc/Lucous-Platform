import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

/** Singleton site settings document (key = "global"). */
const SettingsSchema = new Schema(
  {
    key: { type: String, default: "global" },
    siteName: { type: String, default: "Lucous" },
    contactEmail: { type: String, default: "hello@lucous.in" },
    contactPhone: { type: String, default: "+91 98765 43210" },
    address: { type: String, default: "Bengaluru, Karnataka, India" },
    termsText: { type: String, default: "" },
    privacyText: { type: String, default: "" },
    refundText: { type: String, default: "" },
    weakTopicThreshold: { type: Number, default: 60, min: 1, max: 100 },
    socials: {
      instagram: { type: String, default: "" },
      youtube: { type: String, default: "" },
      linkedin: { type: String, default: "" },
    },
  },
  { timestamps: true },
);

SettingsSchema.index({ key: 1 }, { unique: true });

export type SettingsDoc = InferSchemaType<typeof SettingsSchema> & { _id: Types.ObjectId };

export const Settings: Model<SettingsDoc> =
  (models.Settings as Model<SettingsDoc>) ?? model<SettingsDoc>("Settings", SettingsSchema);

export async function getSettings() {
  return Settings.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global" } },
    { upsert: true, new: true, lean: true },
  );
}
