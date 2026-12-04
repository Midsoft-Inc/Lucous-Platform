import { z } from "zod";
import { getClientIp, ok, parseBody, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { markPaymentFailed } from "@/services/payments";

const Schema = z.object({
  orderId: z.string().regex(/^order_[A-Za-z0-9]+$/),
  paymentId: z.string().regex(/^pay_[A-Za-z0-9]+$/).optional(),
  reason: z.string().trim().max(500).default("Payment failed"),
});

/**
 * Records a failure reported by Checkout's `payment.failed` event. Only
 * `created` orders are affected, and a later successful attempt on the same
 * order still flips it to `paid`, so this can't be abused to block a purchase.
 */
export const POST = route(async (req) => {
  await rateLimit({ key: `pay:failed:ip:${getClientIp(req)}`, limit: 30, windowSec: 10 * 60 });
  const body = await parseBody(req, Schema);
  await markPaymentFailed(body.orderId, { reason: body.reason, paymentId: body.paymentId, source: "client" });
  return ok({ recorded: true });
});
