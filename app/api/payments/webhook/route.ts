import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { audit } from "@/lib/audit";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { Payment } from "@/models";
import { fulfillEnrollment } from "@/services/fulfillment";
import { markPaymentFailed, recordRefund } from "@/services/payments";

export const dynamic = "force-dynamic";

type Entity<T> = { entity: T };
type WebhookEvent = {
  event: string;
  payload: {
    payment?: Entity<{ id: string; order_id: string; method?: string; amount: number; error_description?: string | null }>;
    order?: Entity<{ id: string }>;
    refund?: Entity<{ id: string; payment_id: string; amount: number }>;
  };
};

const done = (data: Record<string, unknown> = {}) =>
  NextResponse.json({ success: true, data, error: null }, { status: 200 });

/**
 * Razorpay webhook — the safety net that guarantees a paid learner is never lost.
 * Events: payment.captured, order.paid, payment.failed, refund.processed.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return NextResponse.json(
      { success: false, data: null, error: { message: "Invalid signature", code: "SIGNATURE_INVALID" } },
      { status: 400 },
    );
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw) as WebhookEvent;
  } catch {
    return NextResponse.json({ success: false, data: null, error: { message: "Bad JSON", code: "BAD_REQUEST" } }, { status: 400 });
  }

  await connectDB();
  const eventId = req.headers.get("x-razorpay-event-id") ?? "";
  const orderId = event.payload.payment?.entity.order_id ?? event.payload.order?.entity.id ?? null;
  const refundPaymentId = event.payload.refund?.entity.payment_id ?? null;

  // Dedupe on the event id (Razorpay retries deliveries).
  if (eventId && (await Payment.exists({ webhookEventIds: eventId }))) {
    return done({ duplicate: true });
  }

  await audit({ action: "payment.webhook_received", entityType: "Payment", entityId: orderId ?? refundPaymentId ?? "", meta: { event: event.event, eventId } });

  try {
    switch (event.event) {
      case "payment.captured":
      case "order.paid": {
        const p = event.payload.payment?.entity;
        if (orderId && p) await fulfillEnrollment(orderId, p.id, { method: p.method, source: "webhook" });
        break;
      }
      case "payment.failed": {
        const p = event.payload.payment?.entity;
        if (orderId && p) {
          await markPaymentFailed(orderId, { reason: p.error_description ?? "Payment failed", paymentId: p.id, source: "webhook" });
        }
        break;
      }
      case "refund.processed": {
        const r = event.payload.refund?.entity;
        if (r) await recordRefund({ razorpayPaymentId: r.payment_id, refundId: r.id, amountPaise: r.amount, source: "webhook" });
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("[lucous:webhook] processing failed", event.event, err);
    await audit({ action: "payment.webhook_error", entityType: "Payment", entityId: orderId ?? "", meta: { event: event.event, eventId, error: String(err) } });
    // Non-2xx makes Razorpay retry; the reconcile cron is a further backstop.
    return NextResponse.json({ success: false, data: null, error: { message: "Processing failed", code: "INTERNAL_ERROR" } }, { status: 500 });
  }

  if (eventId) {
    const filter = orderId ? { razorpayOrderId: orderId } : refundPaymentId ? { razorpayPaymentId: refundPaymentId } : null;
    if (filter) await Payment.updateOne(filter, { $addToSet: { webhookEventIds: eventId } });
  }
  return done();
}
