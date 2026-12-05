"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

export function ParentSignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget).entries());
    setLoading(true);
    setError(null);
    setFieldErrors({});
    try {
      const data = await api<{ redirectTo: string }>("/api/auth/parent-signup", { method: "POST", json: form });
      toast.success("Welcome to Lucous!");
      router.replace(data.redirectTo);
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) {
        const fe = (err.details as { fieldErrors?: Record<string, string[]> } | undefined)?.fieldErrors;
        if (fe) setFieldErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v[0] ?? ""])));
        setError(err.message);
      } else setError("Couldn't create your account.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Invite code" htmlFor="ps-code" error={fieldErrors.code}>
        <Input id="ps-code" name="code" defaultValue={params.get("code") ?? ""} placeholder="K7QM-4XPA" className="font-mono uppercase tracking-widest" required />
      </Field>
      <Field label="Your name" htmlFor="ps-name" error={fieldErrors.name}>
        <Input id="ps-name" name="name" autoComplete="name" required />
      </Field>
      <Field label="Username" htmlFor="ps-username" error={fieldErrors.username} hint="You'll sign in with this, e.g. sharma.parent">
        <Input id="ps-username" name="username" autoComplete="username" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email (optional)" htmlFor="ps-email" error={fieldErrors.email}>
          <Input id="ps-email" name="email" type="email" autoComplete="email" />
        </Field>
        <Field label="Mobile (optional)" htmlFor="ps-phone" error={fieldErrors.phone}>
          <Input id="ps-phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
      </div>
      <Field label="Password" htmlFor="ps-pass" error={fieldErrors.password} hint="At least 8 characters with a letter and a number.">
        <PasswordInput id="ps-pass" name="password" autoComplete="new-password" required />
      </Field>
      <Field label="Confirm password" htmlFor="ps-confirm" error={fieldErrors.confirmPassword}>
        <PasswordInput id="ps-confirm" name="confirmPassword" autoComplete="new-password" required />
      </Field>
      {error && !Object.keys(fieldErrors).length && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" loading={loading}>
        Create parent account
      </Button>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/lms/login" className="font-medium text-text hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
