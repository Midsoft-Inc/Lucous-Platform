"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    setError(null);
    setLoading(true);
    try {
      const data = await api<{ message: string }>("/api/contact", {
        method: "POST",
        json: Object.fromEntries(form.entries()),
      });
      setDone(data.message);
      formEl.reset();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't send your message.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center py-10 text-center" role="status">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <h2 className="mt-4 text-3xl">Message sent</h2>
        <p className="mt-2 text-muted">{done}</p>
        <Button variant="secondary" className="mt-6" onClick={() => setDone(null)}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" htmlFor="c-name" required>
          <Input id="c-name" name="name" autoComplete="name" required />
        </Field>
        <Field label="Phone" htmlFor="c-phone">
          <Input id="c-phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
      </div>
      <Field label="Email" htmlFor="c-email" required>
        <Input id="c-email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Message" htmlFor="c-message" required>
        <Textarea id="c-message" name="message" rows={6} required />
      </Field>
      {/* Honeypot field, hidden from people and assistive tech. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" loading={loading}>
        Send message <Send />
      </Button>
    </form>
  );
}
