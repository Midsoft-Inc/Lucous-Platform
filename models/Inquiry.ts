import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const INQUIRY_KINDS = ["demo", "partner", "contact"] as const;
export const INQUIRY_STATUSES = ["new", "contacted", "closed"] as const;
export type InquiryKind = (typeof INQUIRY_KINDS)[number];
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];

/** A form response from the public site (school demo, partnership or contact), followed up in the admin console. */
const InquirySchema = new Schema(
  {
    kind: { type: String, enum: INQUIRY_KINDS, required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
    phone: { type: String, trim: true, maxlength: 20, default: "" },
    organisation: { type: String, trim: true, maxlength: 200, default: "" },
    role: { type: String, trim: true, maxlength: 80, default: "" },
    city: { type: String, trim: true, maxlength: 80, default: "" },
    size: { type: String, trim: true, maxlength: 80, default: "" },
    partnerType: { type: String, trim: true, maxlength: 80, default: "" },
    message: { type: String, trim: true, maxlength: 4000, default: "" },
    status: { type: String, enum: INQUIRY_STATUSES, default: "new" },
    adminNote: { type: String, trim: true, maxlength: 2000, default: "" },
    ip: { type: String, default: "" },
  },
  { timestamps: true },
);

InquirySchema.index({ createdAt: -1 });
InquirySchema.index({ kind: 1, status: 1, createdAt: -1 });

export type InquiryDoc = InferSchemaType<typeof InquirySchema> & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };

export const Inquiry: Model<InquiryDoc> = (models.Inquiry as Model<InquiryDoc>) ?? model<InquiryDoc>("Inquiry", InquirySchema);
