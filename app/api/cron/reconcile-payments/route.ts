import { timingSafeEqual } from "crypto";
import { Errors, ok, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";
import { Payment } from "@/models";
import { syncPaymentWithRazorpay } from "@/services/payments";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STALE_MS = 15 * 60 * 1000;
const LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;
const BATCH = 50;

function authorized(header: string | null) {
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  const got = Buffer.from(header ?? "");
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/**
 * Reconciles payments that never completed in our DB:
 *  - `created` orders older than 15 minutes (verify + webhook both missed), and
 *  - `paid` orders whose fulfilment crashed (no fulfilledAt).
 * Protected by `Authorization: Bearer $CRON_SECRET` (what Vercel Cron sends).
 */
async function handler(req: Request) {
  if (!authorized(req.headers.get("authorization"))) throw Errors.unauthorized("Invalid cron secret");

  const now = Date.now();
  const candidates = await Payment.find({
    createdAt: { $gt: new Date(now - LOOKBACK_MS) },
    $or: [
      { status: "created", createdAt: { $lt: new Date(now - STALE_MS) } },
      { status: "paid", fulfilledAt: { $exists: false } },
    ],
  })
    .sort({ lastSyncedAt: 1, createdAt: 1 })
    .limit(BATCH)
    .select("_id razorpayOrderId")
    .lean();

  const results: { orderId: string; action?: string; error?: string }[] = [];
  for (const p of candidates) {
    try {
      const r = await syncPaymentWithRazorpay(p._id, "reconcile");
      results.push({ orderId: p.razorpayOrderId, action: r.action });
    } catch (err) {
      results.push({ orderId: p.razorpayOrderId, error: (err as Error).message });
    }
  }

  const summary = {
    checked: results.length,
    fulfilled: results.filter((r) => r.action?.includes("fulfilled")).length,
    failed: results.filter((r) => r.action === "marked_failed").length,
    errors: results.filter((r) => r.error).length,
  };
  await audit({ action: "payment.reconcile_run", meta: summary });
  return ok({ ...summary, results });
}

export const GET = route(async (req) => handler(req));
export const POST = route(async (req) => handler(req));
