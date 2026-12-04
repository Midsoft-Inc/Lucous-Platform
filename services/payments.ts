import type { Types } from "mongoose";
import { audit } from "@/lib/audit";
import { razorpay, razorpayErrorMessage } from "@/lib/razorpay";
import { Course, Enrollment, Payment, type PaymentStatus } from "@/models";
import { fulfillEnrollment, type FulfillSource } from "@/services/fulfillment";

/** Marks an unpaid order as failed. Never downgrades a paid/refunded payment. */
export async function markPaymentFailed(
  orderId: string,
  info: { reason: string; paymentId?: string; source: "client" | "webhook" | "reconcile" | "sync" },
) {
  const res = await Payment.updateOne(
    { razorpayOrderId: orderId, status: { $in: ["created", "failed"] } },
    { $set: { status: "failed", failureReason: info.reason.slice(0, 500) } },
  );
  if (res.modifiedCount) {
    await audit({
      action: "payment.failed",
      entityType: "Payment",
      entityId: orderId,
      meta: { reason: info.reason, paymentId: info.paymentId, source: info.source },
    });
  }
  return res.modifiedCount > 0;
}

/**
 * Records a processed refund: marks the payment refunded and revokes the
 * enrolment (or flags it for review when the refund is partial).
 */
export async function recordRefund(input: {
  razorpayPaymentId: string;
  refundId: string;
  amountPaise: number;
  actor?: Types.ObjectId | string;
  actorRole?: string;
  source: "admin" | "webhook" | "sync";
}) {
  const payment = await Payment.findOneAndUpdate(
    { razorpayPaymentId: input.razorpayPaymentId, status: { $ne: "refunded" } },
    {
      $set: {
        status: "refunded",
        refundId: input.refundId,
        refundedAt: new Date(),
        refundAmount: input.amountPaise,
      },
    },
    { new: true },
  );
  if (!payment) return null;

  if (payment.user) {
    const full = input.amountPaise >= payment.amount;
    const res = await Enrollment.updateOne(
      { user: payment.user, course: payment.course, status: "ACTIVE" },
      { $set: { status: full ? "REVOKED" : "REFUND_FLAGGED" } },
    );
    if (res.modifiedCount && full) {
      await Course.updateOne({ _id: payment.course, enrollmentCount: { $gt: 0 } }, { $inc: { enrollmentCount: -1 } });
    }
  }

  await audit({
    action: "payment.refunded",
    actor: input.actor,
    actorRole: input.actorRole,
    entityType: "Payment",
    entityId: payment._id,
    meta: { refundId: input.refundId, amountPaise: input.amountPaise, source: input.source },
  });
  return payment;
}

type RzpPayment = {
  id: string;
  status: string;
  amount: number | string;
  currency: string;
  method?: string;
  amount_refunded?: number | string;
  error_description?: string | null;
  created_at: number;
};

export type SyncResult = {
  before: PaymentStatus;
  after: PaymentStatus;
  action: "fulfilled" | "already_fulfilled" | "captured_and_fulfilled" | "marked_failed" | "refunded" | "no_change";
  razorpayStatuses: string[];
};

/**
 * Reconciles one payment against Razorpay (used by the cron and admin "Sync").
 * Captures authorised payments, fulfils captured ones, records refunds and
 * marks orders whose every attempt failed.
 */
export async function syncPaymentWithRazorpay(paymentId: Types.ObjectId | string, source: FulfillSource = "sync"): Promise<SyncResult> {
  const payment = await Payment.findById(paymentId).lean();
  if (!payment) throw new Error("Payment not found");
  const before = payment.status as PaymentStatus;

  let items: RzpPayment[];
  try {
    const res = (await razorpay().orders.fetchPayments(payment.razorpayOrderId)) as unknown as { items: RzpPayment[] };
    items = res.items ?? [];
  } catch (err) {
    throw new Error(`Couldn't fetch order from Razorpay: ${razorpayErrorMessage(err)}`);
  }
  const statuses = items.map((p) => p.status);
  let action: SyncResult["action"] = "no_change";

  const refunded = items.find((p) => p.status === "refunded" || Number(p.amount_refunded ?? 0) > 0);
  let captured = items.find((p) => p.status === "captured");

  if (refunded && payment.status !== "refunded" && payment.razorpayPaymentId === refunded.id) {
    await recordRefund({
      razorpayPaymentId: refunded.id,
      refundId: "synced",
      amountPaise: Number(refunded.amount_refunded ?? refunded.amount),
      source: "sync",
    });
    action = "refunded";
  } else if (payment.status !== "refunded") {
    if (!captured) {
      const authorized = items.find((p) => p.status === "authorized");
      if (authorized && Number(authorized.amount) === payment.amount) {
        try {
          await razorpay().payments.capture(authorized.id, payment.amount, payment.currency);
          captured = { ...authorized, status: "captured" };
          action = "captured_and_fulfilled";
        } catch (err) {
          await audit({
            action: "payment.capture_failed",
            entityType: "Payment",
            entityId: payment._id,
            meta: { error: razorpayErrorMessage(err), source },
          });
        }
      }
    }

    if (captured && Number(captured.amount) === payment.amount) {
      const result = await fulfillEnrollment(payment.razorpayOrderId, captured.id, { method: captured.method, source });
      if (action !== "captured_and_fulfilled") action = result.status === "fulfilled" ? "fulfilled" : "already_fulfilled";
    } else if (items.length > 0 && items.every((p) => p.status === "failed") && payment.status === "created") {
      const last = items.sort((a, b) => b.created_at - a.created_at)[0]!;
      await markPaymentFailed(payment.razorpayOrderId, {
        reason: last.error_description ?? "Payment failed",
        paymentId: last.id,
        source: source === "reconcile" ? "reconcile" : "sync",
      });
      action = "marked_failed";
    }
  }

  await Payment.updateOne({ _id: payment._id }, { $set: { lastSyncedAt: new Date() } });
  const after = ((await Payment.findById(payment._id).select("status").lean())?.status ?? before) as PaymentStatus;
  await audit({
    action: "payment.synced",
    entityType: "Payment",
    entityId: payment._id,
    meta: { before, after, action, statuses, source },
  });
  return { before, after, action, razorpayStatuses: statuses };
}
