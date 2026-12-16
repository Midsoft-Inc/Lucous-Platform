"use client";

import { gstBreakdownPaise, GST_PERCENT } from "@/lib/pricing";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, MailCheck, Pencil } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { cn, formatPaise } from "@/lib/utils";
import { emailSchema, indianPhoneSchema, otpCodeSchema, personNameSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";
import { PayButton } from "./PayButton";

type Details = { name: string; email: string; phone: string };
type Step = 0 | 1 | 2 | 3;

const STEPS = ["Your details", "Verify email", "Terms", "Payment"] as const;

type Props = {
  courseId: string;
  courseTitle: string;
  amountPaise: number;
  initial?: Partial<Details>;
};

export function EnrollStepper({ courseId, courseTitle, amountPaise, initial }: Props) {
  // amountPaise is the course price before tax; the order is created for price + GST.
  const tax = gstBreakdownPaise(amountPaise);
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>(0);

  // Step 1
  const [details, setDetails] = useState<Details>({
    name: initial?.name ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Details, string>>>({});

  // Step 2
  const [otpSentTo, setOtpSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [token, setToken] = useState<{ email: string; value: string } | null>(null);

  // Step 3
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verified = token !== null && token.email === details.email.trim().toLowerCase();

  // ── Step 1 → 2 ───────────────────────────────────────────────────────
  function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    const name = personNameSchema.safeParse(details.name);
    const email = emailSchema.safeParse(details.email);
    const phone = indianPhoneSchema.safeParse(details.phone);
    const next: typeof errors = {};
    if (!name.success) next.name = name.error.issues[0]?.message;
    if (!email.success) next.email = email.error.issues[0]?.message;
    if (!phone.success) next.phone = phone.error.issues[0]?.message;
    setErrors(next);
    if (!name.success || !email.success || !phone.success) return;

    const normalised = { name: name.data, email: email.data, phone: phone.data };
    setDetails(normalised);
    if (token && token.email === normalised.email) {
      setStep(2);
      return;
    }
    setToken(null);
    void continueWithEmail(normalised.email);
  }

  /** Existing students skip the code: their email was verified when the account was made. */
  async function continueWithEmail(email: string) {
    setChecking(true);
    try {
      const known = await api<{ verified: boolean; verificationToken?: string }>("/api/otp/known", { method: "POST", json: { email } });
      if (known.verified && known.verificationToken) {
        setToken({ email, value: known.verificationToken });
        toast.success("Email already verified");
        setStep(2);
        return;
      }
    } catch {
      // Fall back to the normal code step.
    } finally {
      setChecking(false);
    }
    setStep(1);
    if (otpSentTo !== email) void sendOtp(email);
  }

  // ── Step 2 ───────────────────────────────────────────────────────────
  async function sendOtp(email: string) {
    setSending(true);
    setOtpError(null);
    setCode("");
    try {
      const data = await api<{ resendAfterSeconds: number }>("/api/otp/send", { method: "POST", json: { email } });
      setOtpSentTo(email);
      setCooldown(data.resendAfterSeconds);
      toast.success(`Code sent to ${email}`);
    } catch (err) {
      if (err instanceof ClientApiError) {
        const retry = (err.details as { retryAfter?: number } | undefined)?.retryAfter;
        if (retry) {
          setCooldown(retry);
          setOtpSentTo(email);
        }
        setOtpError(err.message);
      } else {
        setOtpError("Couldn't send the code. Please try again.");
      }
    } finally {
      setSending(false);
    }
  }

  async function verifyCode(value = code) {
    if (!otpCodeSchema.safeParse(value).success) {
      setOtpError("Enter the 6-digit code");
      return;
    }
    setVerifying(true);
    setOtpError(null);
    try {
      const data = await api<{ verificationToken: string }>("/api/otp/verify", {
        method: "POST",
        json: { email: details.email, code: value },
      });
      setToken({ email: details.email, value: data.verificationToken });
      toast.success("Email verified");
      setStep(2);
    } catch (err) {
      setOtpError(err instanceof ClientApiError ? err.message : "Couldn't verify the code.");
      setCode("");
    } finally {
      setVerifying(false);
    }
  }

  function onVerificationExpired() {
    setToken(null);
    setOtpSentTo(null);
    toast.error("Your email verification expired. Please verify again.");
    void continueWithEmail(details.email);
  }

  // ── Layout ───────────────────────────────────────────────────────────
  const canVisit = (s: Step) => s === 0 || (s === 1 && otpSentTo !== null) || (s >= 2 && verified && (s === 2 || accepted));

  return (
    <div className="flex flex-col gap-6">
      <ol className="grid grid-cols-4 gap-2" aria-label="Enrolment steps">
        {STEPS.map((label, i) => {
          const s = i as Step;
          const done = s < step;
          const active = s === step;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={!canVisit(s) || s > step}
                onClick={() => setStep(s)}
                aria-current={active ? "step" : undefined}
                className="flex w-full flex-col gap-2 text-left disabled:cursor-default"
              >
                <span className={cn("h-1.5 rounded-full transition-colors duration-300", done ? "bg-success" : active ? "bg-primary" : "bg-text/10")} />
                <span className={cn("flex items-center gap-1.5 text-xs", active ? "font-medium text-text" : "text-muted")}>
                  {done && <Check className="size-3 text-success" aria-hidden />}
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={reduce ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -16 }}
          transition={{ duration: 0.22 }}
        >
          {step === 0 && (
            <form onSubmit={submitDetails} noValidate className="flex flex-col gap-5">
              <h2 className="text-xl font-semibold">Your details</h2>
              <Field label="Full name" htmlFor="en-name" required error={errors.name}>
                <Input
                  id="en-name"
                  autoComplete="name"
                  value={details.name}
                  onChange={(e) => setDetails({ ...details, name: e.target.value })}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "en-name-error" : undefined}
                  autoFocus
                />
              </Field>
              <Field label="Email" htmlFor="en-email" required error={errors.email} hint="Your login and receipts will be sent here.">
                <Input
                  id="en-email"
                  type="email"
                  autoComplete="email"
                  value={details.email}
                  onChange={(e) => setDetails({ ...details, email: e.target.value })}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "en-email-error" : "en-email-hint"}
                />
              </Field>
              <Field label="Mobile number" htmlFor="en-phone" required error={errors.phone}>
                <div className="flex">
                  <span className="flex h-12 items-center rounded-l-xl border border-r-0 border-border bg-surface-2 px-3 text-sm text-muted">+91</span>
                  <Input
                    id="en-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="98765 43210"
                    className="rounded-l-none"
                    value={details.phone.replace(/^\+91/, "")}
                    onChange={(e) => setDetails({ ...details, phone: e.target.value })}
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? "en-phone-error" : undefined}
                  />
                </div>
              </Field>
              <Button type="submit" size="lg" loading={checking}>
                Continue <ArrowRight />
              </Button>
            </form>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-5">
              <h2 className="text-xl font-semibold">Verify your email</h2>
              <div className="flex items-start gap-3 rounded-2xl bg-accent-soft/60 p-4 text-sm">
                <MailCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                <p className="flex-1">
                  {sending ? "Sending a code to " : "Enter the 6-digit code we sent to "}
                  <strong className="break-all">{details.email}</strong>. It expires in 10 minutes.
                </p>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="inline-flex shrink-0 items-center gap-1 text-accent hover:underline"
                >
                  <Pencil className="size-3.5" aria-hidden /> Change
                </button>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Verification code</Label>
                <OtpInput
                  value={code}
                  onChange={(v) => {
                    setCode(v);
                    setOtpError(null);
                  }}
                  onComplete={(v) => void verifyCode(v)}
                  disabled={verifying}
                  invalid={!!otpError}
                  aria-describedby={otpError ? "otp-error" : undefined}
                  autoFocus
                />
                {otpError && (
                  <p id="otp-error" role="alert" className="text-sm text-danger">
                    {otpError}
                  </p>
                )}
              </div>
              <Button size="lg" onClick={() => void verifyCode()} loading={verifying} disabled={code.length !== 6}>
                Verify <ArrowRight />
              </Button>
              <Button variant="ghost" disabled={cooldown > 0 || sending} onClick={() => void sendOtp(details.email)}>
                {cooldown > 0 ? `Resend code in ${cooldown}s` : sending ? "Sending…" : "Resend code"}
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-6">
              <h2 className="text-xl font-semibold">Terms &amp; Conditions</h2>
              <p className="text-sm leading-relaxed text-muted">
                Please review our{" "}
                <Link href="/terms" target="_blank" rel="noopener" className="font-medium text-text underline underline-offset-2">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link href="/refund-policy" target="_blank" rel="noopener" className="font-medium text-text underline underline-offset-2">
                  Cancellation &amp; Refund Policy
                </Link>{" "}
                before paying. All purchases are final: once payment succeeds, it can&rsquo;t be cancelled or refunded.
              </p>
              <label htmlFor="en-terms" className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-surface p-4">
                <Checkbox id="en-terms" checked={accepted} onCheckedChange={(v) => setAccepted(v === true)} className="mt-0.5" />
                <span className="text-sm leading-relaxed">
                  I have read and agree to the Lucous Terms &amp; Conditions, and I understand that this purchase is final and non-refundable.
                </span>
              </label>
              <div className="flex gap-3">
                <Button variant="secondary" size="lg" onClick={() => setStep(1)} aria-label="Back">
                  <ArrowLeft />
                </Button>
                <Button size="lg" className="flex-1" disabled={!accepted} onClick={() => setStep(3)}>
                  Continue to payment <ArrowRight />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && token && (
            <div className="flex flex-col gap-6">
              <h2 className="text-xl font-semibold">Review &amp; pay</h2>
              <dl className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
                {[
                  ["Course", courseTitle],
                  ["Name", details.name],
                  ["Email", details.email],
                  ["Mobile", details.phone],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-muted">{k}</dt>
                    <dd className="break-all text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              {/* GST appears only here, at the payment step. */}
              <dl className="rounded-2xl border border-border bg-surface-2/60 p-4 text-sm">
                <div className="flex justify-between py-1">
                  <dt className="text-muted">Course price</dt>
                  <dd className="tabular-nums">{formatPaise(tax.base)}</dd>
                </div>
                <div className="flex justify-between py-1">
                  <dt className="text-muted">GST ({GST_PERCENT}%)</dt>
                  <dd className="tabular-nums">{formatPaise(tax.gst)}</dd>
                </div>
                <div className="mt-1 flex justify-between border-t border-border pt-2 text-base font-bold">
                  <dt>Total to pay</dt>
                  <dd className="tabular-nums">{formatPaise(tax.total)}</dd>
                </div>
              </dl>
              <PayButton
                courseId={courseId}
                amountPaise={tax.total}
                buyer={details}
                verificationToken={token.value}
                acceptedTerms={accepted}
                onSuccess={(redirectTo) => router.push(redirectTo)}
                onVerificationExpired={onVerificationExpired}
              />
              <Button variant="ghost" onClick={() => setStep(2)}>
                <ArrowLeft /> Back
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
