import { z } from "zod";
import { ApiError, Errors, getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { razorpay, razorpayErrorMessage, toPaise } from "@/lib/razorpay";
import { rateLimit } from "@/lib/rate-limit";
import { isObjectId } from "@/lib/validators";
import { Payment } from "@/models";
import { recordRefund } from "@/services/payments";

const Schema = z.object({
  /** Rupees; omit for a full refund. */
  amount: z.number().positive().optional(),
  reason: z.string().trim().max(200).default("Refund by Lucous admin"),
});

/**
 * Refund a paid payment through Razorpay, mark it refunded, and revoke the
 * enrolment (full refund) or flag it for review (partial refund).
 */
export const POST = route<{ paymentId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  await rateLimit({ key: `refund:${admin.id}`, limit: 30, windowSec: 60 * 60 });
  if (!isObjectId(params.paymentId)) throw Errors.notFound("Payment not found");
  const body = await parseBody(req, Schema);

  const payment = await Payment.findById(params.paymentId).lean();
  if (!payment) throw Errors.notFound("Payment not found");
  if (payment.status !== "paid" || !payment.razorpayPaymentId) throw Errors.badRequest("Only paid payments can be refunded");
  const amount = body.amount != null ? toPaise(body.amount) : payment.amount;
  if (amount > payment.amount) throw Errors.badRequest("Refund can't exceed the amount paid");

  let refund: { id: string; amount?: number | string };
  try {
    refund = (await razorpay().payments.refund(payment.razorpayPaymentId, {
      amount,
      speed: "normal",
      notes: { reason: body.reason, refundedBy: admin.id },
    })) as { id: string; amount?: number | string };
  } catch (err) {
    await audit({ action: "payment.refund_failed", actor: admin.id, actorRole: "ADMIN", entityType: "Payment", entityId: payment._id, meta: { error: razorpayErrorMessage(err) } });
    throw new ApiError(502, `Razorpay refused the refund: ${razorpayErrorMessage(err)}`, "RAZORPAY_ERROR");
  }

  await recordRefund({
    razorpayPaymentId: payment.razorpayPaymentId,
    refundId: refund.id,
    amountPaise: Number(refund.amount ?? amount),
    actor: admin.id,
    actorRole: "ADMIN",
    source: "admin",
  });
  await audit({ action: "payment.refund_requested", actor: admin.id, actorRole: "ADMIN", entityType: "Payment", entityId: payment._id, ip: getClientIp(req), meta: { amount, reason: body.reason } });
  return ok({ refundId: refund.id, amount });
});
