import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";

export const PAYMENT_STATUSES = ["created", "paid", "failed", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const PaymentSchema = new Schema(
  {
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String },
    signature: { type: String },
    // Amount in paise (integer).
    amount: { type: Number, required: true, min: 0, validate: Number.isInteger },
    // Breakdown of `amount` (paise): course price before tax and 18% GST. Absent on older payments.
    baseAmount: { type: Number, min: 0 },
    gstAmount: { type: Number, min: 0 },
    currency: { type: String, default: "INR" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "created", index: true },
    method: { type: String },
    receipt: { type: String, required: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    // Buyer details captured at checkout (the user may not exist yet).
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, index: true },
    phone: { type: String, required: true },
    invoiceNumber: { type: String },
    paidAt: { type: Date },
    // Set once enrollment + account creation is complete (idempotency marker).
    fulfilledAt: { type: Date },
    // Short-lived claim so only one worker (verify / webhook / cron) fulfils at a time.
    fulfillmentLockedAt: { type: Date },
    // Account auto-created by this payment, so a retried fulfilment can still email credentials.
    createdUser: { type: Schema.Types.ObjectId, ref: "User" },
    welcomeEmailSentAt: { type: Date },
    receiptEmailSentAt: { type: Date },
    failureReason: { type: String },
    refundId: { type: String },
    refundedAt: { type: Date },
    refundAmount: { type: Number },
    webhookEventIds: { type: [String], default: [] },
    lastSyncedAt: { type: Date },
  },
  { timestamps: true },
);

PaymentSchema.index({ razorpayOrderId: 1 }, { unique: true });
PaymentSchema.index(
  { razorpayPaymentId: 1 },
  { unique: true, partialFilterExpression: { razorpayPaymentId: { $type: "string" } } },
);
PaymentSchema.index(
  { invoiceNumber: 1 },
  { unique: true, partialFilterExpression: { invoiceNumber: { $type: "string" } } },
);
PaymentSchema.index({ status: 1, createdAt: -1 });
PaymentSchema.index({ webhookEventIds: 1 });

export type PaymentDoc = InferSchemaType<typeof PaymentSchema> & { _id: Types.ObjectId };

export const Payment: Model<PaymentDoc> =
  (models.Payment as Model<PaymentDoc>) ?? model<PaymentDoc>("Payment", PaymentSchema);
