import { ApiError, Errors, ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { Payment } from "@/models";
import { syncPaymentWithRazorpay } from "@/services/payments";

/** Reconcile one payment with Razorpay (fulfils paid-but-stuck orders, records refunds/failures). */
export const POST = route<{ paymentId: string }>(async (req, { params }) => {
  await requireUser(req, { roles: ["ADMIN"] });
  if (!isObjectId(params.paymentId) || !(await Payment.exists({ _id: params.paymentId }))) throw Errors.notFound("Payment not found");
  try {
    return ok(await syncPaymentWithRazorpay(params.paymentId, "sync"));
  } catch (err) {
    throw new ApiError(502, (err as Error).message, "SYNC_FAILED");
  }
});
