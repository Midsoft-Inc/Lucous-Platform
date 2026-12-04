import { createHmac, timingSafeEqual } from "crypto";
import Razorpay from "razorpay";
import { env } from "@/lib/env";

/**
 * Razorpay server helpers. Test vs live mode is decided purely by the keys in
 * env (rzp_test_* / rzp_live_*). Secrets never leave the server.
 */
const globalForRzp = globalThis as unknown as { __lucousRazorpay?: Razorpay };

export function razorpay(): Razorpay {
  if (!globalForRzp.__lucousRazorpay) {
    globalForRzp.__lucousRazorpay = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return globalForRzp.__lucousRazorpay;
}

export function isLiveMode() {
  return env.RAZORPAY_KEY_ID.startsWith("rzp_live_");
}

/** Rupees → paise as an integer (e.g. 1499 → 149900, 99.5 → 9950). */
export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0) throw new Error(`Invalid rupee amount: ${rupees}`);
  return Math.round(rupees * 100);
}

function safeEqualHex(expectedHex: string, receivedHex: string) {
  if (!/^[a-f0-9]+$/i.test(receivedHex)) return false;
  const a = Buffer.from(expectedHex, "hex");
  const b = Buffer.from(receivedHex, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout signature: HMAC_SHA256(order_id + "|" + payment_id, KEY_SECRET). */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC_SHA256(rawBody, WEBHOOK_SECRET), sent in x-razorpay-signature. */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Razorpay receipts are limited to 40 characters. */
export function makeReceipt() {
  return `lc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Normalises the SDK's error objects into a readable message. */
export function razorpayErrorMessage(err: unknown) {
  const e = err as { error?: { description?: string }; message?: string; statusCode?: number };
  return e?.error?.description ?? e?.message ?? "Razorpay request failed";
}
