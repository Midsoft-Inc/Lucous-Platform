"use client";

import { useState } from "react";
import { CalendarCheck2, CheckCircle2, Send } from "lucide-react";
import { api, ClientApiError } from "@/lib/client/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";

const ROLES = ["Principal / Director", "Academic coordinator", "Teacher", "School owner / Trustee", "Other"];
const SIZES = ["Under 200 students", "200 – 500 students", "500 – 1,000 students", "1,000 – 2,500 students", "More than 2,500 students"];
const PARTNER_TYPES = ["School / group", "Tuition centre", "NGO / CSR", "Distributor", "Other"];

const control = "h-10 text-sm sm:h-9";

function F({ label, id, required, className, children }: { label: string; id: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-xs font-medium text-text">
        {label}
        {required && (
          <span className="ml-0.5 text-primary" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

const COPY = {
  demo: { done: "Demo request received", button: "Book my free demo", icon: CalendarCheck2, org: "School name", notes: "Preferred time, classes or boards (optional)" },
  partner: { done: "Thanks for reaching out", button: "Send enquiry", icon: Send, org: "Organisation", notes: "How would you like to work with us? (optional)" },
} as const;

/** Compact school demo / partnership form. Responses are stored for the admin console. */
export function InquiryForm({ kind }: { kind: "demo" | "partner" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const c = COPY[kind];
  const p = kind === "demo" ? "d" : "p";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = new FormData(formEl);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    if (!get("name") || !get("email") || !get("phone") || !get("organisation")) return setError("Please fill in all the fields marked *.");
    setError(null);
    setLoading(true);
    try {
      const json: Record<string, string> = { kind, name: get("name"), email: get("email"), phone: get("phone"), organisation: get("organisation"), city: get("city"), message: get("message"), website: get("website") };
      if (kind === "demo") Object.assign(json, { role: get("role"), size: get("size") });
      else json.partnerType = get("partnerType");
      const res = await api<{ message: string }>("/api/contact", { method: "POST", json });
      setDone(res.message);
      formEl.reset();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't send your request. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center py-6 text-center" role="status">
        <span className="flex size-12 animate-pop-in items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <h3 className="mt-3 text-base font-semibold">{c.done}</h3>
        <p className="t-small mt-1 max-w-xs">{done}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => setDone(null)}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <F label="Your name" id={`${p}-name`} required>
          <Input id={`${p}-name`} name="name" autoComplete="name" required className={control} />
        </F>
        <F label={c.org} id={`${p}-org`} required>
          <Input id={`${p}-org`} name="organisation" autoComplete="organization" required className={control} />
        </F>
        <F label="Email" id={`${p}-email`} required>
          <Input id={`${p}-email`} name="email" type="email" autoComplete="email" required className={control} />
        </F>
        <F label="Phone" id={`${p}-phone`} required>
          <Input id={`${p}-phone`} name="phone" type="tel" autoComplete="tel" inputMode="tel" required className={control} />
        </F>
        {kind === "demo" ? (
          <>
            <F label="Your role" id="d-role">
              <Select id="d-role" name="role" defaultValue={ROLES[0]} className={control}>
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </F>
            <F label="School size" id="d-size">
              <Select id="d-size" name="size" defaultValue={SIZES[1]} className={control}>
                {SIZES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </F>
          </>
        ) : (
          <F label="Partnership type" id="p-type">
            <Select id="p-type" name="partnerType" defaultValue={PARTNER_TYPES[0]} className={control}>
              {PARTNER_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </F>
        )}
        <F label="City" id={`${p}-city`} className={kind === "demo" ? "sm:col-span-2" : undefined}>
          <Input id={`${p}-city`} name="city" autoComplete="address-level2" className={control} />
        </F>
      </div>
      <F label={c.notes} id={`${p}-msg`}>
        <Textarea id={`${p}-msg`} name="message" rows={2} maxLength={2000} className="min-h-[64px] py-2 text-sm" />
      </F>
      {/* Honeypot field, hidden from people and assistive tech. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {error}
        </p>
      )}
      <Button type="submit" loading={loading} className="mt-0.5">
        <c.icon /> {c.button}
      </Button>
    </form>
  );
}
