"use client";

import { useState } from "react";
import { CalendarCheck2, CheckCircle2 } from "lucide-react";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

const ROLES = ["Principal / Director", "Academic coordinator", "Teacher", "School owner / Trustee", "Other"];
const SIZES = ["Under 200 students", "200 – 500 students", "500 – 1,000 students", "1,000 – 2,500 students", "More than 2,500 students"];

/** Demo request for schools. Sent through the contact endpoint as a structured message. */
export function SchoolDemoForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    if (!get("school")) return setError("Please enter your school's name.");
    setError(null);
    setLoading(true);
    const message = [
      "School demo request",
      `School: ${get("school")}`,
      `City: ${get("city") || "—"}`,
      `Role: ${get("role")}`,
      `School size: ${get("size")}`,
      "",
      get("notes") || "No additional notes.",
    ].join("\n");
    try {
      await api("/api/contact", {
        method: "POST",
        json: { name: get("name"), email: get("email"), phone: get("phone"), message, website: get("website") },
      });
      setDone(true);
      formEl.reset();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't send your request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center py-10 text-center" role="status">
        <span className="flex size-14 animate-pop-in items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="size-7" aria-hidden />
        </span>
        <h3 className="t-h3 mt-4">Demo request received</h3>
        <p className="t-small mt-1.5 max-w-sm">Our schools team will call you within one working day to fix a time that suits you.</p>
        <Button variant="secondary" className="mt-6" onClick={() => setDone(false)}>
          Send another request
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="d-name" required>
          <Input id="d-name" name="name" autoComplete="name" required />
        </Field>
        <Field label="Your role" htmlFor="d-role" required>
          <Select id="d-role" name="role" defaultValue={ROLES[0]}>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </Select>
        </Field>
        <Field label="School name" htmlFor="d-school" required>
          <Input id="d-school" name="school" autoComplete="organization" required />
        </Field>
        <Field label="City" htmlFor="d-city">
          <Input id="d-city" name="city" autoComplete="address-level2" />
        </Field>
        <Field label="Work email" htmlFor="d-email" required>
          <Input id="d-email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Phone" htmlFor="d-phone" required>
          <Input id="d-phone" name="phone" type="tel" autoComplete="tel" required />
        </Field>
      </div>
      <Field label="School size" htmlFor="d-size">
        <Select id="d-size" name="size" defaultValue={SIZES[1]}>
          {SIZES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Field label="Anything we should know?" htmlFor="d-notes" hint="Classes you want to start with, preferred demo time, boards you follow.">
        <Textarea id="d-notes" name="notes" rows={3} />
      </Field>
      {/* Honeypot field, hidden from people and assistive tech. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="mt-1" loading={loading}>
        <CalendarCheck2 /> Book my free demo
      </Button>
      <p className="text-center text-xs text-muted">No payment or commitment needed. We never share your details.</p>
    </form>
  );
}
