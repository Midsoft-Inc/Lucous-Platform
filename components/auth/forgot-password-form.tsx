"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, MailCheck } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { OtpInput } from "@/components/ui/otp-input";

type Step = "email" | "reset";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function requestCode() {
    setError(null);
    setLoading(true);
    try {
      const data = await api<{ message: string; resendAfterSeconds: number }>("/api/auth/forgot-password", {
        method: "POST",
        json: { email },
      });
      toast.success(data.message);
      setCooldown(data.resendAfterSeconds);
      setStep("reset");
    } catch (err) {
      if (err instanceof ClientApiError && err.code === "RATE_LIMITED") {
        const retry = (err.details as { retryAfter?: number } | undefined)?.retryAfter;
        if (retry) setCooldown(retry);
      }
      setError(err instanceof ClientApiError ? err.message : "Couldn't send the code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function onReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const data = await api<{ message: string; redirectTo: string }>("/api/auth/reset-password", {
        method: "POST",
        json: {
          email,
          code,
          newPassword: String(form.get("newPassword") ?? ""),
          confirmPassword: String(form.get("confirmPassword") ?? ""),
        },
      });
      toast.success(data.message);
      router.replace(data.redirectTo);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't reset your password. Please try again.");
      setLoading(false);
    }
  }

  if (step === "email") {
    return (
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void requestCode();
        }}
      >
        <Field label="Email" htmlFor="fp-email">
          <Input
            id="fp-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </Field>
        {error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" block loading={loading} disabled={!email || cooldown > 0}>
          {cooldown > 0 ? `Try again in ${cooldown}s` : "Send code"}
        </Button>
        <BackToLogin />
        <p className="text-center text-xs text-muted">Parent accounts are reset by a Lucous admin — please contact support.</p>
      </form>
    );
  }

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={onReset}>
      <div className="flex items-start gap-3 rounded-2xl bg-accent-soft/60 p-4 text-sm">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
        <p>
          If <strong>{email}</strong> has a Lucous account, a code is on its way. It expires in 10 minutes.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label>6-digit code</Label>
        <OtpInput value={code} onChange={setCode} autoFocus />
      </div>
      <Field label="New password" htmlFor="newPassword" hint="At least 8 characters with a letter and a number.">
        <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" required />
      </Field>
      <Field label="Confirm new password" htmlFor="confirmPassword">
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
      </Field>
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block loading={loading} disabled={code.length !== 6}>
        Set new password
      </Button>
      <Button type="button" variant="ghost" disabled={cooldown > 0 || loading} onClick={() => void requestCode()}>
        {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
      </Button>
      <BackToLogin />
    </form>
  );
}

function BackToLogin() {
  return (
    <Link
      href="/lms/login"
      className="inline-flex items-center justify-center gap-1.5 text-sm text-muted transition-colors hover:text-text"
    >
      <ArrowLeft className="size-4" /> Back to sign in
    </Link>
  );
}
