import { z } from "zod";
import { ApiError, Errors, getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { razorpay, razorpayErrorMessage, verifyPaymentSignature } from "@/lib/razorpay";
import { rateLimit } from "@/lib/rate-limit";
import { Payment } from "@/models";
import { fulfillEnrollment } from "@/services/fulfillment";

const Schema = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/, "Invalid order id"),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/, "Invalid payment id"),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid signature"),
});

export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `pay:verify:ip:${ip}`, limit: 30, windowSec: 10 * 60 });
  const body = await parseBody(req, Schema);
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body;

  // 1. Signature check (timing-safe).
  if (!verifyPaymentSignature(orderId, paymentId, signature)) {
    await audit({ action: "payment.signature_invalid", entityType: "Payment", entityId: orderId, ip, meta: { paymentId } });
    throw new ApiError(400, "Payment verification failed. If money was debited, it will be reconciled automatically.", "SIGNATURE_INVALID");
  }

  const payment = await Payment.findOne({ razorpayOrderId: orderId }).select("amount currency").lean();
  if (!payment) throw Errors.notFound("Order not found");

  // 2. Confirm with Razorpay: right order, right amount; capture if only authorised.
  let method: string | undefined;
  try {
    const rp = await razorpay().payments.fetch(paymentId);
    if (rp.order_id !== orderId || Number(rp.amount) !== payment.amount) {
      await audit({ action: "payment.mismatch", entityType: "Payment", entityId: orderId, ip, meta: { paymentId, rpAmount: rp.amount } });
      throw new ApiError(400, "Payment details don't match this order. Please contact support.", "PAYMENT_MISMATCH");
    }
    method = rp.method;
    if (rp.status === "authorized") {
      await razorpay().payments.capture(paymentId, payment.amount, payment.currency);
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    // The signature already proves the payment succeeded; carry on and let the
    // webhook/cron fill in details if Razorpay's API is briefly unreachable.
    console.warn("[lucous:payments] fetch/capture failed during verify", razorpayErrorMessage(err));
  }

  await audit({ action: "payment.verified", entityType: "Payment", entityId: orderId, ip, meta: { paymentId, method } });

  // 3. Idempotent fulfilment (account, enrolment, emails).
  const result = await fulfillEnrollment(orderId, paymentId, { signature, method, source: "verify" });
  if (result.status === "not_found") throw Errors.notFound("Order not found");

  return ok({
    status: result.status,
    redirectTo: `/enroll/success?order=${encodeURIComponent(orderId)}`,
  });
});
