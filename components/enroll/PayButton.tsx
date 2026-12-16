"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, Lock, RotateCcw, XCircle } from "lucide-react";
import { api, ClientApiError } from "@/lib/client/api";
import { loadRazorpay, type RazorpayFailureResponse, type RazorpaySuccessResponse } from "@/lib/client/razorpay";
import { formatPaise } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type CreateOrderResult = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  courseTitle: string;
  prefill: { name: string; email: string; contact: string };
};

type Props = {
  courseId: string;
  amountPaise: number;
  buyer: { name: string; email: string; phone: string };
  verificationToken: string;
  acceptedTerms: boolean;
  onSuccess: (redirectTo: string) => void;
  /** Called when the email verification token has expired and OTP must be redone. */
  onVerificationExpired: () => void;
};

type Status =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "open" }
  | { kind: "verifying" }
  | { kind: "cancelled" }
  | { kind: "failed"; reason: string; orderId?: string }
  | { kind: "error"; message: string; code?: string; orderId?: string };

export function PayButton({ courseId, amountPaise, buyer, verificationToken, acceptedTerms, onSuccess, onVerificationExpired }: Props) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function pay() {
    setStatus({ kind: "starting" });

    // 1. Load Checkout.js (once).
    let Razorpay;
    try {
      Razorpay = await loadRazorpay();
    } catch (err) {
      setStatus({ kind: "error", message: (err as Error).message, code: "SCRIPT_LOAD_FAILED" });
      return;
    }

    // 2. Create (or reuse) the server-side order. Price comes from the server.
    let order: CreateOrderResult;
    try {
      order = await api<CreateOrderResult>("/api/payments/create-order", {
        method: "POST",
        json: { courseId, name: buyer.name, email: buyer.email, phone: buyer.phone, otpVerificationToken: verificationToken, acceptedTerms },
      });
    } catch (err) {
      if (err instanceof ClientApiError && err.code === "OTP_TOKEN_INVALID") {
        onVerificationExpired();
        return;
      }
      setStatus({
        kind: "error",
        message: err instanceof ClientApiError ? err.message : "Couldn't start the payment. Please try again.",
        code: err instanceof ClientApiError ? err.code : undefined,
      });
      return;
    }

    // 3. Open Checkout.
    let settled = false;
    const rzp = new Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.orderId,
      name: "Lucous",
      description: order.courseTitle,
      image: `${window.location.origin}/brand/lucous-square.png`,
      prefill: order.prefill,
      notes: { courseId },
      theme: { color: "#0F7F4A" },
      retry: { enabled: true, max_count: 3 },
      modal: {
        confirm_close: true,
        escape: true,
        ondismiss: () => {
          if (settled) return;
          setStatus((s) => (s.kind === "failed" ? s : { kind: "cancelled" }));
        },
      },
      handler: (response: RazorpaySuccessResponse) => {
        settled = true;
        void verify(response);
      },
    });

    rzp.on("payment.failed", (response: RazorpayFailureResponse) => {
      const reason = response.error?.description || "The payment could not be completed.";
      setStatus({ kind: "failed", reason, orderId: order.orderId });
      void api("/api/payments/failed", {
        method: "POST",
        json: { orderId: order.orderId, paymentId: response.error?.metadata?.payment_id, reason },
      }).catch(() => undefined);
    });

    rzp.open();
    setStatus({ kind: "open" });
  }

  async function verify(response: RazorpaySuccessResponse) {
    setStatus({ kind: "verifying" });
    try {
      const data = await api<{ redirectTo: string }>("/api/payments/verify", { method: "POST", json: response });
      onSuccess(data.redirectTo);
    } catch (err) {
      setStatus({
        kind: "error",
        orderId: response.razorpay_order_id,
        message:
          err instanceof ClientApiError && err.status > 0 && err.status < 500
            ? err.message
            : "Your payment went through, but we couldn't confirm it just now. Don't pay again — we'll finish your enrolment automatically and email you within a few minutes.",
      });
    }
  }

  const busy = status.kind === "starting" || status.kind === "open" || status.kind === "verifying";

  return (
    <div className="flex flex-col gap-4">
      {status.kind === "verifying" ? (
        <div role="status" className="flex items-center justify-center gap-3 rounded-2xl bg-surface-2 px-4 py-5 text-sm">
          <Loader2 className="size-5 animate-spin text-primary" aria-hidden /> Confirming your payment — please don&rsquo;t close this page…
        </div>
      ) : (
        <Button size="lg" variant="gradient" block onClick={() => void pay()} loading={busy} disabled={!acceptedTerms || busy}>
          <Lock /> {status.kind === "failed" || status.kind === "cancelled" ? "Retry payment" : `Pay ${formatPaise(amountPaise)}`}
        </Button>
      )}

      {status.kind === "cancelled" && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Payment cancelled. No money was taken — you can try again whenever you&rsquo;re ready.
        </p>
      )}

      {status.kind === "failed" && (
        <div role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          <p className="flex items-start gap-2 font-medium">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> Payment failed
          </p>
          <p className="mt-1 pl-6">{status.reason}</p>
          <p className="mt-1 pl-6 opacity-80">Try again or use a different payment method. If money was debited, it will be refunded automatically by your bank.</p>
        </div>
      )}

      {status.kind === "error" && (
        <div role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          <p>{status.message}</p>
          {status.code === "ALREADY_ENROLLED" && (
            <Link href="/lms/login" className="mt-2 inline-block font-medium underline underline-offset-2">
              Go to sign in
            </Link>
          )}
          {status.orderId && <p className="mt-2 font-mono text-xs opacity-80">Order ref: {status.orderId}</p>}
          {status.code === "SCRIPT_LOAD_FAILED" && (
            <Button size="sm" variant="secondary" className="mt-3" onClick={() => void pay()}>
              <RotateCcw /> Retry
            </Button>
          )}
        </div>
      )}

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
        <Lock className="size-3" aria-hidden /> Secure payment by Razorpay · UPI, cards, netbanking & wallets
      </p>
    </div>
  );
}
