"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

type Props = { forced: boolean; cancelHref: string | null };

export function ChangePasswordForm({ forced, cancelHref }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    setLoading(true);
    try {
      const data = await api<{ redirectTo: string }>("/api/auth/change-password", {
        method: "POST",
        json: {
          currentPassword: String(form.get("currentPassword") ?? ""),
          newPassword: String(form.get("newPassword") ?? ""),
          confirmPassword: String(form.get("confirmPassword") ?? ""),
        },
      });
      toast.success("Password updated");
      router.replace(data.redirectTo);
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) {
        const fe = (err.details as { fieldErrors?: Record<string, string[]> } | undefined)?.fieldErrors;
        if (fe) setFieldErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v[0] ?? ""])));
        setError(err.message);
      } else {
        setError("Couldn't update your password. Please try again.");
      }
      setLoading(false);
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <Field
        label={forced ? "Temporary password" : "Current password"}
        htmlFor="currentPassword"
        error={fieldErrors.currentPassword}
      >
        <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" required autoFocus />
      </Field>
      <Field
        label="New password"
        htmlFor="newPassword"
        error={fieldErrors.newPassword}
        hint="At least 8 characters with a letter and a number."
      >
        <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" required />
      </Field>
      <Field label="Confirm new password" htmlFor="confirmPassword" error={fieldErrors.confirmPassword}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
      </Field>
      {error && !Object.keys(fieldErrors).length && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block loading={loading}>
        Update password
      </Button>
      {cancelHref && (
        <Button asChild variant="ghost" block>
          <Link href={cancelHref}>Cancel</Link>
        </Button>
      )}
    </form>
  );
}
